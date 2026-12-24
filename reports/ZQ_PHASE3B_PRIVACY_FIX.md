# ZQ Phase 3B — Clearance and Moving URL Sanitisation Fix Report

- **Branch**: `fix/zq-phase3-analytics-privacy-hardening`
- **Base production commit**: `0b1ba1e3990154434360e5e6ef9e8f5c446f7f69` (PR #219)
- **Measurement mode**: `verified_v3`
- **GA4 destination**: `G-887EXC1LVD`
- **GTM container**: `GTM-N5B9KRS4` (Published Version 2 — unchanged)
- **Google Ads (`684-819-0382`)**: PAUSED (linked to GA4 — unchanged)

## 1. Root Cause Analysis

During offline Chrome validation of Phase 3 (`0b1ba1e`), a synthetic `gclid` query parameter reached a GA4 measurement payload on a clearance template (`consent-manager.mjs`).

Root cause in `loadVerifiedClearanceGa4()`:
1. `gtag('config', gaId, { page_location: safeLocation, page_referrer: safeReferrer, ... })` was queued *after* `gtag('js', new Date())` without first establishing a global `gtag('set', { page_location, page_referrer })` context.
2. When `gtag.js` initialises at `gtag('js', new Date())` and dispatches automatic Enhanced Measurement events (scroll, outbound click, file download, user engagement) or subsequent `gtag('event', ...)` calls, `gtag` can inherit the raw `document.location.href` / `document.referrer` unless global `gtag('set', { page_location, page_referrer })` is established before `gtag('js', new Date())` and before script injection.
3. If `sanitizeMeasurementUrl()` ever returned an empty string for a malformed location, passing `undefined` or omitting `page_location` allowed `gtag` to fall back to the unsanitised browser URL.
4. Repeated query parameters containing mixed clean and sensitive values (for example `utm_source=google&utm_source=jane@example.invalid`) or embedded URL credentials (`https://user:pass@...`) required stricter stripping.

## 2. Code Changes Implemented

### `site-src/data/measurement-config.mjs`
- Hardened `sanitizeMeasurementUrl(rawUrl, options)`:
  - Strips URL credentials (`username`, `password`) and URL fragments (`#...`).
  - Supports `{ stripAllQuery: true }` for referrers so zero query parameters survive in `page_referrer`.
  - Strips all advertising click identifiers (`gclid`, `gbraid`, `wbraid`, `dclid`, `fbclid`, `msclkid`), PII keys (`name`, `email`, `phone`, `address`, `pickup`, `destination`, `customer`, `notes`, `token`, `session`, `submission_id`), and arbitrary unknown query parameters (strict allowlist of `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` only).
  - Evaluates all duplicate occurrences of any allowlisted UTM key: if any duplicate contains PII, phone digits, email characters, UUIDv4, or disallowed characters, that UTM key is stripped completely.
- Added `resolveSafeDocumentLocation(locationLike)`:
  - Always returns a sanitised `origin + pathname` (+ clean allowlisted UTMs if valid), never returning an empty string or raw URL fallback on valid HTTP/HTTPS documents.
- Added `sanitizeMeasurementReferrer(rawReferrer)`:
  - Always strips all query parameters and fragments from `document.referrer` (`stripAllQuery: true`) and strips credentials, returning `''` if empty or invalid.

### `consent-manager.mjs`
- **`loadVerifiedClearanceGa4()`** (clearance templates, direct GA4 `G-887EXC1LVD`, zero GTM):
  - Computes `safeLocation = resolveSafeDocumentLocation(window.location)` and `safeReferrer = sanitizeMeasurementReferrer(document.referrer)`.
  - Calls `window.gtag('set', { page_location: safeLocation || '', page_referrer: safeReferrer || '' })` **before** `window.gtag('js', new Date())`, **before** `window.gtag('config', gaId, { page_location: safeLocation || '', page_referrer: safeReferrer || '', allow_google_signals: false, allow_ad_personalization_signals: false, send_page_view: true })`, and **before** injecting `https://www.googletagmanager.com/gtag/js?id=G-887EXC1LVD`.
  - Preserves `allow_google_signals: false`, `allow_ad_personalization_signals: false`, and `send_page_view: true`.
- **`loadVerifiedMovingGtm()`** (moving templates, `GTM-N5B9KRS4` v2):
  - Uses `resolveSafeDocumentLocation(window.location)` and `sanitizeMeasurementReferrer(document.referrer)` and calls `window.gtag('set', { page_location, page_referrer })` before loading `gtm.js` and pushing `zq_analytics_ready`.

## 3. Verification Matrix (22 Synthetic Sensitive Parameter Classes)

Tested across unit tests (`tests/phase3-measurement-unit.test.mjs`), automated Playwright suites (`tests/phase3b-privacy-csp.spec.ts` on Desktop Chrome, Mobile Chrome, Firefox, and WebKit), and live-tag cross-browser probes (`probe-phase3b-crossbrowser.mjs` on Chromium, Firefox, and WebKit against real `GTM-N5B9KRS4` v2 and `gtag/js?id=G-887EXC1LVD`):

| Synthetic Parameter / Vector | Expected Outcome | Observed Result |
| --- | --- | --- |
| `gclid`, `gbraid`, `wbraid`, `dclid`, `fbclid`, `msclkid` | Stripped from `dl`, `page_location`, and `dr` | PASS — 0 leaks |
| `name`, `email`, `phone`, `address`, `pickup`, `destination`, `customer`, `notes` | Stripped from `dl`, `page_location`, and `dr` | PASS — 0 leaks |
| `token`, `session`, `submission_id` (UUIDv4) | Stripped from `dl`, `page_location`, and `dr` | PASS — 0 leaks |
| Arbitrary unknown query parameters (`arbitrary_unknown=leak_me_123`) | Stripped (strict allowlist only) | PASS — 0 leaks |
| URL-encoded personal details (`Jane%20Secret`, `jane.secret%40example.invalid`) | Stripped | PASS — 0 leaks |
| Repeated query parameters (`email=...&email=...`, duplicate dirty `utm_*`) | Stripped | PASS — 0 leaks |
| URL fragments (`#private-fragment-999`) | Stripped | PASS — 0 leaks |
| Sensitive referrers (`https://mail.example.invalid/thread?email=...&token=...#frag`) | Query & fragment stripped (`https://mail.example.invalid/thread`) | PASS — 0 leaks |
| Clean non-sensitive UTMs (`utm_source=google`, `utm_medium=organic`, `utm_campaign=adelaide_test`) | Preserved when clean and non-PII; dirty `utm_term=jane@example.invalid` stripped | PASS |

## 4. Event-Level Sanitisation Verification

Verified zero leaks (`leaks: []`) across all intercepted GA4 `/g/collect` payloads (URL query parameters `dl`, `dr`, `en`, `tid`, and POST request bodies) in Chromium, Firefox, and WebKit for:
- Clearance: `page_view`, `service_view`, `pricing_view`, `phone_click`, `email_click`, `clearance_quote_start`, `clearance_enquiry_accepted`, `scroll`, `user_engagement`, plus outbound link click and file download triggers.
- Moving: `page_view`, `service_view`, `pricing_view`, `phone_click`, `email_click`, `quote_cta_click`, `moving_quote_start`, `generate_lead`.
