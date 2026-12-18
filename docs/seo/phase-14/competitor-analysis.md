# Phase 14D: Adelaide competitor analysis

Date: 2026-12-19. Market: Google Australia, location "Adelaide, South Australia", mobile, depth 10, via the CrakSEO SERP API (prepaid credits, $0.060 spent in total). Competitor pages were fetched once each and read for facts (title, headings, schema, prices, contact paths). Nothing was copied.

## Method limits (read first)

- **Keyword coverage: 5 of the 16 requested queries were run** (removalists adelaide, same day removalists adelaide, house clearance adelaide, property clearance adelaide, deceased estate clearance adelaide). The prepaid balance ($0.13 at the start) did not cover the rest. Not run: adelaide removalists, furniture/local/best removalists, removalists adelaide prices, cheap removalists, office/commercial/business, office relocation, house clearance prices, furniture disposal, end of lease, garage and office clearance.
- **Paid ads: not observed.** The API returns organic rows and a feature list; no ad block was returned for any query. This does not prove no ads ran.
- **Maps: one query only** (house clearance adelaide, top 10). The local pack for the other queries was reported as present but not read.
- Results are one location and one moment; Google personalises. No traffic, backlink or keyword-volume figures are given because none were measured.
- WebSearch in this environment is US-only, so it was not used for Adelaide results.

## Where ZQ appears

ZQ Removals Adelaide was **not in the top 9 or 10 organic results for any of the five queries**, and not in the top 10 Maps results for "house clearance adelaide". ZQ was not cited in any of the four AI Overviews returned.

## Result types per query

