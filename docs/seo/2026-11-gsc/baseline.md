# ZQ Removals — GSC baseline (2026-11)

- **Properties:** `sc-domain:zqremovals.au` (legacy, migration source) and `sc-domain:zqremovalsadelaide.com.au` (canonical). Search type web, final data.
- **Source:** `6_months.zip` export generated 2026-11-28 21:20 UTC, range 2026-05-26 to 2026-11-25.
- **Repo SHA at baseline:** `b708b37` (`main`).
- **Coverage:** legacy has 184 daily rows. The new domain has 88 daily rows, starting 2026-08-30, so there is no full-period comparison for it.

## Totals

| Property | Window | Days | Clicks | Impressions |
|---|---|---:|---:|---:|
| zqremovals.au | full period | 184 | 203 | 36,611 |
| zqremovals.au | 10-01 → 10-28 / 10-29 → 11-25 | 28 / 28 | 3 / 1 | — |
| zqremovalsadelaide.com.au | full period | 88 | 88 | 15,713 |
| zqremovalsadelaide.com.au | 10-01 → 10-28 | 28 | 25 | 6,023 |
| zqremovalsadelaide.com.au | 10-29 → 11-25 | 28 | 41 | 6,337 |

## Migration trend (daily totals by month, both properties)

| Month | Legacy clicks / impr | New clicks / impr | Combined clicks / impr |
|---|---|---|---|
| Jul | 57 / 10,473 | — | 57 / 10,473 |
| Aug | 75 / 10,744 | 6 / 93 | 81 / 10,837 |
| Sep | 20 / 4,802 | 16 / 3,260 | 36 / 8,062 |
| Oct | 3 / 1,217 | 31 / 6,970 | 34 / 8,187 |
| Nov 1–25 | 1 / 191 | 35 / 5,390 | 36 / 5,581 |

The legacy domain has nearly emptied. Combined clicks are about 55% below August. GSC cannot separate migration loss from seasonality or SERP changes, so treat this as the number to watch, not a diagnosis.

## New-domain opportunities (Oct–Nov 25, query-page level)

- Office: "office removalists adelaide" is at position 4.8 (144 impr), "office relocation adelaide" 6.8, "office removals adelaide" 7.9, all with 0 clicks. Generic "office removalists" is at position 38 (433 impr) and is mostly non-local intent. The page already has about 2,460 words covering planning, IT, cost, checklist and FAQ with the published rates, so no content rewrite is justified on this evidence.
- Pricing: "removalists adelaide prices" splits between `/removalists-adelaide-prices/` (position 15.0) and `/adelaide-moving-guides/removalists-cost-adelaide/` (13.1). The pages already carry distinct intents (rates vs cost factors). Monitor before merging or retargeting.
- Suburbs: each Unley Park and Hyde Park page ranks about 8–10 for its own suburb. `/removalists-unley/` ranks about 26 for "unley park" queries and `/removalists-unley-park/` about 24 for "hyde park removalist".
- Piano: `/services/piano-movers-adelaide/` has 1,569 impressions at position 52. Expand it only if the service scope is confirmed.

## Limitations

- Anonymised queries are absent, and query and page totals are not additive to property totals.
- The archive has no query-level device or country split.
- No conversions or leads are measured in GSC.
- `keyword-map.csv` has every visible query for both properties. Queries containing phone numbers or emails were removed before committing.
