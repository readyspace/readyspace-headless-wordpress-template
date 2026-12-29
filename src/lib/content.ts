import 'server-only';
import { graphql } from './graphql';
import { siteConfig } from './config';
import type {Node, Connection} from './types';
import { uriQuery, postsQuery, menuQuery, previewQuery, sitemapQueries, publicContent, hasPublicSeo } from './operations.mjs';

export async function resolveUri(uri:string, page = 1) {
  if (page > 1000) return null;
  let after:string|null = null;
  let node:Node|null = null;
  for (let index=1; index<=page; index++) {
    const data:{nodeByUri:Node|null} = await graphql(uriQuery,{uri,after,first:siteConfig().pageSize},false,true);
    if (!Object.hasOwn(data,'nodeByUri')) throw new Error('Incomplete WPGraphQL URI response');
    node = data.nodeByUri;
    if (!node) break;
    if (node.__typename==='Post' || node.__typename==='Page') {
      if (!publicContent(node) || page !== 1) return null;
      return {node,seo:hasPublicSeo(node) ? node.headlessSeo : null};
    }
    if (node.__typename==='ContentType') {
      if (node.name!=='post' || node.isRestricted) return null;
      break;
    }
    if (!['Category','Tag','User'].includes(node.__typename) || node.isRestricted) return null;
    if (index < page) {
      const info = node.posts?.pageInfo;
      if (!info?.hasNextPage || !info.endCursor || info.endCursor===after) return null;
      after = info.endCursor;
    }
  }
  return {node,seo:null};
}
export async function postsPage(page=1):Promise<Connection<Node>|null> {
  if (page>1000) return null;
  let after:string|null=null, posts:Connection<Node>|null=null;
  for(let index=1;index<=page;index++) {
    const data:{posts:Connection<Node>} = await graphql<{posts:Connection<Node>}>(postsQuery,{after,first:siteConfig().pageSize},false,true);
    posts=data.posts;
    if (index<page && !posts.pageInfo.hasNextPage) return null;
    after=posts.pageInfo.endCursor;
  }
  return posts;
}
export async function navigation() {
  if (!siteConfig().endpoint || !siteConfig().menuLocation) return [];
  const data = await graphql<{menuItems:{nodes:{id:string;label:string;url:string;parentId:string|null}[];pageInfo:{hasNextPage:boolean}}}>(menuQuery,{location:siteConfig().menuLocation});
  if(data.menuItems.pageInfo?.hasNextPage) throw new Error('Menu exceeds template capacity; implement menu pagination');
  return data.menuItems.nodes;
}
export async function previewNode(id:number):Promise<Node|null> {
  const data = await graphql<{contentNode:Node|null}>(previewQuery,{id:String(id)},true);
  return data.contentNode && !data.contentNode.isRestricted && !data.contentNode.hasPassword ? data.contentNode : null;
}
export async function sitemapNodes():Promise<Node[]> {
  const nodes:Node[]=[];
  for (const field of ['posts','pages'] as const) {
    let after:string|null=null;
    for(let batch=0;batch<10000;batch++) {
      const result:Record<string,Connection<Node>> = await graphql(sitemapQueries[field],{after},false,true);
      const connection = result[field];
      nodes.push(...connection.nodes.filter(node=>publicContent(node)));
      if (!connection.pageInfo.hasNextPage) break;
      const cursor=connection.pageInfo.endCursor;
      if (!cursor || cursor===after) throw new Error('Invalid sitemap cursor');
      after=cursor;
      if(batch===9999) throw new Error('Sitemap capacity exceeded; add sitemap sharding');
    }
  }
  return nodes;
}
