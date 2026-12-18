# Phase 16I: Search Console Intelligence & Baseline

Date: 2026-12-19.
Property: `sc-domain:zqremovalsadelaide.com.au` (read-only OAuth fetch via Google Search Console API).
Latest complete day in GSC (accounting for ~2–3 day processing lag): **2026-12-16**.
*Note:* PR #197 (Phase 13) merged on 2026-12-18 (`a9e42b6`), so all metrics below predating 2026-12-18 represent the **pre-Phase-13/14/15/16 baseline**. No ranking gains may be claimed from campaigns or deployments starting 2026-12-18/19.

## 1. Window Summary

| Window | Dates | Clicks | Impressions | CTR | Avg Position |
|---|---|---:|---:|---:|---:|
| Last 7 complete days | 2026-12-10 to 2026-12-16 | 22 | 4,394 | 0.50% | 32.39 |
| Last 28 complete days | 2026-11-19 to 2026-12-16 | 68 | 13,135 | 0.52% | 31.33 |
| Previous 28 complete days | 2026-10-22 to 2026-11-18 | 43 | 6,878 | 0.63% | 26.45 |
| Last 90 complete days | 2026-09-18 to 2026-12-16 | 136 | 25,388 | 0.54% | 30.17 |

Impressions nearly doubled (+91%) between the previous 28-day window (6,878) and the latest 28-day window (13,135), while clicks rose +58% (43 -> 68). Average position shifted from 26.45 to 31.33 as new service, suburb, and clearance pages began earning initial long-tail impressions at deeper positions (30–60+).

## 2. Country, Device & Sitemap Health (Last 28 Days)

- **Country (`aus`):** 68 clicks (100% of clicks), 12,686 impressions (96.6%), avg position 31.5. Remaining 449 impressions are negligible international noise (0 clicks).
- **Device breakdown (28d):**
  - `MOBILE`: 47 clicks, 4,236 impressions, 1.11% CTR, avg position **20.0**.
  - `DESKTOP`: 20 clicks, 8,638 impressions, 0.23% CTR, avg position **36.8** (desktop captures far more page-3–5 impressions).
  - `TABLET`: 1 click, 261 impressions, 0.38% CTR, avg position **35.4**.
- **Sitemap (`https://zqremovalsadelaide.com.au/sitemap.xml`):** `isSitemapsIndex: true`, last downloaded `2026-12-17T09:20:35Z`, **0 warnings, 0 errors**, 154 web URLs submitted and 71 image entries submitted.

## 3. Branded vs Non-Branded & Removals vs Clearance (Top 1,000 Query Rows, 28d)

*(GSC API `query` dimension returns top 1,000 non-anonymized rows; anonymized rare queries are included in property totals above but omitted from row-level breakdown.)*

| Segment (28d, top 1,000 rows) | Query rows | Clicks | Impressions |
|---|---:|---:|---:|
| Branded (`zq` / `zqremovals`) | 3 | 15 | 119 |
| Non-branded | 997 | 28 | 10,223 |
| Clearance-intent (subset of non-branded) | 81 | 7 | 545 |
| Removals-intent (non-branded non-clearance) | 916 | 21 | 9,678 |

**Clearance page performance (28d, `page` dimension):**

| Clearance URL | Clicks | Impressions | Avg Position | Notes |
|---|---:|---:|---:|---|
| `/house-clearance-adelaide/` | 3 | 126 | 42.8 | Legacy URL — 301 redirect to `/property-clearance-adelaide/` deployed in Phase 13 (18 Dec) |
| `/property-clearance-adelaide/` | 3 | 136 | 58.0 | Hub (plus 6 impressions on `#partial-clearance` at pos 1.3) |
| `/furniture-disposal-adelaide/` | 1 | 89 | 52.8 | Earning impressions & first click |
| `/deceased-estate-clearance-adelaide/` | 0 | 113 | 43.1 | Strong early impressions; Phase 14 boosted internal links |
| `/rubbish-removal-adelaide/` | 0 | 78 | 62.7 | Early discovery |
| `/house-clearance-prices-adelaide/` | 0 | 64 | 66.1 | Schema fix in Phase 14; high-intent pricing queries |
| `/downsizing-services-adelaide/` | 0 | 38 | 45.4 | Early discovery |
| `/commercial-clearance-adelaide/` | 0 | 32 | 57.7 | Phase 14 boosted internal links |
| `/pre-sale-property-clearance-adelaide/` | 0 | 16 | 35.4 | Phase 14 boosted internal links |
| `/rental-property-clearance-adelaide/` | 0 | 11 | 30.9 | Phase 15 added Munno Para contextual link |
| `/garage-clearance-adelaide/` | 0 | 6 | 36.5 | Phase 15 added Elizabeth contextual link |

## 4. Priority Keyword Groups (28d vs 90d, Organic Search Only — Not Maps Pack)

