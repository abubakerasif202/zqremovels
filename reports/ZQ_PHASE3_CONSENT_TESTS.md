# ZQ Removals Adelaide — Phase 3 Consent & Measurement Test Matrix

Date: 2026-12-24 (Australia/Adelaide)
Build tested: 106-page production-mode `verified_v3` build (all clearance routes live) with mocked Web3Forms and intercepted Google measurement requests. Zero synthetic leads or automated hits were sent to production GA4.

## 1. Suite Totals

| Suite | Scope | Result |
| --- | --- | --- |
| `tests/phase3-measurement.spec.ts` (`Desktop Chrome (1440px)`) | All 28 scenarios (18 test blocks) | **18/18 passed, 0 skipped** |
| `tests/phase3-measurement.spec.ts` (`Firefox (1440px)`) | All 28 scenarios (18 test blocks) | **18/18 passed, 0 skipped** |
| `tests/phase3-measurement.spec.ts` (`WebKit (390px)`) | All 28 scenarios (18 test blocks) | **18/18 passed, 0 skipped** |
| `tests/conversion-tracking.spec.ts` (`Desktop Chrome (1440px)` + `Mobile Chrome (390px)`) | Web3Forms acceptance, consent UX, axe checks, cookie revocation, 2s window | **46/46 passed** |
| `tests/phase-17a-journey.spec.ts` (`Desktop Chrome (1440px)`) | Moving calculator/quote journeys, consent choices, failed analytics load | **17/17 passed** |
| `tests/clearance-conversion-journeys.spec.ts` (`Chromium 1440px + 390px`) | Journeys 1-4 clearance + Journey 5 office moving isolation | **10/10 passed** |
| `tests/phase3-measurement-unit.test.mjs`, `tests/accepted-quote-contract.test.mjs`, `tests/tracking-v2.test.mjs`, `tests/phase3-seo-metadata.test.mjs` | Unit contracts, URL sanitization, PII guards, SEO precedence | **19/19 passed** |

## 2. 28-Scenario Coverage Matrix