| Query | Direct competitors | Directories, marketplaces, social | Features |
|---|---|---|---|
| removalists adelaide | samedaymovers.com.au, 313movers.com.au, bestmoversadelaide.com.au, furnituremoversadelaide.com.au | citiesmovers.com (#1), adelaidebizhub.com, servicetasker.com.au (x2), wordofmouth.com.au | local pack, AI Overview, PAA |
| same day removalists adelaide | rustybrothers.com, samremovaladelaide.com, lastminutemovers.com.au, carefulhandsmovers.com.au, bestmoversadelaide.com.au | citiesmovers.com (#1), bookaremovalist.com.au (marketplace), facebook.com, yellowpages.com.au, servicetasker.com.au | local pack, AI Overview, PAA |
| house clearance adelaide | houseclearanceco.com.au (**6 of 9 results**), houseclearances.com.au | adelaidehookliftbins.com.au (guide, #1) | local pack, AI Overview, PAA |
| property clearance adelaide | houseclearances.com.au (#1), moveondownsizing.com.au, houseclearancesadelaide.com.au | localsearch.com.au, cataloxy, real-estate and social noise | local pack, PAA, images |
| deceased estate clearance adelaide | houseclearances.com.au (#1), estateclearancesadelaide.com, houseclearanceco.com.au (x3) | instagram.com, linkedin.com, saltdirectory.com.au | local pack, AI Overview, PAA |

Recurring competitors: **houseclearances.com.au** (3 clearance SERPs, Maps #2 with 58 reviews), **houseclearanceco.com.au** (suburb-by-suburb pages for Hahndorf, Mt Barker, Murray Bridge and others fill the SERP), **bestmoversadelaide.com.au / furnituremoversadelaide.com.au** (same phone number, so one operator with two domains), and aggregators **citiesmovers.com** and **servicetasker.com.au**.

Maps, "house clearance adelaide" (top 10): Assured Property Clearances 5.0 (5 reviews), House Clearances Adelaide 5.0 (58), Adelaide Estate Clearances 5.0 (1), Clear Space 4.8 (17), Adelaide House and Shed Clearances 5.0 (12), others 3 to 5 reviews. The review bar is low; only one competitor has more than 20.

## Page comparison (fetched 2026-12-19)

| Page | Words | Prices shown | Schema | 24/7 stated | Estate/executor | Form |
|---|---|---|---|---|---|---|
| ZQ /property-clearance-adelaide/ | 1,860 | none | Service, FAQPage, Breadcrumb | yes | yes | yes |
| ZQ /deceased-estate-clearance-adelaide/ | 1,257 | none | Service, FAQPage, Breadcrumb | yes | yes | link to quote page |
| ZQ /house-clearance-prices-adelaide/ | 1,180 | $140 disposal fee | WebPage, FAQPage, Breadcrumb | yes | yes | link |
| House Clearances Adelaide | 1,718 | none | none | yes | yes | yes |
| The House Clearance Co | 7,740 | none | none | no | yes | phone |
| Estate Clearances Adelaide | 150 | none | none | no | no | yes |
| Move On Downsizing | 912 | none | WebSite | no | yes | phone |
| ZQ /removalists-adelaide/ | 4,018 | 11 amounts ($71.50 to $97.90 per 30 min inc GST) | MovingCompany, Service, FAQPage, WebPage, Breadcrumb | yes | n/a | link |
| Same Day Movers | 3,115 | $120 to $350 | MovingCompany, ItemList, FAQPage | yes | n/a | yes |
| Best Movers Adelaide | 2,577 | from $55 per 30 min | MovingCompany, OfferCatalog, ItemList, VideoObject, FAQPage | yes | n/a | yes |
| 313 Movers | 1,715 | none | MovingCompany, Organization, FAQPage, **AggregateRating markup** | no | n/a | yes (2) |

## Gap matrix

| Dimension | ZQ today | Best competitor | Gap or edge |
|---|---|---|---|
| Search visibility | Not in top 10 for the 5 queries | houseclearances.com.au, houseclearanceco.com.au, aggregators | Gap (expected; clearance pages are new) |
| Price transparency, clearance | One verified fee ($140 incl GST, every job) | No clearance competitor publishes any price | **Edge**; keep placement unchanged |
| Price transparency, moving | Published hourly rates with GST and the 3 h + 1 h rule | Best Movers headline "from $55 per 30 min" | Parity; do not chase a lower headline without cost support |
| Quote by photo | Not offered. Photo upload is a gated capability (`privatePhotos`, no approved private store) | Not checked reliably on competitor pages | Unknown; do not claim. Owner decision if photo quoting is wanted |
| Estate sensitivity | Dedicated estate page, executor language | House Clearances Adelaide: optional executor support, auction and donation | Parity; ZQ states charity donation of usable items |
| Service architecture | 10 clearance pages plus quote, restricted-items and partnership pages | The House Clearance Co: dozens of suburb-by-suburb pages | ZQ broader by service; competitor broader by place. Do not mass-produce suburb pages (AGENTS.md doorway rule) |
| Internal linking | Clearance pages have 3 to 13 contextual referrers (14C) | n/a (not measured for competitors) | Gap inside ZQ; fix in 14E |
| Structured data | Clearance pages: Service, FAQ, Breadcrumb, but no full business node; one page has no business reference (14B) | Moving competitors use ItemList, OfferCatalog, VideoObject; clearance competitors use none | Fix the ZQ gap; no need to copy competitor types |
| Visual proof | 2 images per clearance page | 20 to 60 images (House Clearances Adelaide, Best Movers) | Gap. Needs owner-supplied real job photos; none may be invented |
| Reviews and Maps | Not in clearance Maps top 10; review data for the clearance category not held | 58 reviews for the leader, most under 20 | Opportunity: a clearance review request process (14F) |
| AI answers | Not cited | AI Overviews cite House Clearances Adelaide, Assured Property Clearances, Best Movers, Same Day Movers | Opportunity: clear, quotable service facts and FAQ answers on clearance pages |
| Risky markup | None (no ratings/reviews markup) | 313 Movers emits AggregateRating markup | ZQ's validator forbids this unless backed by visible verified data |

## Opportunities, and what Phase 14 does about them

1. **Clearance internal linking** (evidence: 3 to 5 contextual referrers on estate, commercial and pre-sale pages). Implemented in 14E in the clearance generator, with a before/after graph.
2. **Clearance schema** (evidence: 14B live error and missing full business entity). Implemented in 14E with tests.
3. **Reviews for the clearance category** (evidence: low review bar in Maps). Drafts only, no publishing (14F).
4. **Real job photos on clearance pages**: needs owner material. Recorded as an owner question; not fabricated.
5. **More keyword coverage**: run the 11 remaining queries when credits allow; prioritise removalists adelaide prices, cheap removalists adelaide, office removalists adelaide and end of lease clearance.
6. **No new suburb clearance pages** until an operational angle is documented per suburb; the competitor's volume tactic conflicts with ZQ's own content rules.
