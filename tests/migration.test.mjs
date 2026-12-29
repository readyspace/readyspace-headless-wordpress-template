import { checkDirectory } from '../scripts/check-directory.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, rm, chmod } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { audit, validate } from '../scripts/audit-urls.mjs';
import { stagingAccess, checkHealth } from '../scripts/staging-access.mjs';

const stage = 'https://stage.example.com', site = 'https://example.com';
const register = JSON.parse(await readFile('config/url-register.example.json', 'utf8'));

test('sample register passes and unsafe or incomplete inventories stop before fetching', () => {
  validate(register);
  for (const rows of [[], [register[0], register[0]], [{path:'/old', status:301}],
    ...['//other.test','/\\other.test','/../admin','/%2E%2e/admin','/%2fother','/p#fragment'].map(path => [{path,status:200}])]) {
    assert.throws(() => validate(rows));
  }
});

test('staging checks one production canonical, response type, noindex and exact redirects', async () => {
  const article = register[1], redirect = register[3], media = register[6];
  const html = (host, robots='noindex', count=1) => new Response(
    '<meta name="robots" content="'+robots+'">' +
    ('<link href="'+host+article.path+'" rel="canonical">').repeat(count),
    {headers:{'content-type':'text/html; charset=utf-8'}});
  const moved = location => new Response(null,{status:301,headers:{location}});
  const replies = [html(site), moved(redirect.location), new Response(null,{headers:{'content-type':'image/png'}})];
  const calls = [];
  const rows = [article,redirect,media];
  const result = await audit(rows,stage,site,async url => { calls.push(url.href); return replies.shift(); });
  assert.deepEqual(calls,rows.map(row => stage+row.path));
  assert.ok(result.every(r => r.pass));
  for (const [row,response,field] of [
    [article,html(stage),'canonical'],[article,html(site,'index'),'noindex'],
    [article,html(site,'noindex',2),'canonical'],[redirect,moved(redirect.location.split('&')[0]),'location'],
    [media,html(site),'mime']]) {
    assert.deepEqual((await audit([row],stage,site,async () => response))[0].failures,[field]);
  }
});

test('reviewer stays on exact HTTPS origin and follows no redirects', async t => {
  const dir = await mkdtemp(join(tmpdir(),'reviewer-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  const file = join(dir,'session.json');
  await writeFile(file, JSON.stringify({origin:stage,header:'Cookie',value:'session=fixture'}),{mode:0o600});
  await assert.rejects(stagingAccess(site,file));
  await assert.rejects(stagingAccess('http://stage.example.com',file));
  const access = await stagingAccess(stage,file);
  await assert.rejects(access(site,() => assert.fail()));
  for (const status of [200,302,500]) {
    let calls=0;
    await assert.rejects(access(stage, async () => { calls++; return new Response(null,{status}); }));
    assert.equal(calls,1);
  }
  const calls = [];
  const response = await access(stage,async (url,opts) => {
    calls.push(opts);
    return calls.length===1 ? new Response(null,{status:401}) : Response.redirect(site);
  });
  assert.equal(response.status,302);
  assert.equal(calls[0].headers,undefined);
  assert.deepEqual(calls[1].headers,{Cookie:'session=fixture'});
  assert.ok(calls.every(call => call.redirect==='manual'));
  await chmod(file,0o644);
  await assert.rejects(stagingAccess(stage,file));
});

test('hosted readiness requires HTTP 200, ok and the selected commit', async () => {
  const health = (ok,commit,status=200) => async () => Response.json({ok,commit},{status});
  await checkHealth(health(true,'selected'),stage,'selected');
  await assert.rejects(checkHealth(health(true,'stale'),stage,'selected'));
  await assert.rejects(checkHealth(health(false,'selected'),stage,'selected'));
  await assert.rejects(checkHealth(health(true,'selected',503),stage,'selected'));
});

test('directory preflight reads anonymous public nodes with matching SEO IDs only', async () => {
  const env = { WORDPRESS_GRAPHQL_URL:'https://cms.example.com/graphql', WPGRAPHQL_PREVIEW_PASSWORD:'unused' };
  const node = {__typename:'Page',status:'publish',isRestricted:false,hasPassword:false,databaseId:42,
    headlessSeo:{postId:42,title:'Example',robots:{robots:'index'}}};
  const run = (changes,errors) => checkDirectory(env,'/',async (endpoint,opts) => {
    assert.equal(endpoint.href,env.WORDPRESS_GRAPHQL_URL);
    assert.deepEqual(opts.headers,{'Content-Type':'application/json'});
    assert.equal(opts.redirect,'error');
    assert.match(JSON.parse(opts.body).query,/headlessSeo/);
    return Response.json({data:{nodeByUri:{...node,...changes}},errors});
  });
  assert.equal(await run({}),'Page');
  assert.equal(await run({__typename:'Post'}),'Post');
  for (const changes of [{databaseId:41},{isRestricted:true},{hasPassword:true},{status:'draft'},{headlessSeo:null}]) {
    await assert.rejects(run(changes));
  }
  await assert.rejects(run({},[{message:'partial'}]));
});