| # | Scenario | Test Block (`tests/phase3-measurement.spec.ts`) | Verified Assertion |
| --- | --- | --- | --- |
| 1 | Initial visitor without consent | `1. Initial visitor without consent...` | Zero Google/Ad requests, zero GTM `<script>`/`<iframe>`, all 4 consent defaults `denied`. |
| 2 | Analytics consent granted | `2 & 4. Analytics consent granted...` | `GTM-N5B9KRS4` loaded exactly once; `zq_analytics_ready` pushed once with exact 4 keys. |
| 3 | Analytics consent rejected | `3. Analytics consent rejected...` | Zero Google/Ad requests; `Privacy choices` reopen control visible. |
| 4 | Advertising consent remains denied | `2 & 4. Analytics consent granted...` | `ad_storage`, `ad_user_data`, `ad_personalization` remain `denied`; zero Ad requests. |
| 5 | Returning consented visitor | `5. Returning consented visitor...` | Cookie with `advertising: true` coerced to `ad_* = 'denied'` in `verified_v3`; `GTM-N5B9KRS4` loaded once. |
| 6 | Consent withdrawal | `6. Consent withdrawal...` | `_ga`, `_ga_887EXC1LVD`, `_gcl_au` cleared; clean reload when form is clean. |
| 7 | Successful moving enquiry | `7 & 11 & 12 & 13. Moving enquiry accepted...` | Exact 6-key `generate_lead` emitted once; zero `zq_quote_submitted`; zero PII/UUIDv4. |
| 8 | Failed moving enquiry | `8. Failed moving enquiry...` | HTTP 500 emits `moving_quote_error` once and zero `generate_lead`. |
| 9 | Successful clearance assessment | `9, 10, 17, 18 & 19...` + `9b & 14b & 15b...` | Direct GA4 `clearance_enquiry_accepted` emitted once with `send_to: 'G-887EXC1LVD'`, `lead_type: 'clearance'`, `service_category: 'property_clearance'`. Zero `generate_lead`, zero GTM/Ads. |
| 10 | Failed clearance assessment | `9, 10, 17, 18 & 19...` | HTTP 500 emits `clearance_quote_error` once and zero `clearance_enquiry_accepted`. |
| 11 | Duplicate submission callback | `7 & 11 & 12 & 13...` + `11b. Duplicate submission callback...` | Identical internal UUIDv4 returns `{ first: true, second: false }`; exactly 1 `generate_lead`. |
| 12 | Direct thank-you page visit | `7 & 11 & 12 & 13...` | Direct navigation to `/thank-you/` emits 0 `generate_lead`. |
| 13 | Thank-you page refresh | `7 & 11 & 12 & 13...` | Reload on `/thank-you/` emits 0 additional `generate_lead`. |
| 14 | Phone link interaction | `14, 15 & 16...` + `9b & 14b & 15b...` | `phone_click` emitted once per activation with fixed `cta_location` and zero phone digits. |
| 15 | Email link interaction | `14, 15 & 16...` + `9b & 14b & 15b...` | `email_click` emitted once per activation with fixed `cta_location` and zero email address. |
| 16 | Moving form first edit | `14, 15 & 16...` | `moving_quote_start` fires once across multiple edits; zero `whatsapp_click`. |
| 17 | Clearance form first edit | `9, 10, 17, 18 & 19...` | `clearance_quote_start` fires once across multiple edits via `gtag`. |
| 18 | Moving-to-clearance navigation | `9, 10, 17, 18 & 19...` | Full document navigation switches cleanly to direct `gtag/js?id=G-887EXC1LVD`; `window.__zqGtmLoaded` is `false`. |
| 19 | Clearance-to-moving navigation | `9, 10, 17, 18 & 19...` | Full document navigation restores `GTM-N5B9KRS4`; `window.__zqGtagLoaded` is `false`. |
| 20 | Blocked Google scripts | `20. Blocked Google scripts...` | Aborted `googletagmanager.com` requests never block Web3Forms submit or `/thank-you/` navigation. |
| 21 | Unknown hostname | `21, 22, 23, 25 & 26...` | Loopback origin fails closed with zero Google/legacy requests and zero `zq_analytics_ready`. |
| 22 | Unknown page classification | `22 & 26. Unknown page classification (404)...` | `/404.html` emits no consent banner, no Google requests, no `zq_analytics_ready`. |
| 23 | Legacy loader exclusion | `2 & 4...`, `5...`, `21, 22, 23, 25 & 26...` | Zero requests for `GTM-WJGKPXFL`, `G-MNHNPP0087`, or forbidden `GTM-M63JKBG7`. |
| 24 | Sensitive query parameter removal | `24. Sensitive query parameters and fragments...` | `email`, `phone`, `gclid`, and `#private` stripped; safe `utm_source=google` retained. |
| 25 | Preview production-data isolation | `21, 22, 23, 25 & 26...` + Vercel preview check | Preview hostnames fail closed (`productionOnly: true`, `allowedHostnames: ["zqremovalsadelaide.com.au"]`). |
| 26 | Missing configuration | `22 & 26. Unknown page classification (404) and missing config...` | Deleting `__zqMeasurementConfig` and `__analyticsConfig` makes `trackFormSuccess` return `false` with zero events/requests. |
| 27 | Consent withdrawal during form submission | `27. Consent withdrawal during dirty form submission...` | Dirty form preserved without reload; `window.__zqAnalyticsRevoked` is `true`; `generate_lead` count is `0`; confirmation redirect completes. |
| 28 | Browser bfcache restoration | `28. bfcache pageshow restoration...` | `pageshow` (`persisted: true`) after external revocation sets `__zqAnalyticsRevoked = true` without replaying `zq_analytics_ready`. |

## 3. Additional Fixes Made During Testing

1. **Moving form name normalization (`site.js` & `analytics.mjs`)**: `/contact-us/` form uses `id="quote-form"` (hyphen) without `data-form-name`; normalized to canonical `'quote_form'` (underscore) in `verified_v3`/`isolated_test` and accepted `MOVING_QUOTE_FORM_NAMES` in `analytics.mjs`.
2. **Test helper reload race (`tests/helpers/server.ts`)**: Guarded fallback `route.abort().catch(() => {})` so page reload during consent withdrawal cannot reject with `Route is already handled!`.
3. **Clearance test fixture double-init (`tests/phase3-measurement.spec.ts`)**: Removed redundant manual `mod.initClearanceQuote(form)` call because `/clearance-quote.mjs` self-initializes on import.
