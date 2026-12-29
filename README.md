# ReadySpace Headless WordPress Starter Template

Use this project to move an existing WordPress site to Next.js App Router and TypeScript on ReadySpace cPanel. WordPress retains editorial control. The frontend reads content and SEO through WPGraphQL. Keep WordPress REST and Rank Math REST out of the data path.

**Start with the [migration workflow](docs/migration.md)** and copy the [site handoff](docs/handoff-prompt.md) into the private site project. Each migration gets its own repository, URL register, approvals and recovery plan. This repository never deploys a customer site.

## What works today

| Area | Included in this checkout | Required for a new site |
| --- | --- | --- |
| Content | URI-based posts and pages, blog and taxonomy archives, pagination, menus and sanitized HTML | Audit original paths, rebuild builder features and map media, custom routes and redirects |
| SEO | The v2 renderer, health route and fixtures use the [legacy snapshot schema](docs/legacy-bridge.md) | Use the [WordPress.org Rank Math bridge](docs/wordpress.md) alone. Run the directory probe and port the site queries, metadata, readiness, archives and gateway together before release |
| Access | Staging noindex and reviewer-aware checks | Configure an independent HTTPS gate on the host, protect the CMS and verify both denied and authorized requests |
| Conversion | Optional server-side lead and pending signup handler, consent controls for GA4 or GTM and Maps | Verify each form destination, implement confirmation separately and validate the [optional newsletter plugin](docs/integrations.md) with an isolated audience |
| Release | GitHub checks, cPanel candidate, serving commit verification and rollback | Prove restore, accept staging, review the exact release and approve routing separately |

The directory plugin has a different GraphQL contract. Installing it alone will **not** make this checkout ready to deploy. The template retains its earlier adapter for existing users and regression tests. Do not install it on a new migration or run two SEO bridges.

## Start locally

Create a site repository with **Use this template**, clone it in GitHub Desktop and create a feature branch from staging. Use Node 22 and a private development environment.

```sh
cp .env.example .env.local
chmod 600 .env.local
npm ci
npm run dev
```

Keep placeholders in `.env.example`. Set the public canonical origin, actual deployment origin, CMS endpoint, name, locale and menu in `.env.local`. Only public values belong in `NEXT_PUBLIC_*`. Store server settings outside web roots and Git. Leave integrations disabled.

Run `npm run check`, `npm run build` and `npm run smoke` in a clean fixture checkout. CI exercises both deployment modes, the legacy PHP harness and a separate WordPress.org bridge fixture. For the separate directory contract, run `node --env-file=.env.local scripts/check-directory.mjs /known-public-page/` against an approved private test CMS. Site acceptance also requires [release evidence](docs/migration.md#release-record).

## Operator guides

- [WordPress, Rank Math, sitemaps and Google reporting](docs/wordpress.md)
- [Forms, newsletters, analytics and integrations](docs/integrations.md)
- [Protected staging, cPanel promotion and rollback](docs/deployment.md)
- [Original v2 audit](docs/audit.md) and [historical validation](docs/validation.md)

## Licensing

The template uses [MIT](LICENSE). The separately packaged legacy plugin in `wordpress/readyspace-headless/` uses GPL-3.0-or-later under its own license. Install directory plugins separately and verify licenses and supported versions, including any Rank Math PRO entitlement.
