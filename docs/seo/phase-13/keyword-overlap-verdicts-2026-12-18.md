# Keyword overlap verdicts (2026-12-18)

Source: Search Console cannibalisation report and query-to-page data, 90 days to 2026-12-17, property `sc-domain:zqremovalsadelaide.com.au`. Volumes are small (tens to low hundreds of impressions), so every verdict is low confidence; recheck at the 28-day mark. The page-to-intent table is in `keyword-page-mapping.md`.

Rule applied: overlap counts as harmful only when the intended owner ranks worse than the competing page, or impressions split across three or more pages with no clear leader. No redirect, noindex or deletion is recommended on overlap alone.

| Query theme | Owner page | Competing page(s) | Evidence | Verdict |
|---|---|---|---|---|
| removalists adelaide | `/` | `/removalists-adelaide/` | Home 88 impressions at 10.3 (4 clicks); hub 4 at 83.8 | No cannibalisation. Home stays primary. |
| removalists adelaide prices | `/removalists-adelaide-prices/` | `/adelaide-moving-guides/removalists-cost-adelaide/` | Prices 215 at 13.0; guide 121 at 15.4 | Both page 2, owner ahead. Titles already split rates vs cost factors. Keep both. |
| cheap removalists adelaide | `/cheap-removalists-adelaide/` | `/removalists-adelaide-prices/` | Cheap 118 at 14.1; prices 49 at 39.2 | Owner clearly ahead. No action. |
| removalist unley park | `/removalists-unley-park/` | `/removalists-unley/` | Unley Park 82-91 at 8.8-9.8; Unley 19-43 at 26-28 | Owner ahead by about 17 positions. Not harmful. |
| removalist salisbury | `/removalists-salisbury/` | `/`, `/removalists-northern-adelaide/` | Salisbury 80 at 19.0; others at about 70 | Owner ahead; the problem is the owner's own position. |
| office or commercial removalists salisbury | `/office-removals-adelaide/` / `/removalists-salisbury/` | each other, northern hub | 33-40% shares each, positions 31-98 | Ownership unclear, low volume. Link the office page and Salisbury page to each other; no new page. |
| house clearance (generic) | `/property-clearance-adelaide/` | `/house-clearance-prices-adelaide/`, former `/house-clearance-adelaide/` (301) | Three-way split at 63-82 | Real split, but the old URL is already redirected. Re-measure after Google processes the 301. |
| estate clearance adelaide | `/deceased-estate-clearance-adelaide/` | property, prices, pre-sale, former house-clearance | Owner 19 at 33.5; four others 3-17 at 61-93 | Owner ahead; fix with contextual links from the other pages. |
| zq removals (brand) | `/` | about, prices, services | Home 155 at 1.4, 27 of 28 clicks | Healthy. |
| queens park removalists | `/removalists-queens-park/` | `/` | 42 vs 47 at 9.8 | Equal; leave. |

## Sitewide link observation

In a local clearance preview build (`node scripts/build-site.mjs --clearance-review`), every clearance page receives 108 inbound links, all from sitewide navigation or footer. Contextual links between clearance pages exist inside the templates in `site-src/data/clearance-pages.mjs`.

## Decisions

1. No redirects, noindex or deletions on overlap alone.
2. Homepage stays the primary `removalists adelaide` ranking page.
3. Clearance work targets owner clarity and contextual links, not new pages.
