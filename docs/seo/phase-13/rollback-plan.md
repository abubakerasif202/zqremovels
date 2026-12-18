# Phase 13 rollback plan (2026-12-18)

## Repository changes (branch `seo/phase-13-recovery`, not merged or deployed)

Nothing here is live yet. Before merge, discard the branch. After merge, `git revert <merge commit>`, or promote the previous Vercel deployment. The last production deployment before this work is `dpl_2P3pJkgky43ryZUu4uAWtz8kvXb4` (main `b0c4d71`).

Commits by purpose:
- Same-day 24/7 wording: `site-src/data/seo-v4.mjs`, `tests/phase13-same-day-hours.test.mjs`.
- Clearance $140 disposal fee (pricing page only): `site-src/data/clearance-pages.mjs` and five test files that allow that one phrase.
- Medindie and Toorak Gardens descriptions: `scripts/build-site.mjs`, `site-src/data/seo-v4.mjs`.
- Documentation under `docs/seo/phase-13/`.

## Live changes already made outside git

Vercel project domain settings, 2026-12-18 (already live):
- `zqremovals.au` and `www.zqremovals.au` had `redirect: zqremovalsadelaide.com.au`, status 308; both are now `redirect: null`.
- Rollback for each hostname: `vercel api /v9/projects/prj_6vIhorJ04HTaDOn6oOSHNsezQ4Oh/domains/<hostname> -X PATCH -F redirect=zqremovalsadelaide.com.au -F redirectStatusCode=308`.
- Effect of rollback: legacy URLs return to the two-hop path and `/legacy-sitemap.xml` returns 404 again.

Search Console: the legacy sitemap was resubmitted. There is nothing to undo; delete the submission in Search Console only if the legacy sitemap is retired.

## Check after any rollback

`curl -I https://zqremovals.au/` returns 308 to the primary domain; `https://zqremovalsadelaide.com.au/` returns 200.
