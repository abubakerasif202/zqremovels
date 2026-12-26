# 05 — Internal Linking Architecture

Verified with `node scripts/internal-link-graph.mjs --dir site-dist` (local build, 81 indexable pages, 92 crawled HTTP 200 pages):

| Metric | Before | After |
|---|---:|---:|
| Internal link instances | 10,173 | 10,173 |
| Navigation / chrome links | 7,767 (76%) | 7,767 (76%) |
| Contextual links (inside `<main>`) | 2,406 (24%) | 2,406 (24%) |
| Broken internal links | **0** | **0** |
| Internal links through a redirect | **0** | **0** |
| Orphans (no incoming link) | **0** | **0** |
| Contextual orphans (no `<main>` link) | **0** | **0** |
| Canonical mismatches | **0** | **0** |
| Max crawl depth | 2 (D0: 1, D1: 55, D2: 25) | 2 (D0: 1, D1: 55, D2: 25) |

## Source-Level Improvements

- `site-src/content/office-removals-adelaide/index.html`: Replaced legacy `/removalists-north-adelaide/` redirect target with direct contextual link to `/removalists-northern-adelaide/` (`Northern Adelaide Commercial Moves`), reinforcing the northern commercial corridor (`commercial removalists salisbury` / `commercial removalists adelaide`).
- `site-src/data/clearance-guides.mjs` & `site-src/data/clearance-pages.mjs`: Added Home-rooted visible breadcrumbs and cross-links between the 4 priority clearance pages, moving quotes, partner referrals, and official SA resources (`whichbin.sa.gov.au`, `greenindustries.sa.gov.au`, `sa.gov.au`, `cbs.sa.gov.au`).

See [`internal-links-before.csv`](file:///C:/Users/abuba/zqremovels-worktrees/next-seo-growth-phase/docs/seo/next-phase/internal-links-before.csv) and [`internal-links-after.csv`](file:///C:/Users/abuba/zqremovels-worktrees/next-seo-growth-phase/docs/seo/next-phase/internal-links-after.csv).
