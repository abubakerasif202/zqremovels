# Phase 13 progress tracker

Branch: `seo/phase-13-recovery` (worktree `C:\Users\abuba\zqremovels-worktrees\phase13`, based on `origin/main` b0c4d71, 2026-12-18).
Resume rule: read this file first; do not redo items marked DONE.

## Status

| Phase | Scope | Status |
|---|---|---|
| 13A | Repo and production audit | PARTIAL: architecture and production host confirmed; see baseline-audit.md |
| 13B | GSC integration | PARTIAL: properties, sitemaps, removalists-adelaide query-to-page, cannibalisation report pulled |
| 13C | Legacy migration audit | DONE (audit): 224/224 resolve to 200; fix needs owner approval, see migration-report.md |
| 13D | Removalists Adelaide | DONE (audit): no cannibalisation; home stays primary; see keyword-overlap-verdicts-2026-12-18.md |
| 13E | Commercial pages | AUDITED: pages already comprehensive; see commercial-page-report.md; edits blocked on owner facts |
| 13F-13O | Everything else | NOT STARTED |

## Confirmed facts

1. The site is a static generator (`scripts/build-site.mjs`, `site-src/`, Vercel static output `site-dist/`), not Next.js. The Next.js migration exists on branches but is not deployed.
2. Local checkout `seo/serp-ctr-titles` (4f5a09e) is stale versus `origin/main`; all Phase 13 work happens in the worktree above. The old checkout has uncommitted changes that were left alone.
3. Both Search Console properties are readable through the `gsc-magic` connector: `sc-domain:zqremovalsadelaide.com.au` and `sc-domain:zqremovals.au`.
4. Legacy sitemap error: see baseline-audit.md section 4.

## Blocked on owner decision

- (resolved 2026-12-18) legacy domain redirects removed and sitemap resubmitted: 0 errors

## Next actions

1. Build `legacy-redirect-audit.csv` from `data/migration/legacy-paths.txt` (224 paths) by following each redirect.
2. Pull query-to-page for the 13E commercial pages and 13G suburb pages.
3. Add regression tests before each behavioural change.

## Session log 2026-12-18
- Production runs main b0c4d71 (matches this branch base). Legacy domain redirects removed; legacy sitemap resubmitted, 0 errors. 223/224 legacy URLs direct; 1 residual hop is Vercel trailing-slash normalisation.
- DONE: same-day 24/7 conditional wording + test (tests/phase13-same-day-hours.test.mjs).
- DONE: keyword-overlap-verdicts-2026-12-18.md.
- Clearance pages are env-gated; build them locally with `node scripts/build-site.mjs --clearance-review` (output in node_modules/.cache/zq-clearance-preview; node_modules is a junction to the main checkout).
- Missing facts, not published: $140 dump fee (applicability, GST, exceptions unverified).

## Next
1. Contextual links between clearance pages (estate page owns estate queries).
2. Suburb pass: Unley Park, Medindie, Toorak Gardens, Hyde Park, Malvern, Salisbury.
3. Internal-link graph, schema, sitemap tests, conversion tracking, full test run, rollback-plan.md, final-report.md.

## Update after clearance and suburb work
- DONE: $140 disposal fee (every job, GST included) on /house-clearance-prices-adelaide/ only, with tests. Contextual estate links already existed (regression test added).
- DONE: suburb review (suburb-optimisation-report.md), Medindie/Toorak Gardens descriptions, rollback-plan.md, test-results.md.
- Node suite 836/836 pass; seo:validate pass.
- NOT DONE: Playwright/Lighthouse/a11y, GA4 conversion audit, schema audit, competitor research, preview deploy.
