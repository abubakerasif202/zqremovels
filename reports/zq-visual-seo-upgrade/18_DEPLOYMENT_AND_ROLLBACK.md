# Deployment and rollback
Not pushed, merged or deployed. Local branch `feat/visual-seo-upgrade` in WSL `~/projects/zq-visual-upgrade`.

To release: push, open a PR, check a clearance-enabled preview on a real phone including Safari, merge, then `vercel promote` (domains are not assigned automatically). After deploy run `node scripts/update-sitemap-content-history.mjs --production --date=<date> --only=/,/contact-us/` so both pages record the live content.

Rollback: promote `dpl_EX785RvNEmHmXhiGermhQqbbzPez` (production build of 7d5f362), or revert the commits.
