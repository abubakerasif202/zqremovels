# ZQ Removals Adelaide — SEO Baseline Inventory

Date: 2026-12-23
Source CSV: `private/seo-baseline/zq-removals-seo-data.csv` (91 unique URLs, 18 columns)
Source Copy: `private/seo-baseline/zq-removals-website-copy.md` (91 URL sections, dated 23 December 2026)
Repository Base: `origin/main` at `e768ee5` (PR #215)

## Summary Counts

- Total unique baseline sitemap URLs: **91**
- Duplicate titles: **0** | Duplicate descriptions: **0** | Missing H1: **0** | Missing image alt: **0**
- HTTP 200: **91** | Apex canonical matches: **91**
- Clearance indexable pages: **10** (plus 3 noindex utility routes not in sitemap: `/get-clearance-quote/`, `/clearance-restricted-items/`, `/clearance-partnerships/`)
- Suburb pages with <35% exported uniqueness: **20**
- Note: Remote crawl TTFB values (2.0-4.2s) are single-fetch snapshot measurements, not field Core Web Vitals.

## Snapshot vs Repository (`e768ee5`)

- Supplied CSV matches the 91 required production paths in `scripts/check-production-sitemap.mjs`.
- PR #214 (`6bf014a`) clarified clearance cost and estate anchors; PR #215 (`e768ee5`) improved office, urgent, house, apartment, Brighton, Allenby Gardens, best-time-to-move, and couch disposal copy.
- Authenticated GSC still records legacy `/house-clearance-adelaide/` (178 imp, last crawled `2026-12-04`); `vercel.json` permanently redirects (301) it to `/property-clearance-adelaide/`.

## Complete 91-URL Baseline Inventory

| # | Path | Status | Words | Title Len | Desc Len | Out Links | In Links | Suburb Unique % | Robots |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `/` | 200 | 2087 | 43 | 129 | 68 | 90 | - | index,follow,max-image-preview:large |
| 2 | `/about/` | 200 | 807 | 57 | 126 | 52 | 90 | - | index,follow,max-image-preview:large |
| 3 | `/contact-us/` | 200 | 1080 | 51 | 133 | 52 | 90 | - | index,follow,max-image-preview:large |
| 4 | `/insurance-and-coverage/` | 200 | 762 | 34 | 143 | 52 | 90 | - | index,follow,max-image-preview:large |
| 5 | `/adelaide-movers-and-packers/` | 200 | 1004 | 41 | 139 | 52 | 90 | - | index,follow,max-image-preview:large |
| 6 | `/removalists-adelaide-prices/` | 200 | 3075 | 60 | 127 | 59 | 90 | - | index,follow,max-image-preview:large |
| 7 | `/house-clearance-prices-adelaide/` | 200 | 730 | 49 | 145 | 54 | 90 | - | index,follow |
| 8 | `/services/` | 200 | 748 | 61 | 150 | 53 | 90 | - | index,follow |
| 9 | `/adelaide-to-brisbane-removals/` | 200 | 2474 | 52 | 130 | 52 | 90 | - | index,follow,max-image-preview:large |
| 10 | `/adelaide-to-canberra-removals/` | 200 | 2470 | 52 | 138 | 52 | 90 | - | index,follow,max-image-preview:large |
| 11 | `/adelaide-to-perth-removals/` | 200 | 2437 | 49 | 132 | 52 | 90 | - | index,follow,max-image-preview:large |
| 12 | `/furniture-removalists-adelaide/` | 200 | 4532 | 60 | 139 | 61 | 90 | - | index,follow,max-image-preview:large |
| 13 | `/interstate-removals-adelaide/` | 200 | 2432 | 54 | 150 | 59 | 90 | - | index,follow,max-image-preview:large |
| 14 | `/office-removals-adelaide/` | 200 | 3127 | 56 | 150 | 55 | 90 | - | index,follow,max-image-preview:large |
| 15 | `/packing-services-adelaide/` | 200 | 1912 | 53 | 146 | 55 | 90 | - | index,follow,max-image-preview:large |
| 16 | `/house-removals-adelaide/` | 200 | 2174 | 59 | 140 | 62 | 90 | - | index,follow,max-image-preview:large |
| 17 | `/removalists-queens-park/` | 200 | 823 | 47 | 145 | 53 | 3 | - | index,follow,max-image-preview:large |
| 18 | `/adelaide-to-sydney-removalists/` | 200 | 2658 | 44 | 124 | 54 | 90 | - | index,follow,max-image-preview:large |
| 19 | `/adelaide-to-melbourne-removalists/` | 200 | 2605 | 47 | 158 | 53 | 90 | - | index,follow,max-image-preview:large |
| 20 | `/cheap-removalists-adelaide/` | 200 | 1418 | 60 | 124 | 52 | 90 | - | index,follow,max-image-preview:large |
| 21 | `/same-day-removalists-adelaide/` | 200 | 2256 | 50 | 138 | 52 | 90 | - | index,follow,max-image-preview:large |
| 22 | `/apartment-removalists-adelaide/` | 200 | 1934 | 58 | 148 | 52 | 90 | - | index,follow,max-image-preview:large |
| 23 | `/moving-company-adelaide/` | 200 | 800 | 52 | 129 | 52 | 90 | - | index,follow,max-image-preview:large |
| 24 | `/services/piano-movers-adelaide/` | 200 | 2177 | 50 | 150 | 52 | 90 | - | index,follow,max-image-preview:large |
| 25 | `/property-clearance-adelaide/` | 200 | 1351 | 48 | 112 | 54 | 90 | - | index,follow |
| 26 | `/deceased-estate-clearance-adelaide/` | 200 | 760 | 58 | 140 | 54 | 90 | - | index,follow |
| 27 | `/downsizing-services-adelaide/` | 200 | 541 | 54 | 158 | 54 | 90 | - | index,follow |
| 28 | `/furniture-disposal-adelaide/` | 200 | 564 | 60 | 160 | 54 | 90 | - | index,follow |
| 29 | `/garage-clearance-adelaide/` | 200 | 505 | 58 | 139 | 54 | 90 | - | index,follow |
| 30 | `/rental-property-clearance-adelaide/` | 200 | 549 | 58 | 152 | 54 | 90 | - | index,follow |
| 31 | `/commercial-clearance-adelaide/` | 200 | 449 | 53 | 149 | 55 | 90 | - | index,follow |
| 32 | `/rubbish-removal-adelaide/` | 200 | 416 | 57 | 141 | 54 | 90 | - | index,follow |
| 33 | `/pre-sale-property-clearance-adelaide/` | 200 | 418 | 59 | 138 | 54 | 90 | - | index,follow |
| 34 | `/removalists-adelaide/` | 200 | 3439 | 53 | 152 | 91 | 90 | - | index,follow,max-image-preview:large |
| 35 | `/removalists-adelaide-cbd/` | 200 | 1798 | 52 | 154 | 55 | 90 | 26.1 | index,follow,max-image-preview:large |
| 36 | `/removalists-andrews-farm/` | 200 | 1861 | 38 | 130 | 56 | 11 | 57.5 | index,follow,max-image-preview:large |
| 37 | `/removalists-elizabeth/` | 200 | 1902 | 35 | 151 | 56 | 8 | 62.0 | index,follow,max-image-preview:large |
| 38 | `/removalists-gawler/` | 200 | 1859 | 32 | 132 | 56 | 11 | 48.6 | index,follow,max-image-preview:large |
| 39 | `/removalists-glenelg/` | 200 | 1846 | 50 | 145 | 61 | 90 | 27.2 | index,follow,max-image-preview:large |
| 40 | `/removalists-marion/` | 200 | 1780 | 32 | 132 | 59 | 90 | 24.8 | index,follow,max-image-preview:large |
| 41 | `/removalists-mawson-lakes/` | 200 | 1981 | 50 | 145 | 57 | 90 | 66.8 | index,follow,max-image-preview:large |
| 42 | `/removalists-northern-adelaide/` | 200 | 1652 | 55 | 147 | 59 | 90 | 69.7 | index,follow,max-image-preview:large |
| 43 | `/removalists-norwood/` | 200 | 1783 | 43 | 143 | 59 | 90 | 24.7 | index,follow,max-image-preview:large |
| 44 | `/removalists-salisbury/` | 200 | 1971 | 35 | 150 | 58 | 90 | 62.3 | index,follow,max-image-preview:large |
| 45 | `/removalists-southern-adelaide/` | 200 | 2885 | 55 | 140 | 57 | 90 | 82.5 | index,follow,max-image-preview:large |
| 46 | `/removalists-adelaide-hills/` | 200 | 1245 | 50 | 145 | 56 | 90 | 66.3 | index,follow,max-image-preview:large |
| 47 | `/removalists-burnside/` | 200 | 1594 | 34 | 132 | 59 | 12 | 24.7 | index,follow,max-image-preview:large |
| 48 | `/removalists-prospect/` | 200 | 1730 | 34 | 135 | 55 | 10 | 63.3 | index,follow,max-image-preview:large |
| 49 | `/removalists-unley/` | 200 | 1532 | 58 | 150 | 60 | 9 | 22.7 | index,follow,max-image-preview:large |
| 50 | `/removalists-goodwood/` | 200 | 1395 | 34 | 132 | 60 | 5 | 15.7 | index,follow,max-image-preview:large |
| 51 | `/removalists-kensington-gardens/` | 200 | 1555 | 48 | 131 | 56 | 10 | 26.3 | index,follow,max-image-preview:large |
| 52 | `/removalists-stepney/` | 200 | 1412 | 33 | 129 | 57 | 4 | 14.5 | index,follow,max-image-preview:large |
| 53 | `/removalists-st-peters/` | 200 | 1524 | 35 | 149 | 57 | 6 | 59.8 | index,follow,max-image-preview:large |
| 54 | `/removalists-magill/` | 200 | 1562 | 32 | 140 | 59 | 4 | 23.1 | index,follow,max-image-preview:large |
| 55 | `/removalists-campbelltown/` | 200 | 1540 | 38 | 130 | 58 | 3 | 20.1 | index,follow,max-image-preview:large |
| 56 | `/removalists-modbury/` | 200 | 1858 | 33 | 144 | 55 | 8 | 58.4 | index,follow,max-image-preview:large |
| 57 | `/removalists-munno-para/` | 200 | 1853 | 36 | 136 | 56 | 8 | 59.3 | index,follow,max-image-preview:large |
| 58 | `/removalists-pennington/` | 200 | 1650 | 36 | 142 | 59 | 4 | 24.8 | index,follow,max-image-preview:large |
| 59 | `/removalists-port-adelaide/` | 200 | 1666 | 39 | 134 | 58 | 9 | 25.4 | index,follow,max-image-preview:large |
| 60 | `/removalists-west-lakes/` | 200 | 1621 | 36 | 135 | 58 | 8 | 20.5 | index,follow,max-image-preview:large |
| 61 | `/removalists-henley-beach/` | 200 | 1755 | 38 | 135 | 57 | 8 | 63.0 | index,follow,max-image-preview:large |
| 62 | `/removalists-grange/` | 200 | 1602 | 32 | 143 | 57 | 7 | 53.6 | index,follow,max-image-preview:large |
| 63 | `/removalists-semaphore/` | 200 | 1709 | 35 | 149 | 57 | 5 | 64.5 | index,follow,max-image-preview:large |
| 64 | `/removalists-brighton/` | 200 | 1664 | 52 | 132 | 54 | 4 | 34.9 | index,follow,max-image-preview:large |
| 65 | `/removalists-woodcroft/` | 200 | 1377 | 35 | 126 | 58 | 8 | 19.2 | index,follow,max-image-preview:large |
| 66 | `/removalists-medindie/` | 200 | 1548 | 55 | 156 | 55 | 6 | 32.0 | index,follow,max-image-preview:large |
| 67 | `/removalists-walkerville/` | 200 | 1501 | 37 | 137 | 57 | 4 | 60.7 | index,follow,max-image-preview:large |
| 68 | `/removalists-mitcham/` | 200 | 1548 | 33 | 134 | 58 | 7 | 22.6 | index,follow,max-image-preview:large |
| 69 | `/removalists-west-beach/` | 200 | 1642 | 36 | 147 | 56 | 7 | 61.6 | index,follow,max-image-preview:large |
| 70 | `/removalists-henley-beach-south/` | 200 | 1586 | 44 | 145 | 56 | 7 | 61.2 | index,follow,max-image-preview:large |
| 71 | `/removalists-linden-park/` | 200 | 1533 | 37 | 142 | 57 | 6 | 61.4 | index,follow,max-image-preview:large |
| 72 | `/removalists-toorak-gardens/` | 200 | 1437 | 55 | 157 | 56 | 12 | 57.3 | index,follow,max-image-preview:large |
| 73 | `/removalists-hyde-park/` | 200 | 1616 | 55 | 129 | 58 | 10 | 56.1 | index,follow,max-image-preview:large |
| 74 | `/removalists-malvern/` | 200 | 1557 | 52 | 144 | 57 | 8 | 30.7 | index,follow,max-image-preview:large |
| 75 | `/removalists-unley-park/` | 200 | 1177 | 55 | 134 | 57 | 12 | 46.0 | index,follow,max-image-preview:large |
| 76 | `/removalists-allenby-gardens/` | 200 | 1454 | 41 | 130 | 58 | 6 | 17.1 | index,follow,max-image-preview:large |
| 77 | `/removalists-golden-grove/` | 200 | 1951 | 38 | 139 | 57 | 4 | 65.7 | index,follow,max-image-preview:large |
| 78 | `/removalists-tea-tree-gully/` | 200 | 1828 | 40 | 142 | 57 | 5 | 65.2 | index,follow,max-image-preview:large |
| 79 | `/removalists-mount-barker/` | 200 | 1767 | 48 | 145 | 54 | 10 | 49.9 | index,follow,max-image-preview:large |
| 80 | `/adelaide-moving-guides/estimate-moving-volume-adelaide/` | 200 | 1090 | 52 | 143 | 53 | 5 | - | index,follow |
| 81 | `/adelaide-moving-guides/` | 200 | 3210 | 36 | 127 | 56 | 90 | - | index,follow,max-image-preview:large |
| 82 | `/adelaide-moving-guides/office-relocation-checklist-adelaide/` | 200 | 1953 | 56 | 146 | 53 | 11 | - | index,follow,max-image-preview:large |
| 83 | `/adelaide-moving-guides/prepare-house-move-adelaide/` | 200 | 1656 | 50 | 147 | 55 | 19 | - | index,follow,max-image-preview:large |
| 84 | `/adelaide-moving-guides/removalists-cost-adelaide/` | 200 | 1631 | 56 | 149 | 52 | 90 | - | index,follow,max-image-preview:large |
| 85 | `/adelaide-moving-guides/best-time-to-move-adelaide/` | 200 | 1366 | 46 | 139 | 52 | 90 | - | index,follow,max-image-preview:large |
| 86 | `/door-2-door-movers-alternative-adelaide/` | 200 | 1527 | 52 | 140 | 53 | 2 | - | index,follow,max-image-preview:large |
| 87 | `/adelaide-moving-guides/apartment-moving-tips-adelaide/` | 200 | 1965 | 57 | 141 | 52 | 90 | - | index,follow,max-image-preview:large |
| 88 | `/adelaide-moving-guides/moving-house-checklist-adelaide/` | 200 | 1820 | 45 | 150 | 53 | 90 | - | index,follow,max-image-preview:large |
| 89 | `/adelaide-moving-guides/how-to-choose-removalists-adelaide/` | 200 | 1787 | 48 | 141 | 54 | 90 | - | index,follow,max-image-preview:large |
| 90 | `/adelaide-moving-guides/best-time-to-book-removalists-adelaide/` | 200 | 1803 | 52 | 146 | 52 | 90 | - | index,follow,max-image-preview:large |
| 91 | `/adelaide-moving-guides/how-to-prepare-furniture-for-moving/` | 200 | 1755 | 49 | 153 | 54 | 90 | - | index,follow,max-image-preview:large |
