# WordPress and search requirements

## Required migration stack

Install maintained WordPress, WPGraphQL, Rank Math SEO and the WordPress.org [ReadySpace Headless SEO Bridge for Rank Math](https://wordpress.org/plugins/readyspace-headless-seo-bridge-for-rank-math/) on a disposable clone. Use this as the **only SEO bridge** for new migrations. Record exact versions, package provenance, file checksums, PHP compatibility and applicable PRO licenses. Complete Rank Math setup and verify titles, schema, social images, robots and native permalink settings. Expose only approved public fields and types in WPGraphQL.

**Compatibility gate.** The included v2 renderer, fixtures, PHP tests and `check:cms` and `warm:seo` commands still use the [legacy snapshot contract](legacy-bridge.md). Those commands cannot qualify a directory installation. Do not copy the bundled plugin to a new site. Port and accept the following in the site branch before deployment.

| Surface | Required change and proof |
| --- | --- |
| Posts, pages and static home | Replace `readyspaceSeo` and front-page snapshot reads with `nodeByUri` and `headlessSeo` on the returned Post or Page. Require published, unrestricted, password-free content and matching positive `databaseId` and `postId`. Check the actual front-page type |
| Metadata | Map title, description, canonical, nested robots, repeated Open Graph and Twitter entries and each JSON-LD string. Validate and safely serialize schema. Normalize approved internal origins to production, preserve external links and check for duplicate tags |
| Archives | A posts index, term, author or paginated route may have no Post/Page ID. Provide and test a site-specific WPGraphQL adapter for Rank Math archive output. Include exact page paths and 404 boundaries. Never borrow the first post's metadata |
| Runtime and access | Replace old settings, menu, health and sitemap dependencies wherever present. Update server queries, gateway allowlist, cache keys, types, fixtures, smoke tests and readiness in lockstep. Fail readiness if required SEO is unavailable |
| Preview and invalidation | Prove availability separately. Leave previews disabled until signed, expiring and non-cacheable. Verify authenticated invalidation or document measured bounded cache expiry and an emergency purge |

Search for stale operations before release. Include privileged host code and scheduled jobs in the inventory.

```sh
git grep -nE 'readyspace(FrontPageSeo|Seo|Settings)' -- src scripts tests
node --env-file=.env.local scripts/check-directory.mjs /known-public-page/
node --env-file=.env.local scripts/check-directory.mjs /known-public-post/
```

The read-only probe issues [MigrationDirectoryCheck](../scripts/check-directory.mjs) over HTTPS without WordPress credentials. Allow the exact operation on the test gateway for the review. A pass confirms a representative ID, title and robots contract. Check plugin identity separately and compare the actual server-rendered head for every route type. For a site with no public example of a type, create a fixture only in the isolated test CMS.

## Access and lifecycle

- Protect editor login with HTTPS and host access control. Deny public CMS browsing and sensitive files. Keep native HTML noindex at the host. Avoid a global WordPress indexing switch that would leak noindex into production SEO.
- Reserve the private GraphQL endpoint for HTTPS POST from the frontend with an environment-specific gateway secret, exact approved read operations, bounded variables and no redirects. The WordPress user remains anonymous. Reject arbitrary queries and mutations. Test missing and invalid gateway credentials. Never send editor credentials on public reads.
- Only signed editor previews may use a least-privilege WordPress application password. Test expiry, replay protection, draft access and no-store behavior. Keep WordPress REST and Rank Math REST out of frontend content and SEO. Separate administrative exceptions require explicit approval.
- On the isolated CMS test publish, update, slug change, SEO-only edits, scheduled publication, private, password protection, draft, trash, restore and deletion. Check content, archives, navigation, SEO, caches and XML after each transition. Resolve stale content before release.
- For an existing bridge replacement, back up code, settings, jobs and data first. Rehearse a coordinated frontend, gateway and CMS switch and reversal. Avoid running two bridges. After approval remove obsolete plugin files, flags, settings, jobs, caches and old query access. Verify the remaining inventory on both installations. Preserve history, private recovery copies and unrelated options.

## Production discovery

1. Inventory the current robots file, sitemap index, child routes, pagination, image URLs, feeds and verification records. Choose one production sitemap authority. The starter provides GraphQL routes. Keeping existing Rank Math XML paths or custom feeds may need a separate adapter.
2. If preserving Rank Math XML, read the active CMS output privately in a scoped generator. Reconcile it with anonymous WPGraphQL inventory, the route register and actual production canonical, status and robots checks. Emit only public URLs and working media. Keep CMS, temporary, staging, redirected, private, deleted and noindex pages out. Never expose the CMS to let crawlers fetch XML.
3. Validate complete XML and child counts before atomic replacement. Schedule scoped refresh, alert on failure or stale data and preserve the last verified public set. Purge withdrawn URLs immediately, including during refresh failures. Test add, edit and withdrawal. Verify robots points to the production index, every child fetches as XML, and staging cannot publish it.
4. Preserve ownership verification. After approval submit the canonical index under the matching Search Console domain or exact URL-prefix property. Check fetch time, child success and discovered counts. Inspect representative live URLs and Google's selected canonicals separately. Record indexing as pending until observed. Check Bing where used. Make no ranking promises.

## Rank Math reporting

Treat sitemap discovery, Rank Math's reporting connection and visitor analytics as three separate checks. Confirm the owner, Google account, exact Search Console property and intended GA4 account, property and web stream. Reconnect privately through the plugin if authorized. Keep automatic tracking injection off when another integration owns measurement.

On a restricted CMS, approve only the required HTTPS OAuth and reporting hosts, methods and scheduled Rank Math hooks. Keep general outbound, WP-Cron and mail policies intact. Check token renewal, successful API reads, imported rows for a known date range, dashboard freshness and the next unattended run. Distinguish an empty reporting window from a failed sync. Check consent denial, acceptance and duplicate page views in the browser separately. Never include tokens or personal records in a PR.
