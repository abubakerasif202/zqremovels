# Phase 16E: Adelaide Competitor Gap Analysis & Implementation Plan

Date: 2026-12-19. Builds directly on `docs/seo/phase-14/competitor-analysis.md` (5 queries + 1 Maps pack + 13 competitor pages) and `docs/seo/phase-15/search-follow-up.md` (15 remaining Adelaide queries).

## 1. Observed Facts vs Assumptions

### Observed Facts (Verified in Phase 14, Phase 15, and Phase 16 Web Research & GSC)
- **Organic visibility vs GSC baseline**: ZQ Removals Adelaide did not appear in the top 10 organic results for the 5 Phase 14 SERPs, and GSC (19 Nov–16 Dec 2026) shows clearance pages averaging positions **30.9–66.1** while core moving pages sit at **4.9–21.4** (`office removalists adelaide` pos 4.9; `removalists adelaide prices` pos 10.6; `cheap removalists adelaide` pos 11.9).
- **Clearance pricing transparency (ZQ edge)**: None of the inspected Adelaide clearance competitors (`houseclearances.com.au`, `houseclearanceco.com.au`, `estateclearancesadelaide.com`, `moveondownsizing.com.au`) publish a concrete fee figure on their pages; ZQ publishes the verified **$140 disposal (dump) fee, GST included** on `/house-clearance-prices-adelaide/`.
- **Moving pricing presentation**: `bestmoversadelaide.com.au` advertises from $55 per 30 min; `adlremovalists.com.au` shows general market ranges ($120–$160/hr) and room-size cost brackets. ZQ already publishes exact GST-inclusive/ex-GST rates ($71.50 small truck; $82.50 2-men; $97.90 3-men per 30 min inc GST) and worked call-out examples on `/removalists-adelaide-prices/`.
- **Competitor clearance gaps identified in Phase 15 & Phase 16**:
  1. **Post-move / leftover belongings & quote-brief clarity**: Competitors (`adelaidejunkco.com.au`, `clearspace.net.au`, `houseclearances.com.au`) explicitly answer *"Do I need to be home?"*, *"What information/photos are needed for a quote?"*, and *"What happens to belongings/donations?"* in concise FAQ blocks. ZQ's hub (`/property-clearance-adelaide/`) lacked explicit FAQs for belongings left behind after a move and the exact assessment checklist needed for a quote (including honest disclosure that photo upload is not on the initial form).
  2. **Pre-sale clearance around staging & settlement**: ZQ's `/pre-sale-property-clearance-adelaide/` lacked a direct step-by-step FAQ answering *"How do I clear a house before selling?"*.
  3. **Furniture collection vs customer drop-off**: Phase 15 flagged `economicalmovers.com.au/dumping/` ranking for `furniture disposal Adelaide`; ZQ's `/furniture-disposal-adelaide/` can more clearly distinguish full carry-out collection from self-haul drop-off and council kerbside rules.
  4. **End-of-lease clearance vs cleaning & tenancy obligations**: Phase 15 flagged `adelaidejunkco.com.au/services/end-of-lease/` separating clearance from bond cleaning; ZQ's `/rental-property-clearance-adelaide/` should explicitly point landlords/property managers to official South Australian abandoned-goods obligations (`sa.gov.au` / `cbs.sa.gov.au`).
  5. **Garage fixed shelving & regulated SA disposal resources**: Phase 15 flagged `houseshedclearances.com.au` asking about fixed shelving and restricted items; ZQ's `/garage-clearance-adelaide/` and `/clearance-restricted-items/` lacked links to official South Australian government disposal & asbestos safety portals (`asbestos.sa.gov.au`, `whichbin.sa.gov.au`, `greenindustries.sa.gov.au`).
  6. **Office clearance vs office relocation disambiguation**: Phase 15 flagged office furniture sales domains appearing for `office clearance Adelaide`; ZQ's `/commercial-clearance-adelaide/` should crisply separate unwanted office clear-out from office relocation (`/office-removals-adelaide/`).
  7. **Clearance planner discovery & suburb clearance context**: Only `/deceased-estate-clearance-adelaide/` and `/furniture-disposal-adelaide/` surfaced ZQ's interactive Property Clearance Preparation Planner in `registry.mjs`, and priority suburbs (`gawler`, `mawson-lakes`, `medindie`, `unley-park`) lacked gated clearance context links.

### Assumptions / Non-Observed Areas (Explicitly Separated)
- Paid Google Ads impression share, CPCs, and competitor ad copy were not measured (Ads changes remain paused).
- Backlink domain authority scores and competitor conversion rates are not measured.
- No clearance competitor photos, pricing, or suburb-spam tactics (`houseclearanceco.com.au`'s dozens of thin location pages) will be copied.

## 2. Implemented Content & Discovery Scope (Step 4)

All improvements are implemented cleanly at the generator/registry level without copying competitor wording or violating `AGENTS.md` doorway/pricing constraints:
1. Expand `site-src/data/clearance-pages.mjs` FAQs & official SA government links across `/property-clearance-adelaide/`, `/house-clearance-prices-adelaide/`, `/pre-sale-property-clearance-adelaide/`, `/furniture-disposal-adelaide/`, `/garage-clearance-adelaide/`, `/rental-property-clearance-adelaide/`, `/commercial-clearance-adelaide/`, and `/clearance-restricted-items/`.
2. Expand `site-src/resources/registry.mjs` `related` planner links to surface the Property Clearance Preparation Planner across the remaining clearance service & pricing routes (and ensure clearance pages link cleanly to `/property-clearance-adelaide/#clearance-planner`).
3. Extend `suburbClearanceContext` in `site-src/data/seo-v4.mjs` (gated behind `<!-- zq:clearance-enabled -->`) for `gawler`, `mawson-lakes`, `medindie`, and `unley-park`.
