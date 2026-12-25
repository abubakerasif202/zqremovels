# Deployment and rollback
Not pushed, merged or deployed. Local branch `feat/visual-seo-upgrade` in WSL `~/projects/zq-visual-upgrade`.

To release: push, open a PR, check a preview with clearance enabled on a real phone including Safari, merge, then `vercel promote` (domains are not assigned automatically). After deploy run `node scripts/update-sitemap-content-history.mjs --production --date=<date> --only=/` so the homepage keeps its lastmod.

Rollback: promote `dpl_EX785RvNEmHmXhiGermhQqbbzPez` (production build of 7d5f362), or revert the commits.
