# WordPress to headless migration workflow

Use one private evidence record per site. At every handoff, record the last verified step, outstanding risks, scope of existing approvals and the next check. Resume from that evidence after confirming the current state. A successful build proves only the build.

## 0. Discover the current site

The site owner identifies the authoritative repository and CMS, public origins and aliases, hosting and DNS owners, target audiences, business actions, legal content, languages, analytics properties and CRM location. Capture the current mobile and desktop journeys before editing. Record unavailable data as unknown.

Build a private URL register from WordPress exports, anonymous WPGraphQL, XML sitemaps, crawls, CDN/server/Rank Math redirects, traffic and backlink reports. Reconcile counts by source and type. Include home, nested pages, post paths, archives and pagination, search, feeds, attachments, uploads, downloads, campaigns, short links, alternate hosts, query permalinks and intentional errors. Keep the original response and the approved expected result separately. Resolve every removal, changed destination and new redirect with the owner.

Record canonicals, robots, titles, descriptions, social cards, schema, navigation, visible copy, images, consent and conversion destinations. Trace each form from its wording through the stored fields and workflow to actual delivery. Treat a broken original journey as an issue for decision. Reproducing a broken form does not satisfy acceptance.

## 1. Agree on architecture and isolation

Create one repository per site with protected `staging` and `main`. Assign separate Next.js apps, private settings, CMS origins, databases and credentials to staging and production. Record CMS URL, GraphQL endpoint, app roots, Node/PHP versions, resource limits, SSL, caches, outbound policy, scheduled jobs and mail controls. Keep the public canonical origin constant across both builds.

Use a sanitized, password-protected or more restrictive test CMS. An existing shared CMS requires a documented read-only staging exception. Use a disposable clone for plugin, editorial, privacy, cron and delivery tests. Disable outbound effects before first clone boot, including mail, live webhooks, workers and analytics. Keep block-all access on unused hosts. [Deployment](deployment.md) defines the reviewer gate.

## 2. Prepare the frontend

Use App Router, TypeScript and anonymous WPGraphQL. Set `WORDPRESS_POSTS_PER_PAGE` to the audited size (default 10, maximum 100) and confirm the theme's menu enum. Preserve hierarchy, case, encoding and slash behavior. Provide adapters for custom types, query routes, languages, feeds and historical redirects. Rebuild required builder shortcodes, styles, forms and embeds as reviewed components. Keep HTML sanitization enabled.

Check real phones or narrow viewports, tablet and desktop, zoom, keyboard focus, headings, contrast, touch targets, image sizing, long text, tables, menus and layout shifts. Inspect the favicon and touch icon. Use actual video titles, locally served approved poster images, accessible play controls and a working external fallback. Load the remote player on request. Test playback with the deployed script policy. Verify testimonial attribution, product relevance, book links, event journeys and external profile links including fragment targets. Compare FAQ text with visible content and JSON-LD. Keep factual claims traceable.

## 3. Prove recovery before changing the source

Back up the database, plugins, theme, uploads, redirects, server rules, DNS records, environments, scheduler and integration settings privately. Record checksums, retention, the recovery owner and a separate off-account copy. Restore to a disposable environment with outbound effects disabled. Check content counts, media, editor access and representative routes. Record the time to recover, the content freeze or final delta process and a tested routing reversal. Block production changes until recovery works.

## 4. Integrate and verify

Follow [WordPress and search](wordpress.md) and [forms and newsletters](integrations.md). Register every missing adapter with an owner and a test. Serve historical uploads from a reviewed manifest or a fixed-origin mapping. Verify MIME and actual bytes, avoid exposing the protected CMS and reconcile changed media at cutover. Recreate redirects on the active frontend or hosting layer. Check duplicate parameters, attribution, redirect loops and unrelated sibling routes.

Run typecheck, tests, both builds and smoke checks in CI. Exercise publication, revisions, SEO changes, private/password/future content, slug changes, trash and recovery on the isolated CMS. Test cache freshness and withdrawal from rendered pages, lists, metadata and sitemaps. A fixture pass cannot close these checks.

## 5. Accept protected staging

Review a feature PR into staging. Deploy the exact reviewed commit using the [cPanel runbook](deployment.md). Check anonymous denial and reviewer access to pages, static assets, downloads and readiness. Verify noindex, no public staging sitemap and no live tracking, mail or CRM writes. Compare the actual serving commit and build assets, including encoded Next.js chunks, fonts, images and CSS. Check for stale workers and browser errors. Drill rollback.

### URL audit

Copy [the synthetic register](../config/url-register.example.json) to `url-register.private.json`. Use one file per origin. Each unique local `path` includes its exact query if needed. Supply the expected integer `status`, a production-relative `canonical` for HTML, production `noindex` where relevant and a `mime` without parameters. Supply `location` for redirects, using a path for the deployment origin or an absolute HTTPS URL for another origin. Use only safe read-only URLs with synthetic parameters. Omit secrets, personal data, confirmation links and actions.

```sh
# Set STAGING_ACCESS_FILE as described in deployment.md
npm run audit:urls -- https://staging.example.com url-register.private.json audit-results-stage.json --staging https://example.com
# Run again after authorized cutover
npm run audit:urls -- https://example.com url-register.private.json audit-results-live.json
```

The staging pass requires anonymous 401/403 before every authenticated request, noindex on HTML and public production canonicals. The audit never follows redirects. It checks the first hop and writes a new private report. Use a fresh output name on reruns. Check final destinations, fragment targets, robots for specific crawlers, schema, body content, image bytes and interactive journeys separately. Keep environment-specific routes such as robots and XML in separate registers. Resolve every failure or document an explicit owner decision with impact and follow-up.

## 6. Promote, observe and retire

Compare the accepted staging tree with the proposed main release. Repeat acceptance after any change. Obtain review and CI on the staging-to-main PR, then verify the resulting main SHA and tree. Reconcile the final database and uploads delta, prepare cache invalidation and record the rollback trigger and operator. Obtain separate approval for routing, DNS, external sends and any exceptional network policy. Avoid unrelated nameserver, MX or TXT changes.

After switch, recheck TLS, both hostname variants, serving SHA, assets, all public URLs, CMS privacy, protected staging, forms, sitemap and reporting. Monitor errors, delivery and regeneration through the next real publication. Reverse on private data exposure, broken critical journeys or unrecoverable readiness failure. Preserve new writes and delivery history. Report each pending observation with an owner.

If a temporary rehearsal host exists, confirm zero app, cron, gateway, DNS and certificate dependencies. Retain a verified private recovery copy. With explicit removal approval, retire only that record, app and virtual host, archive remaining files and verify DNS expiry plus unaffected production and staging. Keep normal staging protected.

## Release record

Copy this table into the private site handoff. Record each result as passed, blocked, pending or inapplicable with a reason. Share sanitized summaries in PRs.

| Evidence | Owner | Result, timestamp and private reference |
| --- | --- | --- |
| Scope, route counts, exceptions, missing adapters and consent purposes | Site owner | |
| Isolation, checksums, restore and final delta | Hosting operator | |
| Branch, SHA, tree, CI, plugin versions and schema checks | Developer | |
| Gate, URL reports, screenshots, conversions, privacy and rollback | Reviewer | |
| Main approval, cutover window, serving SHA and rollback decision | Release owner | |
| Sitemap fetch, indexing samples, reporting sync, consent and delivery | Integration owners | |
| Unresolved items, next checks and temporary host retirement | Site owner | |
