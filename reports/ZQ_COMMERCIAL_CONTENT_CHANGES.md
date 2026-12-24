# ZQ Removals Adelaide — Phase 2 Commercial Content Changes

**Branch:** `feat/zq-commercial-ctr-conversion-optimisation`
**Base commit:** `7b389401f4ea26bbcaa10afe0ce210187d6c63e0` (PR #216)
**Date:** 2026-12-24
**URL inventory preserved:** All 106 canonical URLs retained on `https://zqremovalsadelaide.com.au`. Zero new competing URLs created.

## Summary by Priority Track

### Priority 1 — Office Removalists Adelaide (`/office-removals-adelaide/`)
- **Evidence:** `office removalists adelaide` (263 impressions, avg position 4.9, 0 clicks); `office relocation adelaide` (126 impressions, avg position 5.9, 0 clicks).
- **Files modified:**
  - `site-src/pages.json`
  - `site-src/content/office-removals-adelaide/index.html`
- **Changes implemented:**
  - Upgraded title from `Office Removalists Adelaide | Weekend & After-Hours | ZQ` (56 chars) to `Office Removalists Adelaide | Business Relocations | ZQ` (55 chars) and updated meta description + synced JSON-LD `WebPage` description (154 chars) to cover desks, dismantling, lift/dock access, conditional after-hours/weekend availability, and written quote CTA.
  - Added scannable above-the-fold `Office relocation highlights` list covering business-hours planning, building management (loading docks, service-lift windows, inductions, floor protection), office furniture dismantling/placement, and CBD + northern corridor coverage (Salisbury, Elizabeth, Mawson Lakes).
  - Updated primary hero CTA copy to `Request a written office moving quote` alongside click-to-call `0433 819 989`.
  - Expanded small-office (1–5 desks) and 3-way asset separation guidance (moving vs staying vs separately agreed clearance — with clearance cross-links wrapped inside `<!-- zq:clearance-enabled -->` markers so default non-clearance builds remain completely isolated).
  - Added northern commercial corridor context and links (`/removalists-salisbury/`, `/removalists-mawson-lakes/`, `/removalists-elizabeth/`, `/removalists-adelaide-cbd/`).
- **Guardrails honoured:** Kept household hourly rates out of the office page and `Service` JSON-LD offer; zero zero-downtime guarantees, unsupported IT server claims, or unverified insurance promises.

### Priority 2 — Moving Prices Adelaide (`/removalists-adelaide-prices/` & `/adelaide-moving-guides/removalists-cost-adelaide/`)
- **Evidence:** `removalists adelaide prices` (337 impressions, avg position 15.5, 1 click — split 219 on prices page vs 128 on cost guide).
- **Files modified:**
  - `scripts/build-site.mjs` (`verifiedPricingMetadata`)
  - `site-src/data/seo-v4.mjs`
  - `site-src/pages.json`
  - `site-src/content/adelaide-moving-guides/removalists-cost-adelaide/index.html`
- **Changes implemented:**
  - Upgraded `/removalists-adelaide-prices/` meta description to expose all three verified GST-inclusive rates directly in SERP (`$71.50`, `$82.50`, `$97.90` per 30 min inc GST; 3-hour minimum + 1-hour call-out fee) while preserving the 52-char starting-rate title.
  - Added mobile-first comparison cards (`data-pricing-cards="true"`, derived directly from `ratePackages` in `site-src/data/business.mjs`) showing half-hour GST-inc rate, hourly equivalent, call-out fee, and exact minimum totals (`$572`, `$660`, `$783.20` inc GST) without forcing narrow-phone horizontal table scrolling.
  - Added Small Truck minimum worked example note (`$572 inc GST ($520 ex GST)`) and a `large3` 3.5-hour worked row (`$881.10 inc GST`, GST `$80.10` — chosen to avoid colliding with the `$89` ex-GST half-hour rate token).
  - Added inline CTA clusters and regional corridor links (Northern Adelaide, Salisbury, Elizabeth, Munno Para, Gawler, Adelaide Hills).
  - Added a top callout box and updated meta description on `/adelaide-moving-guides/removalists-cost-adelaide/` directing rate-checkers clearly to `/removalists-adelaide-prices/`, sharpening intent separation between commercial rate sheet and informational cost guide.
  - Updated `verifiedPricingMetadata` descriptions on `/house-removals-adelaide/`, `/furniture-removalists-adelaide/`, and `/cheap-removalists-adelaide/` to expose verified GST-inclusive starting rates and exact minimum/call-out policy.
- **Guardrails honoured:** Zero rate changes; moving rates remain fully separated from clearance pricing.

### Priority 3 — Same-Day Removalists (`/same-day-removalists-adelaide/`)
- **Evidence:** `same day removalists` (398 impressions, avg position 20.2, 2 clicks).
- **Files modified:**
  - `scripts/build-site.mjs` (`verifiedPricingMetadata`)
  - `site-src/data/seo-v4.mjs` (`priorityCommercialProfiles`, `renderPriorityCommercial`, `buildFAQSchema`)
- **Changes implemented:**
  - Upgraded title to `Same Day Removalists Adelaide | Last-Minute & Urgent | ZQ` (57 chars) and description to include `0433 819 989 (24/7 enquiries)` and conditional truck/crew availability (155 chars).
  - Promoted `/same-day-removalists-adelaide/` into the structured `priorityCommercialProfiles` layout with phone-first primary CTA (`Call to check availability`), secondary CTA (`Send urgent move details`), 4-card 60-second preparation checklist (`What to have ready before you call`), 3-card urgent situations section (cancelled mover, same-day furniture movers, end-of-lease/key-return), honest scheduling section (`Compare quotes on the same scope`), preparation steps, and FAQ schema wired into `buildFAQSchema`.
  - Retained exact regression-verified cancelled-mover FAQ: `My mover cancelled. Can you help today?` -> `We confirm only after checking the inventory, access, truck and crew availability...`.
  - Removed accidental duplicate `same-day-removalists-adelaide` object block discovered inside `metadataOverrides` during diff review (`site-src/data/seo-v4.mjs`).
- **Guardrails honoured:** Zero `guarantee` / `guaranteed` / `always available` wording; zero artificial urgency; 24/7 enquiries accurately distinguished from live crew availability.

### Priority 4 — Adelaide Hills Removals (`/removalists-adelaide-hills/`)
- **Evidence:** `adelaide hills removals` (217 impressions, avg position 12.6, 2 clicks; 693 total impressions on `/removalists-adelaide-hills/`).
- **Architectural decision (no duplicate URL):** `/removalists-adelaide-hills/` already ranks and receives 4 legacy 301 redirects in `vercel.json`. Creating `/adelaide-hills-removalists/` would cannibalise existing authority. Upgraded `/removalists-adelaide-hills/` instead; kept `/property-clearance-adelaide-hills/` clearance-only and `/removalists-mount-barker/` focused on Mount Barker.
- **Files modified:**
  - `site-src/pages.json`
  - `site-src/content/removalists-adelaide-hills/index.html`
- **Changes implemented:**
  - Upgraded title to `Adelaide Hills Removalists | Local Hills Removals | ZQ` (54 chars) and description (153 chars) covering Stirling, Mount Barker, Hahndorf, Crafers, and Aldgate with steep-driveway planning.
  - Switched hero `<img>` from `loading="lazy"` to `loading="eager" fetchpriority="high"` for LCP resilience.
  - Replaced 3 links pointing to redirected legacy routes (`/removalists-bridgewater/`, `/removalists-blackwood/`, `/removalists-belair/`) with live canonical routes (`/removalists-mount-barker/`, `/removalists-mitcham/`, `/removalists-burnside/`, `/removalists-southern-adelaide/`, `/furniture-removalists-adelaide/`).
  - Added `Residential Adelaide Hills removals by corridor` section (Upper Hills, Eastern Hills & Mount Barker corridor, Foothills edge), quote brief checklist, policy note, and gated `<!-- zq:clearance-enabled -->` cross-link to `/property-clearance-adelaide-hills/`.
- **Guardrails honoured:** Zero fabricated local jobs or testimonials; zero competition with existing suburb pages or Hills clearance page.

### Priority 5 — House Clearance Conversion Paths
- **Evidence:** `house clearance adelaide` (18 impressions, avg position 23.7, 4 clicks — 22.2% CTR).
- **Files modified:**
  - `site-src/data/clearance-pages.mjs`
  - `site-src/data/clearance-guides.mjs`
  - `site-src/content/clearance/quote.html`
- **Changes implemented:**
  - Added dual CTAs (written assessment button + click-to-call `0433 819 989`) across the clearance hub, specialist pages, pricing page, guides hub, and all 8 clearance guides.
  - Added photo preparation guidance and cleaning-boundary clarification on `/property-clearance-adelaide/`.
  - Added `Authorised contact & retained valuables checklist` on `/deceased-estate-clearance-adelaide/` and tightened its meta description (138 chars).
  - Added 3-column `Staying on site` / `Moving to new premises` / `Clearing` comparison table on `/commercial-clearance-adelaide/`.
  - Added `Single sofa or bulky piece` vs room-load comparison on `/furniture-disposal-adelaide/` and shortened title to `Unwanted Furniture Disposal Adelaide | ZQ Clearance` (51 chars).
  - Added contextual links to `/white-goods-removal-adelaide/` and `/clearance-guides/what-can-and-cannot-be-cleared-adelaide/` on `/rubbish-removal-adelaide/`.
  - Added `Single room vs full house clearance` block on `/house-clearance-prices-adelaide/` and tightened description (147 chars) while adding `house clearance prices`.
  - Added quick-prep strip inside `/get-clearance-quote/` (linking to `/` for moving enquiries, preserving strict isolation from `/contact-us/#quote-form`).
- **Guardrails honoured:** Zero new clearance pages; `$140 disposal (dump) fee, GST included` strictly isolated to `/house-clearance-prices-adelaide/`; never presented as the full clearance price.

### Northern Corridor Refinements (No New Pages)
- Updated `removalists-northern-adelaide` hub copy and description to reference **Smithfield** and **Blakeview** alongside **Munno Para**, **Salisbury**, **Elizabeth**, **Mawson Lakes**, and **Gawler**.
- Shortened `removalists-salisbury` (63 -> 53 chars) and `removalists-elizabeth` (61 -> 53 chars) titles, removed retired `storage` references from their descriptions, and sharpened `removalists-gawler` description around Main North Road and driveway access.
- Preserved `top-page-targeting.test.mjs`'s commercial allowlist guardrail by removing `/office-removals-adelaide/` from `removalists-elizabeth` (keeping office linked from 9 commercial suburb pages: CBD, Glenelg, Marion, Mawson Lakes, Modbury, Norwood, Port Adelaide, Salisbury, Stepney) while strengthening Elizabeth's contextual link to `/removalists-adelaide-prices/`.

### Sitemap Content History
- Ran `node scripts/update-sitemap-content-history.mjs --date=2026-12-24` (recording 17 changed default-render pages in `site-src/data/sitemap-content-history.json`) and rebuilt so sitemaps emit reviewed UTC `lastmod` dates.
- Per `docs/SITEMAP_CONTENT_HISTORY.md`, `--production` is a post-deploy step against the live site and is listed under owner actions in `reports/ZQ_PHASE_2_COMPLETION_REPORT.md`.
