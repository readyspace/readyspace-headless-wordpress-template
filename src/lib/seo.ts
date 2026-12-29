import type { Metadata } from 'next';
import type { Node, Seo } from './types';
import { siteConfig } from './config';
import { publicUrl } from './paths';
import { plainText } from './html';

export function directives(seo?:Seo|null) {
  const values = new Set(seo?.robots.robots.toLowerCase().split(',').map(value=>value.trim()));
  if (values.has('none')) {
    values.add('noindex');
    values.add('nofollow');
  }
  return values;
}

function limit(values:Set<string>, name:string) {
  const value = [...values].find(item=>item.startsWith(name+':'))?.split(':')[1]?.trim();
  return value && /^(?:-1|\d+)$/.test(value) ? Number(value) : undefined;
}

export function seoMetadata(seo:Seo|null|undefined, node:Node|null, path:string, preview=false):Metadata {
  const config=siteConfig();
  const restricted = preview || config.environment!=='production';
  const robots = directives(seo);
  const title=plainText(seo?.title || node?.title || node?.name || config.name);
  const description=plainText(seo?.description || config.description);
  const link = (value:string) => publicUrl(value,config.siteUrl,config.cmsOrigin);
  const canonical=link(seo?.canonical || path);
  const og = (key:string) => seo?.openGraph?.find(tag=>tag?.property==='og:'+key)?.content;
  const twitter = (key:string) => seo?.twitter?.find(tag=>tag?.name==='twitter:'+key)?.content;
  const images = (values:string[]) => [...new Set(values.filter(Boolean).map(link))]
    .filter(url=>/^https?:/.test(url));
  return {
    title, description, alternates: preview ? undefined : {canonical},
    robots:{
      index:!!seo && !restricted && !robots.has('noindex'),
      follow:!restricted && !robots.has('nofollow'),
      noarchive:robots.has('noarchive'), nosnippet:robots.has('nosnippet'), noimageindex:robots.has('noimageindex'),
      'max-snippet':limit(robots,'max-snippet'), 'max-video-preview':limit(robots,'max-video-preview'),
      'max-image-preview':robots.has('max-image-preview:large')?'large':robots.has('max-image-preview:none')?'none':
        robots.has('max-image-preview:standard')?'standard':undefined,
    },
    openGraph:{
      title:plainText(og('title')||title),description:plainText(og('description')||description),
      url:link(og('url')||canonical),siteName:og('site_name')||config.name,
      type:(og('type') || (node?.__typename==='Post'?'article':'website'))==='article'?'article':'website',
      images:images(seo?.openGraph?.filter(tag=>tag?.property==='og:image').map(tag=>tag.content) || []),
    },
    twitter:{
      card:twitter('card')==='summary_large_image'?'summary_large_image':'summary',
      title:plainText(twitter('title')||title),description:plainText(twitter('description')||description),
      images:images(seo?.twitter?.filter(tag=>tag?.name==='twitter:image').map(tag=>tag.content) || []),
    },
  };
}
