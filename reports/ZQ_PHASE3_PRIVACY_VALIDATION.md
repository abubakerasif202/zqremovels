# ZQ Removals Adelaide — Phase 3 Privacy & Data Protection Validation

Date: 2026-12-24 (Australia/Adelaide)

## 1. Browser-Side Controls (Primary Defence — Never Rely Solely on GA4 Redaction)

1. **Consent defaults before all scripts** (`src/layouts/Layout.astro`):
   - `analytics_storage: 'denied'`
   - `ad_storage: 'denied'`
   - `ad_user_data: 'denied'`
   - `ad_personalization: 'denied'`
   - In `verified_v3` and `isolated_test`, all three advertising keys remain `'denied'` even if a returning visitor's `zq_consent_v1` cookie previously stored `advertising: true`.
2. **Forbidden payload key & pattern guard** (`containsSensitiveData` in `site-src/data/measurement-config.mjs`):
   - Rejects forbidden keys: `submission_id`, `lead_id`, `email`, `replyto`, `phone`, `telephone`, `name`, `first_name`, `last_name`, `address`, `street`, `pickup_suburb`, `dropoff_suburb`, `suburb`, `notes`, `message`, `retain`, `photo`, `photo_url`, `inventory`, `move_details`, `access_notes`, `partner_role`, `password`, `token`, `secret`, `access_key`, `card`, `payment`.
   - Rejects string values matching email patterns, UUIDv4 patterns, or Australian mobile / 8+ digit phone runs.
   - Applied before every `dataLayer.push` in `analytics.mjs` and every `gtag('event', ...)` in `clearance-analytics.mjs`.
3. **URL sanitization (`sanitizeMeasurementUrl`)**:
   - Strips URL fragments (`#...`).
   - Strips all query parameters except safe UTMs (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`) whose values match `/^[a-z0-9._-]{1,64}$/i` and contain no email or phone digits.
   - Applied to `page_location` and `page_referrer` before `gtm.js` loads (moving via `gtag('set', ...)`) and in `gtag('config', ...)` (clearance).
   - **Important note for future Google Ads launch:** `sanitizeMeasurementUrl` currently strips `gclid`, `gbraid`, and `wbraid` from `page_location` to prevent any query-string leakage before Ads approval. When a new Google Ads account is approved separately, review whether `gclid`/`gbraid`/`wbraid` should remain stripped or be re-enabled strictly for consented Ads auto-tagging.
4. **Fixed vocabularies only**:
   - `cta_location` is normalized strictly to `header`, `body`, `form`, or `footer`.
   - `service_name` comes strictly from `MOVING_SERVICE_REGISTRY` or `CLEARANCE_ROUTE_REGISTRY` slug allow-lists.
   - `form_name` is fixed to `quote_form` (moving) or `clearance_quote` (clearance).
   - Optional data layer fields (`lead_type`, `form_name`, `cta_location`, `service_name`) are reset to `undefined` prior to every verified moving push to prevent stale data carryover.
5. **Submission identifier isolation**:
   - Internal UUIDv4 deduplication IDs are held in memory (`window.__zqAcceptedLeads` / `window.__zqClearanceAcceptedIds`) and `sessionStorage` (`zq_accepted_lead:<id>`, `zq_clearance_accepted:<id>`).
   - Never transmitted in `generate_lead`, `clearance_enquiry_accepted`, or any secondary event payload.
6. **Direct GA4 clearance signal suppression**:
   - `allow_google_signals: false`
   - `allow_ad_personalization_signals: false`
7. **Consent withdrawal kill-switch** (`consent-manager.mjs`):
   - Sets `window.__zqAnalyticsRevoked = true`, `window.__zqAnalyticsReadyPushed = false`, `window['ga-disable-G-887EXC1LVD'] = true`.
   - Purges unsent optional events from `window.dataLayer` if Google scripts have not loaded.
   - Pushes `analytics_allowed: false` and clears optional keys on moving pages.
   - Expires `_ga`, `_ga_*`, `_gid`, `_gat*`, and `_gcl_*` cookies across registrable domain labels.
   - Removes `zq_attribution_v7` from `sessionStorage`.
   - Performs clean `window.location.reload()` when no enquiry form is dirty and no submission is in flight; preserves in-progress form data when dirty.
8. **Address privacy**:
   - Public business schema and pages remain locality-only (`Andrews Farm, SA 5114, AU`). No private street address exposed.

## 2. GA4 Enhanced Measurement & Redaction Checks

Per `ZQ_GOOGLE_ACCOUNT_SETUP_REPORT.md` (already configured in property `571517034`, stream `16617950314`):
- Email redaction: **ON**
- 30 URL query parameter redaction rules: **ON**
- Google Signals: **OFF**
- User-provided data collection: **OFF**
- Advertising personalisation: **0 of 307 regions**
- Automated form interaction tracking: **OFF**
- Video engagement tracking: **OFF**
- Site search tracking: **OFF**
- Retained: page views, scrolls, outbound clicks, file downloads.

### Operator Check Required Before Publishing GTM Workspace 2
Because outbound clicks and file downloads remain enabled in Enhanced Measurement, verify in Tag Assistant and DebugView that no moving or clearance link targets include customer query parameters, tokens, or private upload URLs before publishing.

## 3. Automated Privacy Verification Summary

Verified across Chromium (1440px), Firefox (1440px), and WebKit (390px) in `tests/phase3-measurement.spec.ts` (54/54 browser runs passed):
- Test 1: Zero Google/Ad requests before consent; all 4 defaults `denied`.
- Test 2 & 4: `ad_storage`, `ad_user_data`, `ad_personalization` remain `denied` after analytics acceptance.
- Test 5: Returning cookie with `advertising: true` is coerced to `ad_* = 'denied'` in `verified_v3`.
- Test 6: Consent withdrawal removes `_ga`, `_ga_887EXC1LVD`, and `_gcl_au` cookies.
- Test 7, 8, 9, 10, 14, 15, 16: `assertNoSensitivePayload` verified zero occurrences of customer name, phone, email, address, private notes, inventory text, `submission_id`, `lead_id`, or UUIDv4 across all emitted payloads.
- Test 24: `?email=customer@example.invalid&phone=0400000000&gclid=abc123&utm_source=google#private` sanitized strictly to `https://zqremovalsadelaide.com.au/contact-us/?utm_source=google`.
- Test 27: Withdrawal mid-submit blocks `generate_lead` while preserving form input values and customer confirmation redirect.
- Unit suite `tests/phase3-measurement-unit.test.mjs`: verified `sanitizeMeasurementUrl` and `containsSensitiveData`.
