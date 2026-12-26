# 01 — Fresh Google Search Console Analysis

Retrieved live via authenticated `google-search-console` MCP server on **2026-12-27** (`data_state: final`, `byProperty` totals).

## Property-Level Totals (`sc-domain:zqremovalsadelaide.com.au`)

| Period | Dates | Clicks | Impressions | CTR | Avg Position |
|---|---|---:|---:|---:|---:|
| Last 7 days | 2026-12-18 to 2026-12-24 | 19 | 6,989 | 0.27% | 40.61 |
| Previous 7 days | 2026-12-11 to 2026-12-17 | 17 | 4,607 | 0.37% | 33.49 |
| Last 28 days | 2026-11-27 to 2026-12-24 | **83** | **19,241** | **0.43%** | **34.68** |
| Previous 28 days | 2026-10-30 to 2026-11-26 | 41 | 6,360 | 0.64% | 27.41 |
| Last complete month | 2026-11-01 to 2026-11-30 | 46 | 7,432 | 0.62% | 28.04 |
| Last 90 days | 2026-09-26 to 2026-12-24 | **153** | **32,361** | **0.47%** | **32.70** |
| Previous 90 days | 2026-06-28 to 2026-09-25 | 20 | 2,892 | 0.69% | 43.39 |

- **28-day growth:** Clicks **+102%** (41 → 83), impressions **+203%** (6,360 → 19,241).
- **90-day growth:** Clicks **+665%** (20 → 153), impressions **+1,019%** (2,892 → 32,361).
- **Country (last 28d):** Australia (`aus`) = 82 clicks, 18,737 impressions, 0.44% CTR, pos 34.98.
- **Device split (last 28d):**
  - **Mobile:** 57 clicks, 5,886 impr, **0.97% CTR**, pos **22.44**
  - **Desktop:** 25 clicks, 12,874 impr, **0.19% CTR**, pos **40.10**
  - **Tablet:** 1 click, 481 impr, 0.21% CTR, pos 39.37
- **Legacy domain (`sc-domain:zqremovals.au`, last 28d):** 4 clicks, 220 impr, 1.82% CTR, pos 18.14 across 5 legacy URLs (all verified single-hop 301/308 redirects to apex canonical destinations).
- **Search appearance (last 28d):** 0 rows returned.

## Priority Position 4–15 Opportunities (last 28d, >=20 impr)

| Query | Clicks | Impressions | Position | Target Page |
|---|---:|---:|---:|---|
| `cheap removalists adelaide` | 3 | 171 | 10.99 | `/cheap-removalists-adelaide/` |
| `adelaide hills removals` | 2 | 134 | 9.53 | `/removalists-adelaide-hills/` |
| `adelaide hills removalists` | 0 | 125 | 11.46 | `/removalists-adelaide-hills/` |
| `commercial removalists adelaide` | 2 | 57 | 11.26 | `/office-removals-adelaide/` |
| `business removals adelaide` | 0 | 40 | 10.57 | `/office-removals-adelaide/` |
| `affordable removalists adelaide` | 0 | 32 | 10.28 | `/cheap-removalists-adelaide/` |
| `removalists near me` | 2 | 26 | 6.00 | `/` |
| `cheap removalist adelaide` | 0 | 25 | 11.88 | `/cheap-removalists-adelaide/` |
| `adelaide removalists cheap` | 0 | 20 | 9.20 | `/cheap-removalists-adelaide/` |
| `budget removals adelaide` | 0 | 20 | 7.35 | `/cheap-removalists-adelaide/` |

## Live URL Inspection Results (2026-12-27)

### Four Previously Flagged Clearance URLs — ALL NOW INDEXED
| URL | Verdict | Coverage State | Last Crawl | Rich Results |
|---|---|---|---|---|
| `/clearance-guides/rental-end-of-lease-clearance-adelaide/` | **PASS** | Submitted and indexed | 2026-12-23T01:43:16Z | Breadcrumbs PASS |
| `/clearance-guides/what-happens-to-unwanted-furniture-adelaide/` | **PASS** | Submitted and indexed | 2026-12-23T01:34:04Z | Breadcrumbs PASS |
| `/clearance-guides/downsizing-checklist-adelaide-families/` | **PASS** | Submitted and indexed | 2026-12-23T01:31:19Z | Breadcrumbs PASS |
| `/aged-care-clearance-adelaide/` | **PASS** | Submitted and indexed | 2026-12-23T01:25:09Z | Breadcrumbs PASS |

*Reconciliation:* The aggregate GSC indexing report was last updated **21 Dec 2026** — two days before Google crawled and indexed all four pages on **23 Dec 2026**.

### Two Historical Redirect Error URLs — BOTH FIXED LIVE
| URL | GSC Last Crawl | Live HTTP Status | Live Destination |
|---|---|---|---|
| `/adelaide-moving-guides/storage-planning-adelaide/` | 2026-12-02 (stale) | `308 Permanent Redirect` → `200 OK` | `/adelaide-moving-guides/` |
| `/adelaide-moving-guides/how-much-do-removalists-cost-adelaide/` | 2026-11-09 (stale) | `301 Moved Permanently` → `200 OK` | `/adelaide-moving-guides/removalists-cost-adelaide/` |

## Key Cannibalisation Observations (query+page, last 28d)

- **`estate clearance adelaide`:** Split across `/deceased-estate-clearance-adelaide/` (34 impr, pos 26.0), `/house-clearance-adelaide/` (30 impr, pos 61.2, now 301 → hub), `/property-clearance-adelaide/` (29 impr, pos 52.5), `/pre-sale-property-clearance-adelaide/` (15 impr, pos 74.1). Clearance hub & service links clarify distinct purposes.
- **`apartment removalists`:** `/apartment-removalists-adelaide/` (27 impr, pos 63.0) vs `/house-removals-adelaide/` (17 impr, pos 49.6) + redirected `/apartment-removals-adelaide/` (2 impr).
- **`zq removals`:** `/` (12 clicks, 66 impr, pos 1.41) vs `/moving-company-adelaide/` (1 click, 27 impr, pos 1.93) — healthy brand dominance.
- **`commercial removalists salisbury`:** Split across Salisbury (25 impr, pos 80.6), Office (20 impr, pos 88.8), Northern (9 impr), Southern (6 impr). Added contextual link from `/office-removals-adelaide/` to `/removalists-northern-adelaide/`.

Full query/page mapping exported to [`keyword-page-mapping.csv`](file:///C:/Users/abuba/zqremovels-worktrees/next-seo-growth-phase/docs/seo/next-phase/keyword-page-mapping.csv) and [`priority-growth-pages.csv`](file:///C:/Users/abuba/zqremovels-worktrees/next-seo-growth-phase/docs/seo/next-phase/priority-growth-pages.csv).
