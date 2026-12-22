# ZQ Removals Adelaide — SEO & GSC Findings

Date: 2026-12-23
Sources:
- Supplied baseline CSV (`private/seo-baseline/zq-removals-seo-data.csv`): 91 unique sitemap URLs, 18 columns, all HTTP 200, all canonicals on `https://zqremovalsadelaide.com.au`.
- Supplied website copy export (`private/seo-baseline/zq-removals-website-copy.md`): 30,920 lines, 91 URL sections, dated 23 December 2026.
- Authenticated Google Search Console API (`sc-domain:zqremovalsadelaide.com.au`), finalized data through `2026-12-20`.

Note: Findings below explicitly separate **measured data** (from GSC API and baseline CSV/repository inspection) from **editorial/strategic assessments**.

## 1. Google Search Console Overview (Measured)

| Period | Clicks | Impressions | Pages with Impressions |
| --- | --- | --- | --- |
| Last 90 days (`2026-09-22` to `2026-12-20`) | 145 | 31,611 | 91 |
| Latest 28 days (`2026-11-23` to `2026-12-20`) | 75 | 17,772 | 88 |
| Previous 28 days (`2026-10-26` to `2026-11-22`) | 43 | 7,337 | 71 |
| 28d vs Prev 28d change | +74.4% | +142.2% | +17 pages |

Device split (latest 28 days, `byProperty`):
- Mobile: 51 clicks, 5,165 impressions, 0.99% CTR, avg position 21.33.
- Desktop: 22 clicks, 10,722 impressions, 0.21% CTR, avg position 38.67.
- Tablet: 1 click, 407 impressions, 0.25% CTR, avg position 36.67.

Sitemap status in GSC:
- `https://zqremovalsadelaide.com.au/sitemap.xml` (index): last submitted `2026-12-04`, last downloaded `2026-12-21`, 0 errors, 0 warnings.

## 2. Suburb Visibility Drops (Latest 28d vs Previous 28d, Measured)

Eight suburb pages with >=50 impressions in the previous 28 days dropped >25%:
- `/removalists-hyde-park/`: 297 -> 36 impressions (pos 12.21 -> 59.22)
- `/removalists-unley-park/`: 272 -> 43 impressions (pos 10.85 -> 24.7)
- `/removalists-medindie/`: 197 -> 13 impressions (pos 10.13 -> 35.0)
- `/removalists-kensington-gardens/`: 115 -> 0 impressions (pos 19.24 -> n/a)
- `/removalists-toorak-gardens/`: 126 -> 3 impressions (pos 8.39 -> 7.33)
- `/removalists-malvern/`: 384 -> 242 impressions (pos 18.16 -> 47.61)
- `/removalists-brighton/`: 99 -> 1 impression (pos 61.12 -> 10.0)
- `/removalists-unley/`: 121 -> 44 impressions (pos 24.23 -> 16.82)

Assessment: Several of these pages (`malvern` 30.7%, `medindie` 32.0%, `kensington-gardens` 26.3%, `brighton` 34.9%, `unley` 22.7%) still use the low-uniqueness boilerplate suburb template with only 4–12 incoming links. Upgrading them to differentiated `prioritySuburbProfiles` and strengthening internal links directly addresses this weakness.

## 3. Striking-Distance Commercial Opportunities (90d, Positions 4–20, Measured)

- `same day removalists`: 360 imp, 1 clk, pos 19.9
- `removalists adelaide prices`: 334 imp, 1 clk, pos 15.27
- `adelaide hills removals`: 216 imp, 2 clk, pos 12.81
- `adelaide hills removalists`: 203 imp, 0 clk, pos 14.44
- `cheap removalists adelaide`: 201 imp, 2 clk, pos 18.53
- `house removals adelaide`: 110 imp, 0 clk, pos 17.81
- `adelaide northern removals`: 108 imp, 0 clk, pos 19.07
- `removalists adelaide`: 104 imp, 4 clk, pos 13.77
- `business removals adelaide`: 100 imp, 0 clk, pos 12.49
- `business removals`: 77 imp, 0 clk, pos 16.65
- `commercial removalists adelaide`: 75 imp, 2 clk, pos 17.03
- `removalists gawler`: 66 imp, 1 clk, pos 13.64
- `house movers adelaide`: 65 imp, 1 clk, pos 17.26
- `removalists near me`: 62 imp, 5 clk, pos 6.08
- `removalist quote`: 49 imp, 1 clk, pos 16.0
- `affordable removalists adelaide`: 44 imp, 0 clk, pos 19.43
- `budget removals adelaide`: 42 imp, 0 clk, pos 12.02
- `2 men and a truck adelaide`: 22 imp, 1 clk, pos 10.64
- `adelaide estate clearances`: 11 imp, 0 clk, pos 15.09
- `house clearances adelaide`: 10 imp, 2 clk, 20% CTR, pos 8.3

## 4. Clearance Demand Signals (90d, Measured)

