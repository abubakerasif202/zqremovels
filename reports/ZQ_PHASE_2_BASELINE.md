# ZQ Removals Adelaide — Phase 2 Baseline Report

Date: 24 December 2026 (AEDT)
Base Production Release: PR #216 (`7b389401f4ea26bbcaa10afe0ce210187d6c63e0`)
Branch: `feat/zq-commercial-ctr-conversion-optimisation`
Primary Evidence: `13_ZQ_Organic_Growth_Dashboard.xlsx`, `15_ZQ_Master_Completion_Report.md`, `10_ZQ_GA4_Conversion_Audit.md`, `12_ZQ_Bing_Webmaster_Report.md`

> All search metrics below come directly from Google Search Console web results through **22 December 2026** (pre-dating the PR #216 expansion deployment). No keyword volumes, CPCs, or difficulty scores are invented.

## 1. Verified Production Baseline

- **Canonical host:** `https://zqremovalsadelaide.com.au`
- **Production sitemap inventory:** **106** unique canonical indexable URLs (all matched with self-canonicals, zero meta `noindex` among sitemap entries)
- **Google indexing status:** **104 of 106** confirmed indexed (including 13 of 15 new clearance URLs); Google accepted priority indexing requests for the remaining two guides on 24 December 2026:
  - `https://zqremovalsadelaide.com.au/clearance-guides/how-house-clearance-works-adelaide/`
  - `https://zqremovalsadelaide.com.au/clearance-guides/organise-deceased-estate-clearance-adelaide/`
- **PageSpeed lab baseline (`Lab` tab):** **28** mobile and desktop tests across 14 pages — every test reported **Performance 100** and **Accessibility 100**. Real-user Core Web Vitals field data remains insufficient.
- **Analytics & Bing status:** GA4 opened on an onboarding welcome screen under the signed-in ZQ admin account (no selectable property; see `reports/ZQ_GA4_RECOVERY_REPORT.md`). Bing Webmaster Tools required sign-in.

## 2. Search Performance by Period (`Periods` tab)

| Period | From | Through | Clicks | Impressions | CTR | Avg Position |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 16 months available | 2026-08-30 | 2026-12-22 | 167 | 33,290 | 0.50% | 33.1 |
| 6 months available | 2026-08-30 | 2026-12-22 | 167 | 33,290 | 0.50% | 33.1 |
| Prior 3 months, partial | 2026-08-30 | 2026-09-22 | 17 | 2,558 | 0.66% | 45.5 |
| Latest 3 months | 2026-09-23 | 2026-12-22 | 150 | 30,732 | 0.49% | 32.1 |
| Prior 28 days | 2026-10-28 | 2026-11-24 | 43 | 6,348 | 0.68% | 26.6 |
| Latest 28 days | 2026-11-25 | 2026-12-22 | 79 | 17,845 | 0.44% | 34.0 |
| Prior 7 days | 2026-12-09 | 2026-12-15 | 23 | 4,331 | 0.53% | 32.6 |
| Latest 7 days | 2026-12-16 | 2026-12-22 | 16 | 6,582 | 0.24% | 38.5 |
| Owner 28 days | Undated | Undated | 45 | 8,150 | 0.55% | Unknown |
| Owner 3 months | Undated | Undated | 102 | 19,602 | 0.52% | Unknown |

### Key Period-over-Period Movement (28-day window)

- **Clicks:** 43 -> 79 (**+36 / +83.7%**)
- **Impressions:** 6,348 -> 17,845 (**+11,497 / +181.1%**)
- **CTR:** 0.68% -> 0.44% (**-0.23 percentage points**)
- **Average position:** 26.6 -> 34.0 (**+7.4 worse**, driven heavily by new deep-position query discovery)
- **Weekly trend (16–22 Dec vs 9–15 Dec):** 23 -> 16 clicks (-7) despite 4,331 -> 6,582 impressions (+2,251).

## 3. Device & Country Breakdown (`Audience` tab, 23 Sep – 22 Dec 2026)

| Segment | Clicks | Impressions | CTR | Avg Position |
| --- | ---: | ---: | ---: | ---: |
| Mobile | 93 | 10,293 | 0.90% | 22.7 |
| Desktop | 54 | 19,827 | 0.30% | 36.8 |
| Tablet | 3 | 612 | 0.50% | 38.9 |
| Australia | 148 | 29,831 | 0.50% | 32.4 |
| India | 1 | 101 | 1.00% | 26.1 |
| New Zealand | 1 | 7 | 14.30% | 9.6 |
| United States | 0 | 387 | 0.00% | 19.6 |
| Brazil | 0 | 64 | 0.00% | 28.0 |
| United Kingdom | 0 | 50 | 0.00% | 29.2 |
| Bangladesh | 0 | 21 | 0.00% | 17.2 |
| Canada | 0 | 16 | 0.00% | 16.8 |
| Pakistan | 0 | 15 | 0.00% | 27.9 |
| Russia | 0 | 14 | 0.00% | 27.6 |

## 4. Branded vs Non-Branded Query Sample (`Queries` tab, 1000 rows)

| Segment | Query rows | Clicks | Impressions |
| --- | ---: | ---: | ---: |
| Branded (`zq` / `zq removals`) | 5 | 32 | 275 |
| Non-branded | 995 | 49 | 24,916 |
| **Total sampled queries** | **1000** | **81** | **25,191** |

## 5. New Visibility vs Genuine Ranking Decline (`Query trends` tab, 1153 rows)

| Movement classification | Rows | Impression impact | Click note |
| --- | ---: | ---: | --- |
| New visibility (prior = 0, now > 0) | 657 | +5,013 | +15 clicks |
| Existing queries gaining impressions | 268 | +6,563 | Broad expansion |
| Queries losing impressions | 201 | -1,819 | 136 dropped to 0 |
| Flat (delta = 0) | 27 | 0 | Unchanged |

**Analytical takeaway:** The worsening site-wide average position (26.6 -> 34.0) is predominantly **visibility expansion dilution** (+657 newly appearing queries adding +5,013 impressions, mostly on pages 2–8 for piano, house, clearance and commercial terms), NOT a site-wide collapse. Genuine declines are concentrated in broad `office removalists` (-90 imp), `office removalist` (-60 imp), and inner-south/inner-north suburbs (`Hyde Park` page -230 imp, `Unley Park` -199 imp, `Medindie` -161 imp, `Malvern` -124 imp, `Kensington Gardens` -94 imp, `Brighton` -86 imp, `Toorak Gardens` -82 imp).

## 6. Priority Group Counts Across All 1,000 Queries

Full row-level detail is in `reports/ZQ_CTR_OPPORTUNITY_MATRIX.csv`.

| Priority Group | Query count |
| --- | ---: |
| A: Pos 1-5 Low CTR | 8 |
| B: Pos 6-10 Commercial | 42 |
| Branded | 5 |
| C: Pos 11-20 Attainable | 71 |
| D: Pos 21-30 Demand | 59 |
| E: High Imp 0 Clicks | 155 |
| F: Losing Visibility | 143 |
| G: Gaining Visibility | 776 |
| H: Multi-URL Split | 24 |

*(A single query may belong to multiple groups, e.g. Group A + Group F + Group H.)*

## 7. Phase 2 Target Baseline Evidence (Priorities 1–5)

| Priority | Primary query / page | Impressions | Clicks | CTR | Position | Key observation |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| P1 | `office removalists adelaide` -> `/office-removals-adelaide/` | 263 | 0 | 0.00% | 4.9 | Page 1 position with zero clicks; also `office relocation adelaide` (126 imp, pos 5.9, 0 clk) & `office movers adelaide` (142 imp, pos 11.0, 0 clk). |
| P2 | `removalists adelaide prices` -> `/removalists-adelaide-prices/` | 337 | 1 | 0.30% | 15.5 | Split between commercial page (219 imp, pos 12.3, 1 clk) and informational cost guide (128 imp, pos 17.7, 0 clk). |
| P3 | `same day removalists` -> `/same-day-removalists-adelaide/` | 398 | 2 | 0.50% | 20.2 | Strong demand (+225 imp 28d); page uses generic boilerplate commercial layout. |
| P4 | `adelaide hills removals` -> `/removalists-adelaide-hills/` | 217 | 2 | 0.92% | 12.6 | Page-level 693 imp / 3 clk / pos 14.9 (+252 imp 28d); already ranks cleanly — upgrade existing URL instead of creating a duplicate. |
| P5 | `house clearance adelaide` -> `/property-clearance-adelaide/` | 18 | 4 | 22.22% | 23.7 | Small sample, strong initial CTR; legacy `/house-clearance-adelaide/` 301-redirects here. |

## 8. Mapped Commercial Keywords & Competitor Evidence

- **Mapped commercial keywords:** 62 total (`Moving`: 20, `Suburbs`: 9, `Clearance`: 33). Full cross-tab reconciliation with all 87 `Query pages` splits and 93 `Pages` rows is in `reports/ZQ_KEYWORD_QUERY_PAGE_MAPPING.csv`.
- **Competitor gaps (`Gaps` tab, 16 observations; `Maps` tab, 32 local listings):**
  - *Office:* Grace prompts move origin directly near the heading; Allied addresses disruption/move sequence explicitly; BSAS separates reusable assets vs full clear-out.
  - *Pricing:* HSG Movers ties hourly pricing directly to home/office/bulky jobs; Muval surfaces crew/truck examples and booking lead times; Whybirds pairs local cost questions with Elizabeth/Salisbury access notes.
  - *Clearance:* House Clearances Adelaide answers executor/attorney & valuables questions; Take My Clutter differentiates single-piece vs full-room scope; Bag Brothers explicitly names white goods; Adelaide Junk Co lists household/estate item examples.
- **Note on data cleaning:** Workbook rows for `/removalists-southern-adelaide/` in `Pages` and `Page trends` contained pasted browser UI text (`Copy URL to clipboardOpen in new tabInspect URL`); all CSV/MD exports strip that suffix cleanly.
- **Note on Google reviews:** Master report notes reconciling 120 Google reviews with homepage's 119; review count is fed automatically from `site-src/data/google-reviews.json` via `scripts/update-google-reviews.mjs` and is not hardcoded manually.
