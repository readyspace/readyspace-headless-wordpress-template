# Template validation

Use a clean checkout on Node 22 without customer credentials. Run the same checks as the [GitHub workflow](../.github/workflows/ci.yml).

```sh
npm ci
npm audit --audit-level=high
npm run check
SITE_ENV=staging npm run build && SMOKE_ENV=staging npm run smoke
SITE_ENV=production npm run build && SMOKE_ENV=production npm run smoke
bash -n scripts/deploy.sh
bash -n scripts/rollback.sh
node --check app.js
```

The HTTP smoke test starts a loopback CMS fixture and the built Next.js server. It checks rendered pages and social metadata, multiple JSON-LD scripts, media, sanitization, archive noindex, missing routes, protected readiness failures, sitemap inclusion and exclusion, invalid preview and webhook rejection, and disabled signup.

Follow the [disposable WordPress check](wordpress.md#reproduce-the-directory-check-locally) to lint and run the PHP fixture. It uses public plugin downloads and the same WPGraphQL documents as the frontend. Check the pinned versions before changing the fixture.

## Site acceptance

Before a site release, complete the [private evidence record](migration.md#release-record). Verify the actual gateway, theme, Rank Math configuration, homepage and archive coverage, private content transitions, original URLs, media, redirects, forms, consent, reporting and cPanel rollback. Keep unresolved CMS integration work in draft. The template checks neither change live hosts nor authorize newsletter delivery.
