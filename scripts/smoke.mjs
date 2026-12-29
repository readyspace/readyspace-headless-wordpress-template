// Local fixture smoke test; never contacts a real CMS or CRM.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const seo={postId:42,title:'Editorial title',description:'Editorial description',canonical:'',
  robots:{robots:'index, follow, max-snippet:0'},
  openGraph:[{property:'og:title',content:'Social title'},{property:'og:image',content:'https://example.com/one.jpg'},{property:'og:image',content:'https://example.com/two.jpg'}],
  twitter:[{name:'twitter:card',content:'summary_large_image'},{name:'twitter:title',content:'Card title'}]};
const article={__typename:'Post',databaseId:42,id:'post1',uri:'/legacy/article/',status:'publish',isRestricted:false,hasPassword:false,title:'Article &amp; title',content:'<p>Rendered content <script>unsafe()</script></p>',date:'2026-10-09T10:00:00',headlessSeo:seo};
const home={...article,__typename:'Page',databaseId:7,id:'page7',uri:'/',headlessSeo:{...seo,postId:7,canonical:'https://example.com/',title:'Home title'}};
let mismatch=false;
const environment=process.env.SMOKE_ENV||'staging';
const calls=[];
const fixture=createServer(async(request,response)=>{
 assert.equal(request.method,'POST');assert.equal(request.url,'/graphql');
 let body='';for await(const chunk of request)body+=chunk;
 const input=JSON.parse(body);calls.push(input);
 let data;
 if(input.query.includes('ReadySpaceMenu'))data={menuItems:{nodes:[]}};
 else if(input.query.includes('ReadySpaceReadiness')){
   assert.equal(input.variables.uri,'/');
   data={nodeByUri:mismatch?{...home,headlessSeo:seo}:home};
 }
 else if(input.query.includes('ReadySpaceUri')){
   const uri=input.variables.uri;
   data={nodeByUri:uri==='/legacy/article'?article:uri==='/'?home:uri==='/category/news'?
     {__typename:'Category',name:'News',posts:{nodes:[article],pageInfo:{hasNextPage:false}}}:null};
 }
 else if(input.query.includes('ReadySpaceSitemap')){
   const field=input.query.includes('posts(')?'posts':'pages';
   const hidden={...article,uri:'/hidden/',headlessSeo:{...seo,canonical:'https://example.com/hidden/',robots:{robots:'none'}}};
   const elsewhere={...article,uri:'/other/',headlessSeo:{...seo,canonical:'https://other.example.com/other/'}};
   data={[field]:{nodes:field==='posts'?[article,hidden,elsewhere]:[mismatch?{...home,headlessSeo:seo}:home],pageInfo:{hasNextPage:false,endCursor:null}}};
 }
 else if(input.query.includes('ReadySpacePosts'))data={posts:{nodes:[article],pageInfo:{hasNextPage:false,endCursor:null}}};
 else throw new Error('Unexpected query');
 response.writeHead(200,{'Content-Type':'application/json'});response.end(JSON.stringify({data}));
});
fixture.listen(0,'127.0.0.1');await once(fixture,'listening');
const fixturePort=fixture.address().port;
const cmsOrigin=`http://127.0.0.1:${fixturePort}`;
seo.canonical=cmsOrigin+'/legacy/article/';
seo.jsonLd=[JSON.stringify({'@context':'https://schema.org','@type':'Article',url:seo.canonical,image:cmsOrigin+'/wp-content/uploads/article.jpg'}),JSON.stringify({'@type':'Organization',name:'Example'}),'invalid'];
const frontendPort=process.env.SMOKE_PORT||'31991';
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',frontendPort],{env:{...process.env,SITE_ENV:environment,SITE_URL:'https://example.com',DEPLOYMENT_URL:environment==='production'?'https://example.com':'https://staging.example.com',WORDPRESS_GRAPHQL_URL:`http://127.0.0.1:${fixturePort}/graphql`,CRM_SIGNUP_ENABLED:'false',RELEASE_COMMIT:'fixture'},stdio:['ignore','pipe','pipe']});
let log='';child.stdout.on('data',chunk=>{log+=chunk});child.stderr.on('data',chunk=>{log+=chunk});
const origin=`http://127.0.0.1:${frontendPort}`;
try{
 let ready=false;for(let index=0;index<80;index++){try{if((await fetch(origin+'/api/health')).ok){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,100));}
 assert.ok(ready,'Frontend did not start: '+log);
 const health=await fetch(origin+'/api/health?ready=1');assert.equal(health.status,200);assert.equal((await health.json()).commit,'fixture');
 mismatch=true;
 assert.equal((await fetch(origin+'/api/health?ready=1')).status,503);
 if(environment==='production') assert.equal((await fetch(origin+'/sitemap.xml')).status,503);
 mismatch=false;
 assert.match(await (await fetch(origin+'/')).text(), /<title>Home title<\/title>/);
 const archive=await (await fetch(origin+'/category/news/')).text();
 assert.match(archive, /<title>News<\/title>/);
 assert.match(archive, /name="robots" content="noindex/);
 assert.doesNotMatch(archive, /application\/ld\+json/);
 const response=await fetch(origin+'/legacy/article/');assert.equal(response.status,200);if(environment==='staging')assert.match(response.headers.get('x-robots-tag'),/noindex/);else assert.equal(response.headers.get('x-robots-tag'),null);
 const html=await response.text();assert.match(html,/<title>Editorial title<\/title>/);assert.match(html,/https:\/\/example.com\/legacy\/article\//);assert.match(html,/Rendered content/);assert.doesNotMatch(html,/<script>unsafe/);assert.match(html,/application\/ld\+json/);assert.ok(html.includes(cmsOrigin+'/wp-content/uploads/article.jpg'),'Schema media must remain hosted at CMS origin');
 assert.match(html,/property="og:title" content="Social title"/);
 assert.match(html,/name="twitter:title" content="Card title"/);
 assert.equal(html.match(/property="og:image"/g)?.length,2);
 assert.equal(html.match(/<script type="application\/ld\+json"/g)?.length,2);
 assert.equal((await fetch(origin+'/missing/')).status,404);
 const sitemap=await fetch(origin+'/sitemap.xml');
 if(environment==='staging'){assert.equal(sitemap.status,404);assert.match(await(await fetch(origin+'/robots.txt')).text(),/Disallow: \//);}
 else{assert.equal(sitemap.status,200);const xml=await sitemap.text();assert.ok(xml.includes('https://example.com/legacy/article/'));assert.ok(xml.includes('<loc>https://example.com/</loc>'));assert.doesNotMatch(xml,/hidden|other.example/);assert.match(await(await fetch(origin+'/robots.txt')).text(),/Sitemap:/);assert.ok(html.includes('content="index, follow'),'Production metadata must be indexable');}
 assert.equal((await fetch(origin+'/api/preview?token=invalid')).status,401);
 assert.equal((await fetch(origin+'/api/revalidate',{method:'POST',body:'{}'})).status,401);
 assert.equal((await fetch(origin+'/api/signup',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,503);
 assert.ok(calls.some(call=>call.variables?.uri==='/legacy/article'));
 console.log(environment+' local HTTP smoke passed: SSR legacy URI, metadata/schema/media, sanitized HTML, 404, environment robots/sitemap, CMS readiness, preview/webhook rejection and disabled signup.');
}finally{
 child.kill('SIGTERM');await once(child,'exit');fixture.close();await once(fixture,'close');
}
