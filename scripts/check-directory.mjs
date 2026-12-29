// Run against a known public Page and Post in the isolated CMS before release.
import { pathToFileURL } from 'node:url';

import { readinessQuery as query, hasPublicSeo } from '../src/lib/operations.mjs';

export async function checkDirectory(env, uri, request = fetch) {
  const endpoint = new URL(env.WORDPRESS_GRAPHQL_URL);
  if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password ||
      !/^\/graphql\/?$/.test(endpoint.pathname) || endpoint.search || endpoint.hash ||
      !uri || !/^\/(?!\/)[^?#\\\s]*$/.test(uri)) throw new Error('Invalid endpoint or path');
  const headers = {'Content-Type':'application/json'};
  if (env.WPGRAPHQL_GATEWAY_TOKEN) headers['X-ReadySpace-Read-Token'] = env.WPGRAPHQL_GATEWAY_TOKEN;
  const response = await request(endpoint, {method:'POST', redirect:'error', signal:AbortSignal.timeout(10000),
    headers, body:JSON.stringify({query, variables:{uri}})});
  const result = await response.json();
  const node = result.data?.nodeByUri;
  if (!response.ok || result.errors?.length || !hasPublicSeo(node)) throw new Error('Missing public SEO or incorrect node');
  return node.__typename;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const type = await checkDirectory(process.env, process.argv[2] || process.env.WORDPRESS_SEO_PROBE_URI || '/');
    console.log(type + ' public directory SEO fields and ID match. Verify rendered metadata separately.');
  } catch {
    console.error('Directory check failed. Verify endpoint, public Page/Post URI, gateway and schema.');
    process.exitCode = 1;
  }
}
