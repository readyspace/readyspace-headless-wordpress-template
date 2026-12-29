// Reviewer credentials are for the outer HTTPS gate only. Never load them into Next.
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export async function stagingAccess(origin, file = process.env.STAGING_ACCESS_FILE) {
  if (!file || !origin.startsWith('https://') || new URL(origin).origin !== origin) {
    throw new Error('Staging requires HTTPS and STAGING_ACCESS_FILE');
  }
  const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.uid !== process.getuid() || (stat.mode & 0o777) !== 0o600 || stat.size > 8192) {
      throw new Error('Use a private reviewer file owned by this user with mode 600');
    }
    let config;
    try { config = JSON.parse(await handle.readFile('utf8')); }
    catch { throw new Error('Unreadable reviewer configuration'); }
    if (config.origin !== origin || !['Cookie', 'Authorization'].includes(config.header) ||
        typeof config.value !== 'string' || !/^[\x20-\x7e]+$/.test(config.value) || !config.value.trim()) {
      throw new Error('Invalid reviewer configuration or origin mismatch');
    }
    return async (url, request = fetch) => {
      const target = new URL(url);
      if (target.origin !== origin || target.username || target.password) throw new Error('Unexpected staging URL');
      const options = () => ({redirect: 'manual', signal: AbortSignal.timeout(8000), cache: 'no-store'});
      const denied = await request(target, options());
      await denied.body?.cancel();
      if (![401, 403].includes(denied.status)) throw new Error('Anonymous staging access was not denied');
      return request(target, {...options(), headers: {[config.header]: config.value}});
    };
  } finally {
    await handle.close();
  }
}

export async function checkHealth(access, url, commit) {
  const response = await access(url);
  if (response.status !== 200) throw new Error('Staging readiness failed');
  const data = await response.json();
  if (!commit || data.ok !== true || data.commit !== commit) throw new Error('Staging commit mismatch');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const url = new URL(process.argv[2]);
    const access = await stagingAccess(url.origin);
    if (process.argv[3] === '--preflight') {
      // On first deployment there may be no running application behind the gate yet.
      const response = await access(url);
      await response.body?.cancel();
      if (response.status !== 200 && response.status < 500) throw new Error();
    } else {
      await checkHealth(access, url, process.argv[3]);
    }
  } catch {
    console.error('Staging verification failed. Check gate, private reviewer file, readiness and commit.');
    process.exitCode = 1;
  }
}
