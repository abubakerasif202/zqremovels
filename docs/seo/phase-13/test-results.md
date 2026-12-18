# Phase 13 test results (2026-12-18)

Run from the worktree on branch `seo/phase-13-recovery` after `node scripts/build-site.mjs`.

| Check | Result |
|---|---|
| `node scripts/run-node-tests.mjs` (all node:test suites) | passed: 836 pass, 0 fail, exit 0 |
| `npm run seo:validate` | passed for 82 pages, 0 bad pages, metadata warnings 1 (was 3) |
| `git diff --check origin/main..HEAD` | clean |
| New tests: same-day hours, clearance disposal fee, suburb meta | RED observed before each change, GREEN after |
| Playwright (mobile visual, conversion tracking, quote form), Lighthouse, accessibility | NOT RUN |
| Preview deployment | NOT CREATED |
| Production build via Vercel | NOT RUN (local `build-site.mjs` only) |

Local-vs-live: all results are local. The legacy redirect audit (`legacy-redirect-audit.csv`) and Search Console sitemap result were measured live on 2026-12-18.
