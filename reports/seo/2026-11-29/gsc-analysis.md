# ZQ Removals: GSC analysis, 2026-11-29

Source: GSC MCP, web search. Properties `sc-domain:zqremovalsadelaide.com.au` (new) and `sc-domain:zqremovals.au` (legacy). Full numbers are in `gsc-summary.json`; query mapping is in `keyword-to-page.csv`.

## Windows and caveats
- Latest 28: 11-01 to 11-28. Previous 28: 10-04 to 10-31. Latest 90: 08-31 to 11-28. Previous 90: 06-02 to 08-30. 6 months: 05-29 to 11-28 (all 2026).
- About 11-26 to 11-28 may be provisional.
- "Previous" figures are derived by subtraction. Derived positions are approximate. A query or page missing from the longer pull cannot be derived.
- New-domain history starts 08-30, so there is no previous-90 comparison for it.
- Anonymised queries are missing. Page-level impressions do not add up to property totals.
- All legacy data predates the 11-29 one-hop redirect fix recorded in `verification.md`. It says nothing about the effect of that fix.
- Titles changed during the latest window. The local `origin/main` ref (not fetched, may be stale) has #109 (11-17, Toorak Gardens and piano titles), #113 (11-21, prices title), #114 (11-25, link fix), #118 (11-25, $65 starting rate; the prices title on main now reads "From ..."), and #108, #121 and #123 with other content changes. The local branch commits 73d6b51 and 12f3c6a are not on any remote ref; equivalence for all six pages of 73d6b51 was not verified. Deploy dates were not checked. Most of the data therefore reflects titles older than the current ones on main: measure before retitling.
- Route and redirect recommendations come from the local branch (`seo/serp-ctr-titles`), which may differ from production.

## Headline totals (clicks / impressions / CTR / position)
| Property | Latest 28 | Previous 28 | Latest 90 | Previous 90 | 6 months |
|---|---|---|---|---|---|
| New | 40 / 6,424 / 0.62% / 28.2 | 31 / 6,629 / 0.47% / 31.4 | 90 / 16,735 / 0.54% / 32.2 | not comparable | 93 / 16,747 / 0.56% / 32.2 |
| Legacy | 1 / 213 / 0.47% / 10.2 | 3 / 1,059 / 0.28% / 14.0 | 25 / 6,736 / 0.37% / 18.1 | 171 / 28,568 / 0.60% / 23.5 | 199 / 36,138 / 0.55% / 22.5 |

## Migration recovery
- Combined 28 days: 41 clicks vs 34 (+21%); impressions 6,637 vs 7,688 (-14%).
- Combined 90 days: 115 vs 174 clicks (-34%); impressions 23,471 vs 28,580 (-18%).
- Short-term clicks are up; the 90-day level has not recovered. Counts are small. GSC cannot separate migration loss from seasonality or SERP changes.
- Legacy positions improve while its impressions collapse. This is consistent with a shift in query mix; GSC cannot confirm it.
- Legacy per-query CTR and top landing page (6 months) are in `priority_legacy_latest6m` in the JSON. For the prices query, legacy was led by the cost guide (339 impressions at 21.7; prices page 302 at 16.2). On the new domain the prices page leads (57 vs 30 impressions in 28 days), although the guide ranks slightly better (11.7 vs 13.9). Making the prices page the owner is a judgement based on intent.
- Priority positions, legacy 6 months vs new latest 28 (different, overlapping windows; directional only): piano 23.2 to 80.1; packing 11.7 to 48.1; removal cost 24.7 to 56.9. Better on new: office 13.6 to 3.9; removalists adelaide 16.9 to 11.0; prices 18.8 to 12.7.
- Legacy page examples (6 months): `/services/piano-movers-adelaide/` 2,344 impressions at 28.9; `/removalists-unley/` 1,146 at 13.3 (new page latest 28: 70 at 24.0); `/removalists-goodwood/` 5 clicks from 99 impressions at 6.0 (new page latest 28: 2 impressions at 21).
- In the latest 28 days, legacy `/contact-us/` URLs carrying `rwg_token` parameters still appear, one impression each in many cases. Inference: a Google Business Profile or Reserve with Google link may still point at the old domain. Check the profile. Token values are not reproduced here.

## Device and Australia (new, latest 28)
| Segment | Clicks | Impressions | CTR | Position | Previous clicks / position |
|---|---|---|---|---|---|
| Mobile | 23 | 2,356 | 0.98% | 21.2 | 17 / 24.5 |
| Desktop | 16 | 3,976 | 0.40% | 32.0 | 13 / 34.9 |
| Tablet | 1 | 92 | 1.09% | 39.8 | 1 / 41.2 |
| Australia | 40 | 6,151 | 0.65% | 28.4 | 29 / 31.6 |

All latest-28 clicks on the new domain came from Australia.

## Branded vs non-branded (new, latest 28)
- Branded (contains "zq"): 7 clicks, 42 impressions. Previous: 8 / 49.
- Visible non-branded: 8 clicks, 4,980 impressions (0.16% CTR). Previous: 6 / 5,669.
- 25 of 40 clicks have no visible query, so the true split is unknown.
- Legacy 6 months: branded 30 / 337; non-branded 38 / 27,908; 131 of 199 clicks not attributable.
- The cannibalisation tool shows "zq removals" across 17 URLs, all near positions 1.5 to 2.1. This looks like a multi-link brand result and is excluded.

