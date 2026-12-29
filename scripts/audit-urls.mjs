import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Parser } from 'htmlparser2';
import { stagingAccess } from './staging-access.mjs';

function origin(value) {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) throw new Error('Use a plain deployment origin');
  return url.origin;
}

function localPath(value) {
  if (typeof value !== 'string' || !/^\/(?!\/)/.test(value) || /[\\#\s\x00-\x1f]/.test(value)) return false;
  const decoded = decodeURIComponent(value.split('?')[0]);
  return !decoded.startsWith('//') && !/[\\\x00-\x1f]/.test(decoded) &&
    !decoded.split('/').some(part => part === '.' || part === '..');
}

export function validate(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 100000) throw new Error('Invalid URL register');
  const paths = new Set();
  for (const row of rows) {
    const redirect = [301,302,303,307,308].includes(row?.status);
    if (!localPath(row?.path) || paths.has(row.path) || !Number.isInteger(row.status) ||
        row.status < 200 || row.status > 599 ||
        (row.canonical !== undefined && !localPath(row.canonical)) ||
        (row.noindex !== undefined && typeof row.noindex !== 'boolean') ||
        (row.mime !== undefined && (typeof row.mime !== 'string' || !row.mime.includes('/'))) ||
        redirect !== (row.location !== undefined) ||
        (redirect && !localPath(row.location) && !/^https:\/\/[^/]/.test(row.location))) {
      throw new Error('Invalid or duplicate URL register row ' + (paths.size + 1));
    }
    paths.add(row.path);
  }
}

export async function audit(rows, deployment, production = deployment, access = null) {
  validate(rows);
  const target = origin(deployment), canonicalOrigin = origin(production);
  if (access && (canonicalOrigin === target || !canonicalOrigin.startsWith('https://'))) {
    throw new Error('Provide a distinct production HTTPS origin for staging');
  }
  const result = [];
  for (const row of rows) {
    const url = new URL(row.path, target);
    if (url.origin !== target) throw new Error('Cross-origin request rejected');
    try {
      const response = access ? await access(url) : await fetch(url, {redirect:'manual', signal:AbortSignal.timeout(15000)});
      const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
      const location = response.headers.get('location');
      const tags = [response.headers.get('x-robots-tag') || ''];
      const links = [];
      if (mime === 'text/html') {
        const parser = new Parser({onopentag(name, attrs) {
          if (name === 'link' && attrs.rel?.toLowerCase().split(/\s+/).includes('canonical')) links.push(attrs.href);
          if (name === 'meta' && attrs.name?.toLowerCase() === 'robots') tags.push(attrs.content || '');
        }});
        parser.end(await response.text());
      } else {
        await response.body?.cancel();
      }
      const noindex = tags.some(value => /\b(noindex|none)\b/i.test(value));
      const canonical = links.length === 1 ? links[0] : null;
      const failures = [];
      if (response.status !== row.status) failures.push('status');
      if (row.mime && row.mime !== mime) failures.push('mime');
      if (row.canonical && (!canonical || new URL(canonical, url).href !== new URL(row.canonical, canonicalOrigin).href)) failures.push('canonical');
      if (row.location && (!location || new URL(location, url).href !== new URL(row.location, url).href)) failures.push('location');
      const expected = access && mime === 'text/html' ? true : row.noindex;
      if (expected !== undefined && expected !== noindex) failures.push('noindex');
      result.push({path:row.path, status:response.status, canonical, location, mime, noindex, failures, pass:!failures.length});
    } catch {
      result.push({path:row.path, pass:false, error:'Access, request or response validation failed'});
    }
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [target, register, output, flag, production, ...extra] = process.argv.slice(2);
  if (!output || extra.length || (flag && (flag !== '--staging' || !production))) {
    throw new Error('Usage: npm run audit:urls -- ORIGIN REGISTER OUTPUT [--staging PRODUCTION_ORIGIN]');
  }
  const rows = JSON.parse(await readFile(register, 'utf8'));
  const access = flag ? await stagingAccess(origin(target)) : null;
  const result = await audit(rows, target, production, access);
  await writeFile(output, JSON.stringify(result, null, 2)+'\n', {mode:0o600, flag:'wx'});
  console.log(result.filter(row => row.pass).length + '/' + result.length + ' URL checks passed');
  if (result.some(row => !row.pass)) process.exitCode = 1;
}
