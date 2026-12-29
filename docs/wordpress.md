# WordPress and search requirements

## Required migration stack

Install maintained WordPress, WPGraphQL, Rank Math SEO and the WordPress.org [ReadySpace Headless SEO Bridge for Rank Math](https://wordpress.org/plugins/readyspace-headless-seo-bridge-for-rank-math/) on a disposable clone. Use this as the **only SEO bridge** for new migrations. Record exact versions, package provenance, file checksums, PHP compatibility and applicable PRO licenses. Complete Rank Math setup and verify titles, schema, social images, robots and native permalink settings. Expose only approved public fields and types in WPGraphQL.

### Configure the directory bridge

1. Confirm PHP DOM is available. Under **Rank Math SEO → General Settings → Others**, enable **Headless CMS Support**. Switch to Advanced Mode if needed. The directory plugin uses Rank Math's head generator internally in WordPress. Keep external REST access restricted. The Next.js client uses WPGraphQL exclusively.
2. Under **Settings → ReadySpace SEO Bridge**, enter the canonical public origin without a path. Preserve WordPress Home, Site URL and the audited permalinks. Select only the public types that the frontend renders.
3. Enable **SEO through WPGraphQL** and **Correct Rank Math schema addresses**. Keep the optional **Published-page SEO endpoint** off. Leave unrelated options off until reviewed. Check the actual settings against the installed release.
4. Use a known title and description on a published fixture. Confirm the public canonical origin, honor intentional external canonicals and verify noindex exceptions. Validate the host block on direct CMS access independently.

### Frontend contract

The [shared GraphQL documents](../src/lib/operations.mjs) are used directly by the application and disposable WordPress checks. Configure gateway access for the exact operations and variable bounds. Only the editor preview operation uses WordPress user credentials.

| Surface | Behavior and release check |
| --- | --- |
| Posts, pages and static home | `ReadySpaceUri` reads `nodeByUri` with `headlessSeo`. Only unrestricted, published, password-free nodes may contribute SEO. Require matching positive `databaseId` and `postId`, a title and robots directives. Missing or mismatched SEO gives noindex and no schema |
| Metadata | Inspect the rendered title, description, canonical, robots, Open Graph, Twitter and each JSON-LD script. Confirm internal page URLs map to production and media URLs still work |
| Archives | The directory plugin supplies no archive SEO. Posts indexes, categories, tags, authors and pagination have a local canonical, noindex and no sitemap entry by default. If the inventory requires indexing, block site cutover until the site has approved and tested an archive solution. Test pagination and 404 boundaries |
| Sitemap | Both `ReadySpaceSitemap` documents read published posts and pages in small batches. They check identity on each eligible node. Missing metadata stops publication. Check noindex, external canonical, protection and withdrawal behavior |
| Readiness | `ReadySpaceReadiness` powers the CLI and `/api/health?ready=1`. Set `WORDPRESS_SEO_PROBE_URI` to a stable public Page or Post if the default `/` is a posts index. A missing node or invalid SEO fails readiness. Verify the actual homepage separately |
| Preview and freshness | `ReadySpacePreview` requests editorial content only. Signed preview URLs and invalidation hooks need separate senders. Leave them disabled until tested. Content, post lists, readiness and sitemap reads bypass the Next.js data cache. Menus still use bounded caching. Test upstream caches and purge instructions |

Run `npm run check:cms` with private environment variables loaded, or use the examples below. Test a published page and post. Verify both types on a disposable CMS if the site lacks a public example.

```sh
node --env-file=.env.local scripts/check-directory.mjs
node --env-file=.env.local scripts/check-directory.mjs /known-public-page/
node --env-file=.env.local scripts/check-directory.mjs /known-public-post/
```

The [probe](../scripts/check-directory.mjs) uses HTTPS and the configured gateway header. It prints no credentials or CMS content. Inspect the server-rendered head and plugin identity separately.

### Disposable directory test

CI generates a [WordPress Playground blueprint](../scripts/directory-blueprint.mjs) with pinned directory releases. It checks published content, menu and archive queries, sitemap identity, an authenticated draft preview and withdrawal of SEO after privacy changes. Repeat site acceptance with the actual host, plugin versions and gateway.

## Access and lifecycle

- Protect editor login with HTTPS and host access control. Deny public CMS browsing and sensitive files. Keep native HTML noindex at the host. Avoid a global WordPress indexing switch that would leak noindex into production SEO.
- Reserve the private GraphQL endpoint for HTTPS POST from the frontend with an environment-specific gateway secret, exact approved read operations, bounded variables and no redirects. The WordPress user remains anonymous. Reject arbitrary queries and mutations. Test missing and invalid gateway credentials. Never send editor credentials on public reads.
- Only signed editor previews may use a least-privilege WordPress application password. Test expiry, replay protection, draft access and no-store behavior. Keep WordPress REST and Rank Math REST out of frontend content and SEO. Separate administrative exceptions require explicit approval.
- On the isolated CMS test publish, update, slug change, SEO-only edits, scheduled publication, private, password protection, draft, trash, restore and deletion. Check content, archives, navigation, SEO, caches and XML after each transition. Resolve stale content before release.
- Before changing the active CMS, back up the plugin settings and gateway rules. Rehearse the coordinated CMS, gateway and frontend switch and reversal. Verify one active SEO bridge on both installations.

## Production discovery

1. Inventory the current robots file, sitemap index, child routes, pagination, image URLs, feeds and verification records. Choose one production sitemap authority. The starter provides GraphQL routes. Keeping existing Rank Math XML paths or custom feeds may need a separate adapter.
2. If preserving Rank Math XML, read the active CMS output privately in a scoped generator. Reconcile it with anonymous WPGraphQL inventory, the route register and actual production canonical, status and robots checks. Emit only public URLs and working media. Keep CMS, temporary, staging, redirected, private, deleted and noindex pages out. Never expose the CMS to let crawlers fetch XML.
3. Validate complete XML and child counts before atomic replacement. Schedule scoped refresh, alert on failure or stale data and preserve the last verified public set. Purge withdrawn URLs immediately, including during refresh failures. Test add, edit and withdrawal. Verify robots points to the production index, every child fetches as XML, and staging cannot publish it.
4. Preserve ownership verification. After approval submit the canonical index under the matching Search Console domain or exact URL-prefix property. Check fetch time, child success and discovered counts. Inspect representative live URLs and Google's selected canonicals separately. Record indexing as pending until observed. Check Bing where used. Make no ranking promises.

## Rank Math reporting

Treat sitemap discovery, Rank Math's reporting connection and visitor analytics as three separate checks. Confirm the owner, Google account, exact Search Console property and intended GA4 account, property and web stream. Reconnect privately through the plugin if authorized. Keep automatic tracking injection off when another integration owns measurement.

On a restricted CMS, approve only the required HTTPS OAuth and reporting hosts, methods and scheduled Rank Math hooks. Keep general outbound, WP-Cron and mail policies intact. Check token renewal, successful API reads, imported rows for a known date range, dashboard freshness and the next unattended run. Distinguish an empty reporting window from a failed sync. Check consent denial, acceptance and duplicate page views in the browser separately. Never include tokens or personal records in a PR.

## Reproduce the directory check locally

From the template root, use Node 22 and a disposable Playground with a synthetic HTTPS CMS origin. Plugin downloads require network access. The fixture uses no site secrets or customer data.

```sh
mkdir -p tmp
node scripts/directory-blueprint.mjs > tmp/directory.json
node scripts/lint-blueprint.mjs tmp/directory.json
npx --yes @wp-playground/cli@3.1.51 run-blueprint \
  --blueprint=tmp/directory.json --site-url=https://cms.example.com --wp=6.8.3 --php=8.3
```

Keep the HTTPS site URL in this test. The default loopback origin can prevent Rank Math from generating metadata. The version pins reproduce the contract and should be reviewed separately for each site's production stack.
