# Phase 16F: Clearance Content Authority & High-Intent Question Coverage

Date: 2026-12-19. Scope: Generator-level improvements in `site-src/data/clearance-pages.mjs`, `site-src/resources/registry.mjs`, and `site-src/data/seo-v4.mjs`.

## 1. High-Intent Customer Question Matrix

| Question | Target Route | Where Covered | Verified Enhancement |
|---|---|---|---|
| How much does house clearance cost in Adelaide? | `/house-clearance-prices-adelaide/` | Cost drivers, two-clearances comparison, written-quote checklist | Preserved single `$140 disposal (dump) fee, GST included` figure alongside labour, access, travel and optional cleaning/storage |
| What is included in property clearance? | `/property-clearance-adelaide/` | Full vs partial, what can be included, clear/donate/clean/store | Existing comprehensive breakdown preserved |
| How does deceased estate clearance work? | `/deceased-estate-clearance-adelaide/` | 4-step workflow, Keep/Move/Donate/Dispose, interstate/remote coordination | Existing guidance preserved (plus `#clearance-planner` & downsizing links) |
| How do I clear a house before selling? | `/pre-sale-property-clearance-adelaide/` | Staging scope section + new `How do I clear a house before selling?` FAQ | Added concise step-by-step FAQ around photography, staging, and open inspections |
| Can unwanted furniture be collected? | `/furniture-disposal-adelaide/` | Quote scope + new `Can unwanted furniture be collected without dropping it off myself?` FAQ | Distinguished indoor carry-out collection from self-haul drop-off & kerbside set-out |
| How do I prepare for garage clearance? | `/garage-clearance-adelaide/` | Garage/shed access checklist + new `How do I prepare for a garage clearance?` FAQ | Clarified fixed shelving/benches/tools keep-marking and safe hazard handling |
| What happens to belongings left after moving? | `/property-clearance-adelaide/` | Removalist vs clearance section + new `What happens to belongings left after moving?` FAQ | Explained moving keep-items first, then assessing remaining items for donation/recycling/disposal |
| How do landlords arrange property clearance? | `/rental-property-clearance-adelaide/` | Inspection handover checklist + new `How do landlords arrange property clearance?` FAQ | Separated contents clearance from cleaning and linked verified SA renting & CBS resources (`sa.gov.au`, `cbs.sa.gov.au`) |
| What information is needed for a clearance quote? | `/property-clearance-adelaide/` & `/get-clearance-quote/` | New `What information is needed for a clearance quote?` FAQ + planner link + enquiry fields | Listed suburb, property type/size, scope, access, date, keep vs remove items, hazards; explicitly stated photos are not uploaded on initial form |
| What items require individual assessment? | `/house-clearance-prices-adelaide/` & `/clearance-restricted-items/` | New `What items require individual assessment?` FAQ + SA disposal resources | Listed mattresses, fridges/whitegoods, pianos, safes, tyres, heavy items, building materials with links to `/clearance-restricted-items/` |

## 2. Verified Official South Australian Sources Added

All links were checked live (HTTP 200) on 2026-12-19; no unsupported legal or environmental claims were added:

- `https://www.asbestos.sa.gov.au/` — Official SA multi-agency portal (SafeWork SA, EPA, SA Health) on asbestos identification and licensed removal (`/clearance-restricted-items/`).
- `https://www.whichbin.sa.gov.au/` — Green Industries SA council kerbside & household hazardous waste drop-off finder (`/clearance-restricted-items/`).
- `https://www.greenindustries.sa.gov.au/` — State recycling & resource recovery guidance (`/clearance-restricted-items/`).
- `https://www.sa.gov.au/topics/housing/renting-and-letting` & `https://www.cbs.sa.gov.au/` — South Australian residential tenancy & Consumer and Business Services guidance for landlords/property managers confirming authority over leftover tenant goods (`/rental-property-clearance-adelaide/`).

## 3. Discovery, Planner & Suburb Context Linking

- **Office disambiguation (`/commercial-clearance-adelaide/`):** Added FAQ separating unwanted office clear-out from office relocation and linking directly to `/office-removals-adelaide/`.
- **Planner discovery (`site-src/resources/registry.mjs`):** Added Property Clearance Preparation Planner (`/property-clearance-adelaide/#clearance-planner`) links to `/garage-clearance-adelaide/`, `/rental-property-clearance-adelaide/`, `/pre-sale-property-clearance-adelaide/`, `/commercial-clearance-adelaide/`, `/rubbish-removal-adelaide/`, and `/house-clearance-prices-adelaide/`, plus inline link from `/property-clearance-adelaide/#clearance-brief`.
- **Suburb clearance context (`site-src/data/seo-v4.mjs`):** Added gated (`<!-- zq:clearance-enabled -->`) clearance links on `gawler` (garage/shed clearance), `mawson-lakes` (rental handover clearance), `medindie` (deceased estate clearance), and `unley-park` (pre-sale clearance). Non-clearance builds remain 100% unchanged.

## 4. Verification

`node --test tests/phase16-clearance-authority.test.mjs tests/phase14-clearance-growth.test.mjs tests/phase15-suburb-clearance.test.mjs tests/clearance-content-growth.test.mjs tests/clearance-content-phase2.test.mjs tests/clearance-seo.test.mjs tests/clearance-launch.test.mjs tests/phase13-clearance-disposal-fee.test.mjs`: **41 tests, 40 passed, 1 skipped (`ZQ_CLEARANCE_INDEXING !== '1'`), 0 failed**.
