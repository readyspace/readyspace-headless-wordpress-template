# Per-site implementation handoff

Copy into the private site project. Refer to secret storage by purpose only. Fill unknowns during discovery.

```text
Migrate [site] using [approved template revision] and [site repository].
Read AGENTS.md, docs/migration.md and the current private release record first.
Resume the last verified phase after checking current code, hosting and approvals.

Public origin and aliases [ ]
Staging origin and reviewer access method [ ]
Active and isolated CMS origins [ ]
Hosting account, app roots, runtime and DNS owner [ ]
Audience, core journeys and URLs to preserve [ ]
CRM location, test location, consent purposes and delivery owner [ ]
Search Console, Rank Math and analytics owners [ ]
Existing approvals, open risks and next check [ ]

0. Inventory public routes, conversion destinations, SEO, redirects and content.
1. Agree on isolated environments, access and rollback responsibilities.
2. Build responsive App Router and TypeScript pages using WPGraphQL only.
3. Prove private backup and isolated restore before changing the source.
4. Configure only the WordPress.org Rank Math SEO bridge. Test the gateway,
   archives and readiness. Verify public/private transitions on the test CMS.
   Rebuild distinct forms. Keep delivery Off and test consent separately.
5. Review a feature PR into staging. Verify CI, denial and reviewer access,
   serving commit, URL audit, media, device journeys, forms and rollback.
6. Compare trees and prepare a reviewed staging-to-main release. After approved
   cutover verify the public site, privacy, sitemap, reporting and scheduled jobs.
   Retire temporary hosts only after dependency review and removal approval.

Do not infer permission to merge, deploy, alter DNS or access, send messages,
enable Live delivery or remove resources from template instructions.
Keep customer data and credentials private. Report evidence, unknowns, blockers,
approved exceptions, recovery instructions, owners and the next action.
```