Clearance pages already generating impressions and clicks despite being relatively thin (416–760 words on service pages):
- `/property-clearance-adelaide/`: 195 imp, 4 clk, 2.05% CTR (last crawled `2026-12-22`, indexed PASS)
- `/house-clearance-adelaide/` (legacy 301 target): 178 imp, 3 clk (last crawled `2026-12-04`, awaiting recrawl of 301 to `/property-clearance-adelaide/`)
- `/deceased-estate-clearance-adelaide/`: 144 imp (28d)
- `/rubbish-removal-adelaide/`: 112 imp (28d)
- `/furniture-disposal-adelaide/`: 106 imp, 1 clk (28d)

Top clearance queries observed:
`house clearance` (124 imp), `estate clearance adelaide` (77 imp), `house clearances` (47 imp), `deceased estate clean up adelaide` (44 imp), `house clearance service` (34 imp), `property clearance` (24 imp), `adelaide rubbish removal` (22 imp), `furniture disposal adelaide` (20 imp), `house clearance adelaide` (16 imp, 4 clk), `couch removal adelaide` (13 imp), `property clearance services` (12 imp, 1 clk), `household rubbish removal adelaide` (12 imp), `adelaide estate clearances` (11 imp), `cost of clearing` (11 imp), `deceased estates adelaide` (11 imp), `house clearances adelaide` (10 imp, 2 clk), `downsizing services` (10 imp), `fridge rubbish removal in adelaide`, `downsizing services for seniors`, `garage clearing adelaide`, `commercial property clearance`.

## 5. Keyword Cannibalisation Observed (28d Query+Page, Measured)

1. `cost of removalist adelaide` / `removalist cost adelaide` / `furniture removal costs`: split almost evenly between `/removalists-adelaide-prices/` (transactional rate table) and `/adelaide-moving-guides/removalists-cost-adelaide/` (informational cost drivers). Action: sharpen intent separation and cross-link clearly.
2. `couch removal adelaide`: split across `/furniture-removalists-adelaide/` (9 imp), `/furniture-disposal-adelaide/` (6 imp), and `/rubbish-removal-adelaide/` (3 imp). Action: add explicit disposal callout on `/furniture-removalists-adelaide/` pointing unwanted couch/furniture disposal to `/furniture-disposal-adelaide/` and appliances to `/white-goods-removal-adelaide/`.
3. `commercial removalists salisbury`: split across `/removalists-salisbury/` (25 imp) and `/office-removals-adelaide/` (24 imp). Action: preserve clear local-vs-service cross-linking between Salisbury and `/office-removals-adelaide/`.
4. `house clearance` / `house clearances` / `estate clearance adelaide`: split between `/property-clearance-adelaide/` and legacy `/house-clearance-adelaide/` (301 redirect already in place in `vercel.json`, awaiting Google recrawl; never link to `/house-clearance-adelaide/`).
5. `apartment removalists`: split between `/apartment-removalists-adelaide/` (23 imp) and `/house-removals-adelaide/` (17 imp). Action: reinforce distinct apartment lift/loading intent and cross-links.

## 6. Technical & On-Page Baseline Audit (91 URLs, Measured from CSV & Copy Export)

- Duplicate titles: **0**
- Duplicate descriptions: **0**
- Missing H1 headings: **0**
- Missing image alt attributes: **0**
- Non-200 URLs: **0**
- Canonical mismatches (apex host): **0**
- Titles shorter than 45 or longer than 60 characters: **36** (1 over 60: `/services/` at 61 chars; 35 under 45 chars including `/`, `/insurance-and-coverage/`, `/adelaide-movers-and-packers/`, `/adelaide-moving-guides/`, `/adelaide-to-sydney-removalists/`, and 30 suburb pages).
- Descriptions shorter than 130 characters: **11** (shortest: `/property-clearance-adelaide/` at 112 chars).
- Pages with double FAQ headings in the baseline copy export: **8** (`/insurance-and-coverage/`, `/furniture-removalists-adelaide/`, `/interstate-removals-adelaide/`, `/moving-company-adelaide/`, `/removalists-southern-adelaide/`, `/removalists-henley-beach-south/`, `/adelaide-moving-guides/office-relocation-checklist-adelaide/`, `/adelaide-moving-guides/prepare-house-move-adelaide/`).
- Repeated closing CTA heading across 73 pages: `Request a quote for your preferred moving date.`.
- Pages with <20 incoming links (full HTML): **41** (lowest: `/door-2-door-movers-alternative-adelaide/` at 2, `/removalists-queens-park/` at 3, `/removalists-campbelltown/` at 3, 9 suburbs at 4, `/adelaide-moving-guides/estimate-moving-volume-adelaide/` at 5).
- Suburb pages <35% unique text (exported block-uniqueness metric, directional only): **20 suburbs** (`stepney` 14.5% through `brighton` 34.9%).
- Suburbs currently mentioning clearance: **19 / 45** (and only 10 with the dedicated clearance context block).
- Clearance service word counts: 416–760 words (opportunity to expand depth for buyer questions without fluff).
- Note on TTFB: Baseline CSV TTFB (2.0–4.2s) reflects single remote crawl fetches, not definitive production Core Web Vitals or field CrUX data.
