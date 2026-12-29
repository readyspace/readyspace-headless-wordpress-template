// Run against a known public Page and Post in the isolated CMS before porting the app.
import { pathToFileURL } from 'node:url';

const fields = 'databaseId status isRestricted hasPassword headlessSeo { postId title description canonical robots { robots } openGraph { property content } twitter { name content } jsonLd }';
export const query = `query MigrationDirectoryCheck($uri: String!) {
  nodeByUri(uri: $uri) {
    __typename
    ... on Page { ${fields} }
    ... on Post { ${fields} }
  }
}`;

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
  const node = result.data?.nodeByUri, seo = node?.headlessSeo;
  if (!response.ok || result.errors?.length || !['Page','Post'].includes(node?.__typename) ||
      node.status !== 'publish' || node.isRestricted !== false || node.hasPassword !== false ||
      !Number.isSafeInteger(node.databaseId) || node.databaseId < 1 || seo?.postId !== node.databaseId ||
      !seo.title?.trim() || !seo.robots?.robots?.trim()) throw new Error('Missing public SEO or incorrect node');
  return node.__typename;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const type = await checkDirectory(process.env, process.argv[2]);
    console.log(type + ' public directory SEO fields and ID match. Verify rendered metadata separately.');
  } catch {
    console.error('Directory check failed. Verify endpoint, public Page/Post URI, gateway and schema.');
    process.exitCode = 1;
  }
}
