import { graphql } from '@/lib/graphql';
import { readinessQuery, hasPublicSeo } from '@/lib/operations.mjs';
import type { Node } from '@/lib/types';
import { safePath } from '@/lib/paths';
export const dynamic='force-dynamic';
export async function GET(request:Request) {
  const commit=process.env.RELEASE_COMMIT||'development';
  if(new URL(request.url).searchParams.get('ready')==='1') {
    try {
      const uri = safePath(process.env.WORDPRESS_SEO_PROBE_URI || '/');
      const data=await graphql<{nodeByUri:Node|null}>(readinessQuery,{uri},false,true);
      if(!hasPublicSeo(data.nodeByUri)) throw new Error();
    } catch { return Response.json({ok:false,commit},{status:503,headers:{'Cache-Control':'no-store'}}); }
  }
  return Response.json({ok:true,commit},{headers:{'Cache-Control':'no-store'}});
}