## Declining pages (new, impressions latest vs previous; position)
- Piano: 580 vs 1,002; 56.7 vs 49.1.
- Malvern: 324 vs 543; 27.5 vs 20.8.
- Cost guide: 175 vs 224; 44.4 vs 29.8.
- Furniture: 133 vs 75; position 38.0 vs 26.4 (more impressions, worse position).
- Hyde Park: 194 vs 360, position flat at 15.8. Unley Park: 184 vs 275; 12.3 vs 10.6. Medindie: 127 vs 228. Kensington Gardens: 35 vs 189 (position improved to 16.5).
- `traffic_drops` returned five pages that each went from 1 click to 0. This is noise. Its "CTR collapse" label on improving pages should not be acted on.

## Emerging queries (impressions, previous to latest)
same day removalists 29 to 116; queens park removalists 20 to 64; same day movers 9 to 45; townhouse removalists 2 to 39; townhouse removals 1 to 25; interstate removalists gawler 0 to 15; removal quotation 1 to 14. The same-day page went from 0 to 4 clicks and 115 to 398 impressions. Some generic queries may not be Adelaide intent; query-level location was not available.

## Top actions
1. **Office cluster.** "office removalists adelaide": 85 impressions, position 3.9, 0 clicks; 90 days 236 / 5.1 / 0. "office relocation adelaide": 38 / 4.5 / 0. Inspect the live mobile and desktop SERP (local pack, ads, which listing is counted) before rewriting anything. The homepage also shows at 1.2 on 12 impressions; GSC cannot say what surface that is.
2. **Prices page.** 552 impressions, 3 clicks (0.54%), position 13.7 (previous 20.1). "removalists adelaide prices" 81 / 12.7 splits with the cost guide (57 and 30 impressions); "removals prices" 32 / 15.0. Consolidate ownership on the prices page and have the guide cover cost factors and link up. `baseline.md` advised monitoring before merging, so do not merge.
3. **Same-day.** "same day removalists" 116 / 17.8, 0 clicks; page 398 / 15.5, 4 clicks. Improve depth and internal links, only with verified availability claims.
4. **Suburb snippets.** Unley Park 184 impressions at 12.3, Hyde Park 194 at 15.8, Medindie 127 at 10.8, Toorak Gardens 64 at 7.9; all 0 clicks. Query level: local removalist malvern 32 / 6.8, local removalist hyde park 34 / 7.7. Check SERPs and deployed titles first.
5. **Unley/Unley Park overlap.** `/removalists-unley/` appears at about 24 to 27 on five Unley Park queries where `/removalists-unley-park/` sits at about 8 to 10 (cannibalisation view). Reduce Unley Park targeting on the Unley page. `verification.md` says PR #123 changed suburb anchors on 11-29, after this data, so measure first.
6. **Reverse the packing and piano losses.** Packing 48.1 now vs legacy 11.7; piano 80.1 vs legacy 23.2 and previous 63.9. Compare legacy and current content and internal links. Piano only if the service scope is confirmed. The cause is not established.
7. **Cheap/prices overlap.** "cheap removalists adelaide": cheap page 20 impressions at 23.8, prices page 12 at 13.6. Position improved from 43.1 to 23.3.
8. **Check the Business Profile booking and website links** for the legacy domain (see migration section).

Also: furniture (last crawl 10-23) and Adelaide to Melbourne (10-26) have the oldest crawls. Internal links may help discovery. No URLs were submitted. `/about/` and `/contact-us/` low CTR is probably brand-driven (unverified), so they are not priorities.

## Queries at positions 4 to 20 (latest 28)
See `positions_4_20_latest28` in the JSON. It is drawn from the top 150 queries by impressions, not all 548.

## Cannibalisation
Rule: non-brand, latest 28, two or more URLs with 10+ impressions each. This confirms overlap, not harm.
- prices query: prices page and cost guide.
- cheap: cheap page and prices page.
- cost variant with a literal leading quote: guide 16 (52.1) and prices 15 (56.5). The exact unquoted query splits 8 / 8 (under the threshold); over 90 days it is 22 prices and 11 guide.
- office removalists adelaide: office page and homepage (possibly a separate SERP surface).
- Unley Park (three listed variants meet the rule), Hyde Park removalist, Queens Park removalists.
- Salisbury (two variants) and townhouse removalists: several weak URLs.

Legacy 6 months showed the prices query spread over many legacy URLs. That is historical.

## URL inspection
14 priority URLs on the new domain: all "Submitted and indexed", Google-selected canonical equals the declared one, fetch successful. The full list with crawl dates is in the JSON. One legacy URL attempt failed (tool limited to the default property).

## Sitemap
`/sitemap.xml`: submitted 11-20, downloaded 11-28, 0 errors, 0 warnings, 158 web and 227 image entries reported. The API "indexed: 0" field is not index coverage. Prior notes cite 79 sitemap URLs; the difference was not investigated.

## Unavailable
- Legacy URL inspection and legacy sitemaps: MCP has no property override for them.
- New-domain previous 90: no history.
- Native date ranges: the MCP accepts only a lookback in days, so previous windows are derived. The exporter fallback was not used.
- Previous-period position where not derived (null in JSON). Query-level device or country splits for priority queries were not pulled.
- Live SERP layout, leads and conversions, and causes of changes.