| Group | Priority Query | 28d Clicks / Imp / Pos | 90d Clicks / Imp / Pos | Primary Landing Page (28d/90d) |
|---|---|---:|---:|---|
| General | `removalists adelaide` | 2 / 43 / 20.1 | 4 / 96 / 13.6 | `/` |
| General | `adelaide removalists` | 0 / 5 / 53.4 | 0 / 11 / 29.0 | `/` & `/cheap-removalists-adelaide/` |
| General | `removalists near me` | 0 / 20 / 6.3 | 4 / 59 / 6.3 | `/` |
| General | `furniture removalists adelaide` | 0 / 14 / 39.3 | 0 / 17 / 32.9 | `/` (pos 18.5), `/furniture-removalists-adelaide/` (pos 77.2) |
| General | `local removalists adelaide` | 0 / 8 / 23.5 | 0 / 12 / 29.9 | `/removalists-adelaide/` |
| General | `removalists adelaide prices` | 1 / 134 / 17.2 | 1 / 328 / ~13.1 | `/removalists-adelaide-prices/` (pos 10.6 on 87 imp in 28d) |
| General | `cheap removalists adelaide` | 2 / 122 / 13.5 | 2 / 118+ / 14.1 | `/cheap-removalists-adelaide/` (pos 11.9) |
| General | `same day removalists adelaide` | 0 exact (4 imp `$99...` pos 8.3; `same day removalists` 1/254/18.0) | — | `/same-day-removalists-adelaide/` |
| Commercial | `office removalists adelaide` | 0 / 102 / 4.9 | — | `/office-removals-adelaide/` (pos 4.9 on 102 imp) |
| Commercial | `office relocations adelaide` | 0 / 14 / 11.4 | — | `/office-removals-adelaide/` |
| Commercial | `commercial removalists adelaide` | 2 / 46 / 21.4 | — | `/office-removals-adelaide/` (pos 21.2) |
| Clearance | `house clearance adelaide` | 3 / 13 / 29.8 | — | `/property-clearance-adelaide/` & redirecting `/house-clearance-adelaide/` |
| Clearance | `property clearance adelaide` | 0 exact (`property clearance` 1/16/43.0) | — | `/property-clearance-adelaide/` |
| Clearance | `deceased estate clearance adelaide` | 0 / 1 / 17.0 | — | `/deceased-estate-clearance-adelaide/` |
| Clearance | `furniture disposal adelaide` | 0 / 19 / 48.6 | — | `/furniture-disposal-adelaide/` (pos 33.2 on 13 imp) |
| Clearance | `garage clearance adelaide` | 0 exact | 0 exact | `/garage-clearance-adelaide/` (6 page imp, pos 36.5) |
| Clearance | `house clearance prices adelaide` | 0 exact | 0 exact | `/house-clearance-prices-adelaide/` (64 page imp, pos 66.1) |
| Clearance | `office clearance adelaide` | 0 / 2 / 16.0 | — | `/commercial-clearance-adelaide/` |
| Clearance | `end of lease clearance adelaide` | 0 exact | 0 exact | `/rental-property-clearance-adelaide/` (11 page imp, pos 30.9) |
| Locations | `adelaide hills` | 2 clicks, ~231+ imp (`adelaide hills removals` pos 9.8) | — | `/removalists-adelaide-hills/` |
| Locations | `gawler` | 2 clicks (`removalists gawler` 1/49/12.9) | — | `/removalists-gawler/` |
| Locations | `salisbury` | 0 clicks, 12 matching queries (`interstate removalists salisbury` 35 imp pos 17.5) | — | `/removalists-salisbury/` |
| Locations | `malvern` | 0 clicks, 13 matching queries (`malvern removals` 34 imp pos 33.8) | — | `/removalists-malvern/` |
| Locations | `andrews farm`, `elizabeth`, `munno para`, `medindie`, `unley park`, `hyde park`, `mawson lakes` | 0 clicks, 1–3 matching query rows | — | Corresponding `/removalists-<suburb>/` pages |
| Locations | `northern adelaide`, `blakeview` | 0 exact query rows in top 1,000 | — | `/removalists-northern-adelaide/` (`/removalists-blakeview/` is 301-consolidated) |

*Note on organic vs Maps:* Search Console measures Google web search impressions/clicks, not Google Maps pack rankings.

## 5. Key Actionable Observations

1. **`/office-removals-adelaide/`** is ranking at position **4.9** for `office removalists adelaide` (102 impressions, 0 clicks in 28d) — improving commercial clarity and separating office relocation from `/commercial-clearance-adelaide/` directly supports CTR and intent separation.
2. **`/removalists-adelaide-prices/`** (pos 10.6 on exact query `removalists adelaide prices`) and **`/cheap-removalists-adelaide/`** (pos 11.9) sit on the page-1/page-2 boundary — off-site local authority & citations are the highest-leverage lever to push these into top 5.
3. **`/house-clearance-adelaide/` -> `/property-clearance-adelaide/`** consolidation went live on 18 Dec; monitor transfer of those 126 impressions / 3 clicks across the December–January checkpoints.
4. **Clearance cluster discovery**: All 10 indexable clearance routes are indexed and accumulating early impressions (positions 30–66), justifying Phase 16F FAQ/content depth and Phase 16E/16C authority & link support.

## 6. Scheduled Monitoring Checkpoints (Retained)

- **25 December 2026** (7-day post-Phase 13): Confirm `/house-clearance-adelaide/` -> `/property-clearance-adelaide/` canonical consolidation, sitemap health, and zero 404 regressions.
- **1 January 2027** (14-day): Review early query/page movements across `removalists adelaide prices`, `same day removalists`, and clearance hub/services (annotate Christmas/New Year seasonality).
- **15 January 2027** (28-day): Full 28-day post-release comparison against 10 Nov–7 Dec and 19 Nov–16 Dec baselines.
- **19 January 2027** (GBP campaign completion checkpoint): Compare organic + GBP campaign visibility after final scheduled GBP post.
- **26 January 2027** (Post-campaign 7-day lag checkpoint): Assess full search + Maps impact after GBP calendar finishes.
