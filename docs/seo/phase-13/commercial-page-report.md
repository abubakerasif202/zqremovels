# Phase 13E commercial page report (2026-12-18)

Method: live fetch of each page plus Search Console query-to-page data (90 days to 2026-12-16). No page text was changed in this commit.

## Page-by-page evidence

| Page | Words | Title (live) | Findings |
|---|---:|---|---|
| `/removalists-adelaide-prices/` | about 3,500 | Removalists Adelaide Prices \| From $71.50/30min inc GST \| ZQ | Already covers hourly rates, truck and crew options, 3-hour minimum, 1-hour call-out, travel, GST (132 mentions), packing, hypothetical examples, stairs and piano notes, FAQ and quote links (9 tel, 11 quote). Valid MovingCompany, Service, Offer, FAQPage and BreadcrumbList schema. |
| `/same-day-removalists-adelaide/` | 2,753 | Same Day Removalists Adelaide \| Check Availability | Same-day wording, FAQ, 11 tel links. Footer states "Open 24 hours, 7 days a week"; before 2026-12-18 the page body had no weekend or after-hours statement (fixed, see git log). |
| `/office-removals-adelaide/` | 3,703 | Office Removalists Adelaide \| Lift & Dock Planning \| ZQ | After-hours (11) and weekend (5) covered, 8 tel links. No case study (none exist). |
| `/cheap-removalists-adelaide/` | 1,988 | Cheap Removalists Adelaide \| From $71.50/30 Min inc GST \| ZQ | Call-out (21) and GST (52) transparent; avoids "cheapest" claims. |
| `/removalists-adelaide-hills/` | 1,816 | Adelaide Hills Removalists \| Access-Planned Movers | Access planning and FAQ present. Ranking gain (15.47 to 9.64) not to be disturbed. |
| `/house-clearance-adelaide/` | n/a | n/a | Returns 301 (known consolidation into `/property-clearance-adelaide/`). |
| `/property-clearance-adelaide/` | 1,869 | House Clearance Adelaide \| ZQ Property Clearance | Live; 10 disposal and 3 exclusion mentions, restricted-items FAQ; cost lives on `/house-clearance-prices-adelaide/` (which says disposal and tip fees are part of an assessed fixed quote). |

## Prices page search data

Total 518 impressions, 4 clicks, 0.77% CTR, with `removalists adelaide prices` at 220 impressions, position 13.1, 1 click. Secondary demand: `adelaide removalists hourly rate` (27 impressions, position 22.9), `cost of removalist adelaide` (49, position 36), `removalist cost adelaide` (40, position 48.4), `cheap removalists adelaide` (49, position 39.2, wrong page for that query).

## Conclusions

1. Confirmed: the prices, cheap, office and hills pages already contain the content the brief lists. Adding more text to them would be padding and risks disturbing the Hills gain.
2. Confirmed: no page contains a case study, and none can be added without genuine source material.
3. Corrected 2026-12-18: the same-day body gap was real and is fixed (conditional 24/7 wording, tested). Corrected: the property clearance page does cover disposal and exclusions; the earlier "no wording" note was wrong. The only open item is a published disposal figure.
4. Not confirmed: whether a moving cost calculator exists on the prices page. The scan found no calculator wording; the brief says any calculator must share the quote form's pricing config. Needs a code check before any claim.
5. The prices page's low CTR (0.45%) at position 13 is mainly a ranking-position issue; the title was already rewritten on 2026-12-03 and needs about 2 weeks of data before another change.

## Missing business facts (recorded, no claim published)

- Dump/disposal fee: the owner supplied $140 on 2026-12-18 but asked for verification of applicability, GST treatment and exceptions first. No source in the repo confirms it, so it is not published as a universal charge. Clearance pages keep conditional wording (disposal charged per assessed job).
- Same-day, weekend, after-hours: 24/7 enquiries are confirmed; no cut-off time and no surcharge exist, and none are published.
