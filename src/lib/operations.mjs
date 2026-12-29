// @ts-check
// The frontend, CLI and disposable WordPress tests use the same documents.
const identity = 'databaseId status isRestricted hasPassword';
const search = 'postId title canonical robots { robots }';
const metadata = `headlessSeo {
  ${search} description
  openGraph { property content }
  twitter { name content }
  jsonLd
}`;
const image = 'featuredImage { node { sourceUrl altText mediaDetails { width height } } }';
const page = `id uri title content ${identity} ${image}`;
const post = `${page} excerpt date modified author { node { name uri } }
  categories { nodes { name uri } } tags { nodes { name uri } }`;
const pagination = 'pageInfo { hasNextPage endCursor }';
const list = `nodes { id uri title excerpt status isRestricted hasPassword } ${pagination}`;
const posts = `posts(first:$first,after:$after,where:{status:PUBLISH}) { ${list} }`;

export const readinessQuery = `query ReadySpaceReadiness($uri:String!) {
  nodeByUri(uri:$uri) {
    __typename
    ... on Page { ${identity} ${metadata} }
    ... on Post { ${identity} ${metadata} }
  }
}`;

export const uriQuery = `query ReadySpaceUri($uri:String!, $after:String, $first:Int!) {
  nodeByUri(uri:$uri) {
    __typename
    ... on ContentType { name isRestricted }
    ... on Post { ${post} ${metadata} }
    ... on Page { ${page} ${metadata} }
    ... on Category { id uri name description ${posts} }
    ... on Tag { id uri name description ${posts} }
    ... on User { id uri name ${posts} }
  }
}`;

export const postsQuery = `query ReadySpacePosts($after:String,$first:Int!) { ${posts} }`;
export const menuQuery = `query ReadySpaceMenu($location:MenuLocationEnum!) {
  menuItems(first:100,where:{location:$location}) { nodes { id label url parentId } ${pagination} }
}`;

// Editor previews never request public SEO.
export const previewQuery = `query ReadySpacePreview($id:ID!) {
  contentNode(id:$id,idType:DATABASE_ID,asPreview:true) {
    __typename
    ... on Post { ${post} }
    ... on Page { ${page} }
  }
}`;

/** @param {'posts'|'pages'} field */
function inventory(field) {
  return `query ReadySpaceSitemap($after:String) {
    ${field}(first:10,after:$after,where:{status:PUBLISH}) {
      nodes { __typename uri modified ${identity} headlessSeo { ${search} } }
      ${pagination}
    }
  }`;
}
export const sitemapQueries = {posts:inventory('posts'), pages:inventory('pages')};

/** @param {import('./types').Node | null | undefined} node */
export function publicContent(node) {
  return !!node && ['Page','Post'].includes(node.__typename) && node.status === 'publish' &&
    node.isRestricted === false && node.hasPassword === false &&
    typeof node.databaseId === 'number' && Number.isSafeInteger(node.databaseId) && node.databaseId > 0;
}

/** @param {import('./types').Node | null | undefined} node */
export function hasPublicSeo(node) {
  const seo = node?.headlessSeo;
  return !!node && publicContent(node) && !!seo && seo.postId === node.databaseId &&
    typeof seo.title === 'string' && !!seo.title.trim() &&
    typeof seo.robots?.robots === 'string' && !!seo.robots.robots.trim();
}
