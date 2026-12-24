# ZQ Removals Adelaide — Phase 2 Completion Report

**Branch:** `feat/zq-commercial-ctr-conversion-optimisation`
**Base production commit:** `7b389401f4ea26bbcaa10afe0ce210187d6c63e0` (PR #216)
**Date:** 2026-12-24
**Production merge/deploy:** **NOT performed** (awaiting separate owner approval)

## Release Links
- **Draft PR URL:** `https://github.com/abubakerasif202/zqremovels/pull/218` (OPEN, Draft, **NOT merged**)
- **Updated Vercel Clearance Preview URL (`ZQ_CLEARANCE_MODE=preview`, project `zq`):** `https://zq-husz0azqo-abubakerasif202s-projects.vercel.app` (`READY`, `noindex,nofollow`, Deployment Protection active)
- **Preview Inspector URL:** `https://vercel.com/abubakerasif202s-projects/zq/4j8KBJbroh7XkgWD9wGuSA6AWZZZ`
- **Final Release Gate Report:** `reports/ZQ_PHASE_2_FINAL_RELEASE_GATE.md`
- **Code Commit SHA:** `d190284` (full chain: `2f1959b`, `8be30fa`, `6bd2899`, `9694a38`, `952c285`, `4598cef`, `4a95ea9`, `37a1819`, `d190284`)
- **CI Status (commit `d190284`):** `CodeQL` pass, `Analyze (javascript-typescript)` pass, `Analyze (python)` pass, `claude-review` pass, `Vercel – zq` pass, `lighthouse` pending verification (`4598cef` passed all 17 steps).

### Hosted Clearance Preview Route Verification (`vercel curl`, all 10 required routes)
All 10 required routes returned HTTP 200 via authenticated `vercel curl` with `robots="noindex,nofollow"` (unauthenticated probes return HTTP 302 due to Vercel Deployment Protection):
- `/` -> `Removalists Adelaide & House Clearance | ZQ`
- `/office-removals-adelaide/` -> `Office Removalists Adelaide | Business Relocations | ZQ`
- `/removalists-adelaide-prices/` -> `Removalists Adelaide Prices | From $71.50/30min inc GST | ZQ`
- `/same-day-removalists-adelaide/` -> `Same Day Removalists Adelaide | Last-Minute & Urgent | ZQ`
- `/removalists-adelaide-hills/` -> `Adelaide Hills Removalists | Local Hills Removals | ZQ`
- `/property-clearance-adelaide/` -> `House Clearance Adelaide | Property Clear-Outs | ZQ`
- `/commercial-clearance-adelaide/` -> `Commercial Clearance Adelaide | ZQ Property Clearance`
- `/house-clearance-prices-adelaide/` -> `How Much Does a House Clearance Cost in Adelaide?`
- `/get-clearance-quote/` -> `Clearance enquiry walkthrough | ZQ Property Clearance`
- `/contact-us/` -> `Removalists Adelaide Quote | Request a Moving Quote`

## 1. Executive Summary

Phase 2 executed evidence-first organic CTR, commercial landing-page, conversion-path, and technical QA improvements across the five priority commercial tracks identified in `13_ZQ_Organic_Growth_Dashboard.xlsx` and `15_ZQ_Master_Completion_Report.md`:

1. **Office removalists (`/office-removals-adelaide/`):** Upgraded title/description/JSON-LD, added scannable commercial hero highlights, 3-way asset separation (moving vs staying vs separately agreed clearance), and CBD + northern corridor links without household hourly rates or unsupported guarantees.
2. **Moving prices (`/removalists-adelaide-prices/` + cost guide):** Exposed all three GST-inclusive half-hour rates (`$71.50`, `$82.50`, `$97.90`) in SERP metadata, added mobile-first comparison cards showing exact minimums (`$572`, `$660`, `$783.20` inc GST), worked examples, and sharpened intent separation from `/adelaide-moving-guides/removalists-cost-adelaide/`.
3. **Same-day removalists (`/same-day-removalists-adelaide/`):** Promoted to dedicated urgent/short-notice layout with phone-first `Call to check availability` CTA, 4-card 60-second checklist, honest conditional scheduling, cancelled-mover FAQ, and FAQ schema — zero availability guarantees or fake urgency.
4. **Adelaide Hills removals (`/removalists-adelaide-hills/`):** Avoided creating a cannibalising `/adelaide-hills-removalists/` page (the existing URL already ranks with 693 impressions and 4 legacy redirects). Upgraded title/description, eager LCP hero image, corridor coverage, and replaced 3 redirected legacy links with live canonical routes.
5. **House clearance conversion:** Added dual assessment + phone CTAs across clearance pages and all 8 guides, photo prep guidance, deceased-estate checklist, commercial 3-column asset table, furniture single-vs-load comparison, white-goods cross-links, and quick-prep quote strip — keeping `$140 disposal (dump) fee, GST included` strictly isolated to `/house-clearance-prices-adelaide/`.

**Zero new ranking or CTR claims are made in this report.** Post-deployment performance must be measured on the 7 / 14 / 28 / 56-day cadence below.

## 2. Changed Page Inventory

| Route | Change Type |
| --- | --- |
| `/office-removals-adelaide/` | Metadata, JSON-LD, commercial hero highlights, 3-way asset separation, CBD/north corridor links |
| `/removalists-adelaide-prices/` | Metadata, mobile GST-inc package cards, worked examples (`$572` / `$881.10`), corridor links |
| `/adelaide-moving-guides/removalists-cost-adelaide/` | Metadata, top callout pointing rate-checkers to `/removalists-adelaide-prices/` |
| `/same-day-removalists-adelaide/` | Metadata, dedicated urgent layout, phone-first CTA, 60-second checklist, FAQs + FAQ schema |
| `/removalists-adelaide-hills/` | Metadata, eager hero image, Hills corridors section, replaced 3 legacy links, gated clearance cross-link |
| `/house-removals-adelaide/` | Metadata description exposing verified starting GST-inc rate + policy |
| `/furniture-removalists-adelaide/` | Metadata description exposing verified starting GST-inc rate + policy |
| `/cheap-removalists-adelaide/` | Metadata description exposing small-truck & 2-men GST-inc rates + policy |
| `/removalists-northern-adelaide/` | Metadata & intro covering Smithfield/Blakeview/Munno Para, contextual office & prices links |
| `/removalists-salisbury/` | Shortened title (63→53), removed retired storage copy, office/prices/same-day links |
| `/removalists-elizabeth/` | Shortened title (61→53), removed retired storage copy, prices link (office link omitted to preserve `<10` suburb allowlist) |
| `/removalists-gawler/` | Sharpened description (Main North Road/driveway access), contextual links |
| `/removalists-munno-para/` | Contextual prices, same-day, Elizabeth & Salisbury links |
| `/removalists-mount-barker/` | Contextual Adelaide Hills & prices links |
| `/removalists-adelaide-cbd/` | Contextual same-day link |
| `/adelaide-moving-guides/best-time-to-book-removalists-adelaide/` | Contextual same-day & office links |
| `/adelaide-moving-guides/prepare-house-move-adelaide/` | Contextual Adelaide Hills access checklist link |
| `/property-clearance-adelaide/` | Description tweak, dual CTAs, photo prep & cleaning boundary |
| `/house-clearance-prices-adelaide/` | Description tweak (`house clearance prices`), single-room vs full-house block, dual CTAs |
| `/deceased-estate-clearance-adelaide/` | Tightened description (138 chars), authorised contact & retained valuables checklist |
| `/commercial-clearance-adelaide/` | 3-column Staying/Moving/Clearing table + `td > a` contrast fix in `premium-site.css` |
| `/furniture-disposal-adelaide/` | Shortened title (60→51), single-piece vs room-load comparison |
| `/rubbish-removal-adelaide/` | Contextual white-goods & restricted items links |
| `/clearance-guides/` + all 8 clearance guides | Dual assessment + phone CTAs, hub & pricing cross-links |
| `/get-clearance-quote/` | Quick-prep strip linking to `/` for moving (strictly isolated from `/contact-us/#quote-form`) |

## 3. Preserved Business Rules Checklist

- [x] **24/7 enquiries** accurately described without promising guaranteed crew dispatch.
- [x] **Address privacy** preserved (no unapproved street address disclosures).
- [x] **Published moving rates unchanged:** `$71.50` / `$82.50` / `$97.90` per 30 min inc GST; 3h min + 1h call-out (`$572` / `$660` / `$783.20` inc GST minimums).
- [x] **`$140 disposal (dump) fee, GST included`** disclosed strictly on `/house-clearance-prices-adelaide/` and never represented as the total clearance price.
- [x] **Moving & clearance forms isolated** (`clearance-conversion-journeys.spec.ts` 10/10 verified).
- [x] **Web3Forms direct submission** & accepted-only `zq_quote_submitted` contract preserved.
- [x] **GA4 consent defaults denied**; zero changes to GA4, GTM, Google Ads, GBP, GSC, or Bing Webmaster.
- [x] **All 106 canonical URLs preserved** on `https://zqremovalsadelaide.com.au`.
- [x] **PR #162 and dirty main checkout (`C:\Users\abuba\zqremovels`) untouched.**

## 4. Deliverables Produced

1. `reports/ZQ_PHASE_2_BASELINE.md`
2. `reports/ZQ_CTR_OPPORTUNITY_MATRIX.csv` (all 1,000 GSC queries, 11 required columns)
3. `reports/ZQ_KEYWORD_QUERY_PAGE_MAPPING.csv` (62 mapped keywords + 87 query-page splits + 93 pages)
4. `reports/ZQ_METADATA_BEFORE_AFTER.csv`
5. `reports/ZQ_COMMERCIAL_CONTENT_CHANGES.md`
6. `reports/ZQ_INTERNAL_LINK_IMPROVEMENTS.md`
7. `reports/ZQ_GA4_RECOVERY_REPORT.md`
8. `reports/ZQ_PHASE_2_VALIDATION.md`
9. `reports/ZQ_PHASE_2_COMPLETION_REPORT.md`

## 5. Post-Deployment Measurement Plan (Track Changed Pages Separately)

Baseline figures come from the pre-expansion 28-day window (`79 clicks / 17,845 impressions / 0.44% CTR / avg pos 34.0`). Do **not** merge changed pages into one blended KPI. After owner merges & deploys to production, pull GSC (search appearance, query, page, device), GA4 (once `G-MNHNPP0087` access is granted), and Web3Forms lead logs at each checkpoint:

| Checkpoint | Window | Primary Metrics per Changed Page | Decision Criteria |
| --- | --- | --- | --- |
| **Day 7** | Deploy +7 days | Indexing status, live canonical & snippet display (check Google title rewrites), 0 crawl/404 errors, live PageSpeed check | Confirm recrawl of updated titles/descriptions; fix any unexpected indexing or rendering issue immediately. |
| **Day 14** | Deploy +14 days | Impressions, average position, CTR delta, phone clicks & form starts on P1–P5 pages | Early directional read only (insufficient volume for title reversions unless CTR collapses >50% on >=100 imp). |
| **Day 28** | Deploy +28 days | Full 28d vs pre-deploy 28d by URL: `/office-removals-adelaide/`, `/removalists-adelaide-prices/`, `/adelaide-moving-guides/removalists-cost-adelaide/`, `/same-day-removalists-adelaide/`, `/removalists-adelaide-hills/`, `/property-clearance-adelaide/`, `/house-clearance-prices-adelaide/`, Northern suburbs cluster | Evaluate whether query-to-page split improves between `/removalists-adelaide-prices/` and cost guide; check `office removalists adelaide` CTR off 0.00% baseline. |
| **Day 56** | Deploy +56 days | Sustained 28d+28d clicks, CTR, position, moving quotes vs clearance assessments (separate pipelines) | Commit Phase 3 priorities: decide title/meta follow-up tests, evaluate new suburbs/guides only if distinct operational demand is confirmed. |

## 6. Remaining Owner Actions

1. **GA4 account access (`G-MNHNPP0087`):** Locate the existing property under the setup Google account and grant Viewer/Editor access to the ZQ admin account. Do **not** create a duplicate GA4 property. Run DebugView once access is granted to check for potential double `page_view` between `GTM-WJGKPXFL` and `__loadGtag()`.
2. **Pre-existing live GTM container trigger rule:** `scripts/verify-ads-conversion.mjs` flagged `consent + accepted: GTM sent no Google conversion request` (matches existing `LIVE_RULE` finding). Review inside GTM/Ads manager separately — no client-side changes were made.
3. **Post-deploy sitemap history sync:** After merging and deploying to production, run `node scripts/update-sitemap-content-history.mjs --production --date=YYYY-MM-DD` (per `docs/SITEMAP_CONTENT_HISTORY.md`) and commit the resulting `productionHash` update.
4. **Production merge & deploy approval:** Review the Draft PR and Vercel clearance preview; merge and deploy to production only when approved.
5. **Remove unused Vercel project (`zq-commercial-ctr-conversion-optimisation`):** An initial CLI `vercel deploy` before linking project `zq` created an empty standalone Vercel project (`prj_5ihiPD6IvNN028bSDCwMrnIjj1QP`) connected to the repo (which shows a failing duplicate `Vercel – zq-commercial-ctr-conversion-optimisation` check on PR #218). The real `Vercel – zq` preview passes cleanly. Delete the unused project in the Vercel dashboard (not deleted automatically without owner confirmation).
