# Phase 13 progress tracker

Branch: `seo/phase-13-recovery` (worktree `C:\Users\abuba\zqremovels-worktrees\phase13`, based on `origin/main` b0c4d71, 2026-12-18).
Resume rule: read this file first; do not redo items marked DONE.

## Status

| Phase | Scope | Status |
|---|---|---|
| 13A | Repo and production audit | PARTIAL: architecture and production host confirmed; see baseline-audit.md |
| 13B | GSC integration | PARTIAL: properties, sitemaps, removalists-adelaide query-to-page, cannibalisation report pulled |
| 13C | Legacy migration audit | DONE (audit): 224/224 resolve to 200; fix needs owner approval, see migration-report.md |
| 13D | Removalists Adelaide | PARTIAL: cannibalisation NOT confirmed for this query (see baseline-audit.md) |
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
