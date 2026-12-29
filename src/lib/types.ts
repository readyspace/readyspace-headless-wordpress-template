export interface Seo {
  postId:number;
  title:string;
  description?:string|null;
  canonical?:string|null;
  robots:{robots:string};
  openGraph?:{property:string;content:string}[]|null;
  twitter?:{name:string;content:string}[]|null;
  jsonLd?:string[]|null;
}
export interface Connection<T> { nodes:T[]; pageInfo:{hasNextPage:boolean;endCursor:string|null} }
export interface Node {
  __typename:string; id?:string; databaseId?:number; uri?:string; title?:string; name?:string;
  content?:string; description?:string; excerpt?:string; status?:string; isRestricted?:boolean; hasPassword?:boolean;
  date?:string; modified?:string; headlessSeo?:Seo|null;
  author?:{node:{name:string;uri:string}};
  featuredImage?:{node:{sourceUrl:string;altText:string;mediaDetails?:{width:number;height:number}}};
  categories?:{nodes:{name:string;uri:string}[]}; tags?:{nodes:{name:string;uri:string}[]};
  posts?:Connection<Node>;
}
