# Phase 16H: Isolated Consent-Gated GA4-Only Clearance Tracking

Date: 2026-12-19.
Status: **IMPLEMENTED AND VERIFIED IN ISOLATION** (PR #162 remains on hold; no production activation flag or Google Ads configuration changed).

## 1. Scope and Isolation Safeguards

- **Google Ads & PR #162 untouched:** No changes to Google Ads campaigns, budgets, conversion actions, GTM container `GTM-WJGKPXFL`, or moving-quote events (`zq_quote_submitted` / `generate_lead`). PR #162 (`fix/ga4-accepted-lead-event`) stays on hold pending owner confirmation of Google Ads secondary-action settings.
- **Clearance release gate preserved (`lib/clearance/activation.server.mjs`):** `approvedClearanceRelease` was not altered (`consentedAnalytics` remains unset/false), `ZQ_CLEARANCE_ANALYTICS` remains unset, and `clearanceReadiness` still fails closed if `ZQ_CLEARANCE_ANALYTICS=1` is requested without reviewed evidence — protecting live clearance pages from switching off.
- **Production bundle isolation (`scripts/build-site.mjs`, `src/layouts/Layout.astro`, `clearance-quote.mjs`):** `clearance-analytics.mjs` is NOT copied or imported in the production build, and `clearance-quote.mjs` auto-initializes in production with `beginAcceptedTracking` unbound.

## 2. Implemented Contract (`clearance-analytics.mjs` & `clearance-quote.mjs`)

1. **`createClearanceAcceptedTracker({ readCookie, now, services, deliver })`**
   - Parses `zq_consent_v1` and requires `version === 1`, `analytics === true`, boolean `advertising`, valid non-future `updatedAt` younger than 180 days, and a single cookie entry.
   - Evaluates consent both when submission starts (`beginAcceptedTracking`) and immediately after provider confirmation (`recordAcceptance`).
   - Enforces one-shot consumption (`consumed = true`) so double-clicks, post-success retries, or confirmation reloads cannot emit duplicate conversions.
   - Emits only an allowlisted PII-free payload (`clearance_enquiry_accepted` with `form_name: 'clearance_quote'`, `lead_type: 'property_clearance'`, UUIDv4 `lead_id`, and allowlisted `service_category` only).
2. **`createGa4OnlyClearanceDeliverer({ gtag, measurementId })`**
   - Validates `measurementId` (`/^G-[A-Z0-9]+$/`) and `typeof gtag === 'function'`.
   - Filters payload keys strictly to `['form_name', 'lead_type', 'lead_id', 'service_category']`.
   - Calls `gtag('event', 'clearance_enquiry_accepted', { ...cleanParams, send_to: measurementId })` directly — never touches `dataLayer`, `fbq`, or Google Ads conversion IDs.
3. **`initClearanceQuote(form, { search, beginAcceptedTracking })` (`clearance-quote.mjs`)**
   - Integrates `beginAcceptedTracking` cleanly around `fetch(endpoint)` with `try/catch` and `Promise.resolve(...).catch(...)` isolation so tracking failures never interrupt enquiry confirmation, while keeping `clearance-quote.mjs` unbound by default.

## 3. Verification Results

- `node --test tests/clearance-analytics.test.mjs tests/clearance-quote-layout.test.mjs tests/phase16-conversion-optimisation.test.mjs tests/accepted-quote-contract.test.mjs`: **36 passed, 0 failed**.
  - Verified: granted consent emits 1 PII-free event; missing/denied/advertising-only/malformed/expired/future/duplicate consent cookies emit 0; consent withdrawn in-flight emits 0; consent granted while denied attempt is in-flight emits 0; provider rejection / HTTP error / network failure emit 0 and leave retry working; retry-after-failure emits 1; double-click emits 1; post-success reload emits 0; unapproved service strings stripped; zero PII (`name`, `phone`, `email`, `suburb`, `propertyType`, `access`, `retain`, `notes`) in payload; GA4-only deliverer targets `G-MNHNPP0087` via `gtag` with zero `dataLayer`/`fbq` touches; production-shaped init and `build-site.mjs` stay unbound and `clearanceReadiness` keeps `analytics` blocked.

## 4. Remaining Owner Activation Dependencies

To enable live clearance GA4 measurement in a future release:
1. Add consent UI (`zq_consent_v1`) and consent-gated `gtag.js` loading to the `clearance` layout (`src/layouts/Layout.astro`) without impacting clearance CLS or GTM Ads tags.
2. Confirm live GA4 property (`G-MNHNPP0087`, stream URI updated from `zqremovals.au` if desired) receives `clearance_enquiry_accepted` in a controlled staging test and ensure no Google Ads import treats it as a primary conversion.
3. Record `consentedAnalytics: true` in `approvedClearanceRelease`, bind `createClearanceAcceptedTracker` + `createGa4OnlyClearanceDeliverer` in a reviewed production build, and set `ZQ_CLEARANCE_ANALYTICS=1` in Vercel.
