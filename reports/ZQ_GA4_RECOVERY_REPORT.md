# ZQ Removals Adelaide — GA4 Conversion & Analytics Recovery Report

Date: 24 December 2026 (AEDT)
Branch: `feat/zq-commercial-ctr-conversion-optimisation`
Base Production Commit: `7b389401f4ea26bbcaa10afe0ce210187d6c63e0` (PR #216)
Companion Evidence: `10_ZQ_GA4_Conversion_Audit.md` (24 December 2026)

## 1. Executive Diagnosis

**Root cause of blocked GA4 reporting:** **Account / property permission mismatch** — **NOT** broken website measurement code.

- **Verified live production HTML** (`https://zqremovalsadelaide.com.au/` and `https://zqremovalsadelaide.com.au/office-removals-adelaide/`):
  - `window.__analyticsConfig = {"gaMeasurementId":"G-MNHNPP0087","gtmId":"GTM-WJGKPXFL"}`
  - Lazy loader injects `https://www.googletagmanager.com/gtag/js?id=G-MNHNPP0087` **only after valid analytics consent** (`zq_consent_v1`).
- **Verified live clearance HTML** (`https://zqremovalsadelaide.com.au/property-clearance-adelaide/`):
  - Deliberately omits `window.__analyticsConfig`, `gtag`, and `GTM-WJGKPXFL` (`layout === 'clearance'`). Clearance analytics (`clearance-analytics.mjs`, event `clearance_enquiry_accepted`) remain isolated pending owner approval of clearance consent UI and GA4 destination verification.
- **Why GA4 showed the onboarding welcome screen (`Start measuring`):**
  - Per `10_ZQ_GA4_Conversion_Audit.md`, the signed-in ZQ domain administrator account had **no selectable GA4 property**.
  - Production is actively configured to send consented measurement data to **`G-MNHNPP0087`** (and GTM **`GTM-WJGKPXFL`**). Therefore, property `G-MNHNPP0087` either sits under a different Google account (e.g. agency or personal account) or the signed-in account lacks Viewer/Editor access to it.
  - **Do NOT create a duplicate GA4 property.** Clicking "Start measuring" would split historical reporting and orphan `G-MNHNPP0087`.

## 2. Source-Code & Configuration Audit Matrix

| Area | File(s) Audited | Observed Behaviour | Status |
| --- | --- | --- | --- |
| GA4 measurement config | `src/layouts/Layout.astro`, Vercel env (`VITE_GA_MEASUREMENT_ID` / `GA_MEASUREMENT_ID`) | Live site renders `G-MNHNPP0087` + `GTM-WJGKPXFL` on moving pages; omitted on clearance pages. | PASS |
| Default consent state | `src/layouts/Layout.astro`, `tests/ga-loader.test.mjs` | `ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization` all default to `'denied'` via inline `arguments` push BEFORE any optional tag loads. | PASS |
| Consent persistence & expiry | `consent-manager.mjs` | Cookie `zq_consent_v1` (version 1, `SameSite=Lax; Secure`, 180-day TTL). Revoking expires `_ga*` and `_gcl_*` cookies across registrable domain labels. | PASS |
| Tag injection gating | `consent-manager.mjs` | GTM loads only when `analytics || advertising === true`. Direct `gtag` loader (`__loadGtag`) runs only when `analytics === true` (delayed 3,500ms if GTM also loads, or immediately on contact click). | PASS |
| Moving enquiry conversion | `analytics.mjs`, `site.js`, `tests/conversion-tracking.spec.ts` | Emits `zq_quote_submitted` (`form_name: 'quote_form'`, `submission_status: 'accepted'`, UUIDv4 `submission_id`) + `generate_lead` **only after** Web3Forms returns HTTP 200 with `success: true`. `sessionStorage` + in-memory `Set` dedupe by `leadId`; `clearAcceptedQuoteKeys` prevents GTM dataLayer carryover. | PASS |
| Clearance assessment tracking | `clearance-analytics.mjs`, `clearance-quote.mjs` | Isolated GA4-only contract (`clearance_enquiry_accepted`, `send_to` allow-listed params only, consent-gated). Not attached to production browser tags yet. | INTENTIONAL |
| Phone / email / WhatsApp clicks | `analytics.mjs`, `site.js` | `phone_click` sent to GTM + direct `gtag(..., send_to: 'G-MNHNPP0087')` (comment explicitly warns not to add a duplicate GTM GA4 tag for `phone_click`). `email_click` mirrors the same pattern when GTM is present. `whatsapp_click` pushes to GTM. | PASS |
| Form start & validation events | `analytics.mjs`, `site.js` | Fires `zq_quote_form_start` / `quote_form_start` / `form_start` once per form (`WeakSet`). Validation errors strip field values and allow only plain identifiers (`^[a-z][a-z0-9_]{0,39}$`). | PASS |
| Attribution & PII hygiene | `analytics.mjs`, `site.js` | `utm_*`, `gclid`, `gbraid`, `wbraid`, `fbclid` stored in `sessionStorage` only when BOTH analytics and advertising consent are granted. `withAttribution()` explicitly returns `{ ...params }` without attaching arbitrary URL query strings (prevents PII leakage). Form text, email, phone, and addresses are never sent to GA4/dataLayer. | PASS |
| Duplicate `page_view` watch item | `consent-manager.mjs`, `analytics.mjs` | **Potential double-count risk to verify (NOT modified blindly):** `consent-manager.mjs` loads `GTM-WJGKPXFL` AND calls `window.__loadGtag()` (`gtag('config', 'G-MNHNPP0087')`) after 3.5s, while `analytics.mjs` pushes `page_view` to `dataLayer`. Because GTM container internals cannot be inspected without account access, do **not** alter this until DebugView confirms whether `GTM-WJGKPXFL` also fires a GA4 `page_view` / config tag for `G-MNHNPP0087`. | MONITOR |

## 3. Event Inventory (Moving Pages — Consent-Gated)

| Event Name | Trigger | Destination | PII Check |
| --- | --- | --- | --- |
| `page_view` | Load & SPA history route changes | `dataLayer` (and `gtag` if no GTM) | Path only (query string stripped) |
| `phone_click` | Click on `tel:` links | `dataLayer` + direct `gtag` (`G-MNHNPP0087`) | Method, link location, pathname only |
| `email_click` | Click on `mailto:` links | `dataLayer` + direct `gtag` (`G-MNHNPP0087`) | Category, label, location only |
| `whatsapp_click` | Click on WhatsApp links | `dataLayer` | Method, link location, pathname only |
| `quote_click` / `quote_cta_click` | Quote CTA button clicks | `dataLayer` | Category, label, location only |
| `price_page_cta_click` / `suburb_cta_click` / `service_cta_click` | Context-specific CTA clicks | `dataLayer` | Pathname only |
| `zq_quote_form_view` | Quote form enters view | `dataLayer` | `form_name` only |
| `zq_quote_form_start` / `quote_form_start` / `form_start` | First interaction with form | `dataLayer` | `form_name` only |
| `zq_quote_validation_error` | Native HTML5 invalid field | `dataLayer` | Sanitised field name only |
| `quote_form_submit` | Submit attempt (engagement only) | `dataLayer` | `form_name` only |
| `zq_quote_submission_error` | Web3Forms error / rejection | `dataLayer` | Static error code only |
| `zq_quote_submitted` | Web3Forms HTTP 200 `success: true` | `dataLayer` | `form_name`, `submission_status`, UUIDv4 `submission_id` |
| `generate_lead` | Paired with accepted submission | `dataLayer` | `lead_type`, `form_name`, UUIDv4 `lead_id` / `submission_id` |

## 4. Code Changes Made in Phase 2

**Zero analytics, consent, GTM, or Google Ads code changes were made**, because:
1. Forensic inspection confirmed the site implementation passes consent gating, PII sanitisation, deduplication, and mocked accepted-submission checks.
2. Live production already emits `G-MNHNPP0087` and `GTM-WJGKPXFL` on moving pages.
3. Any adjustment to `GTM-WJGKPXFL` / `__loadGtag` timing or clearance GA4 activation requires owner access to the existing GA4 property first.

## 5. Owner Recovery Checklist (Read-Only First)

1. Sign into Google Analytics with every Google account used during site/agency setup (owner, AB Web Studio, Google Ads account) to locate the existing property carrying measurement ID **`G-MNHNPP0087`**.
2. Grant the ZQ domain administrator account at least **Viewer** (or **Editor** for key-event checks) access on that existing property. **Do not create a new GA4 property.**
3. Open **Admin -> Data streams** and verify hostname = `zqremovalsadelaide.com.au` and measurement ID = `G-MNHNPP0087`.
4. Open **GA4 DebugView** in a consented browser session (accept optional cookies first) and verify:
   - Single `page_view` per navigation (check specifically whether `GTM-WJGKPXFL` + `__loadGtag()` double-fire `page_view`).
   - Exactly one `phone_click` per `tel:` tap.
   - Exactly one `zq_quote_submitted` + `generate_lead` on a controlled test enquiry (never inspect live customer PII inside GA4).
   - Zero email addresses, phone numbers, names, street addresses, or free-text form notes appear in event parameters.
5. Verify **Key Events** in GA4 mark accepted leads (`zq_quote_submitted` or `generate_lead` — not both as separate Ads/GA4 conversions).
6. **Once verified**, report back separately if owner approves activating isolated `clearance-analytics.mjs` (`clearance_enquiry_accepted`) on clearance pages with matching consent controls.

## 6. Automated Conversion Verification Evidence (Phase 2)

- **`npx playwright test tests/conversion-tracking.spec.ts` (mocked Web3Forms):** Passed cleanly (`EXIT 0`, 224 test cases across mobile/tablet/desktop viewports) — verifying consent defaults denied, optional tag loaders gated, native validation, accepted-only `zq_quote_submitted` + UUIDv4 `submission_id`, `gbraid`/`wbraid` attribution, revocation cookie cleanup, and phone/email click consent gating.
- **`node scripts/verify-ads-conversion.mjs` (live GTM container + mocked Web3Forms, measurement requests aborted):**
  - **12 / 12 site-event scenarios clean:** 0 CSP violations, 0 PII leaks, 0 false conversions on rejected/error/network/thank-you-visit paths, `NO consent` stays queued.
  - **Pre-existing live GTM container finding (NOT modified per Phase 2 rules):** `FAIL consent + accepted: GTM sent no Google conversion request for a consented, accepted lead (check the published trigger and Consent Mode)`. This matches the existing container finding documented in `scripts/verify-ads-conversion.mjs` (`LIVE_RULE` trigger condition) and must be resolved by the owner/Ads manager inside GTM — not via client-side code changes.
  - **106-page clearance isolation:** `tests/clearance-conversion-journeys.spec.ts` passed 10/10 across `desktop-1440` and `mobile-390`, including Journey 5 (office moving service isolated from clearance enquiry).

## 7. Empirical Browser-Interception Diagnostics (`ga4-diagnostics.mjs`)

Run locally against a production-mode 106-page build with `VITE_GA_MEASUREMENT_ID=G-MNHNPP0087` and live `gtm.js?id=GTM-WJGKPXFL` / `gtag/js?id=G-MNHNPP0087` loaded in headless Chromium. All collection/measurement beacons (`google-analytics.com`, `analytics.google.com`, `doubleclick.net`, `googleadservices.com`) were **aborted locally** — zero live hits were transmitted. Web3Forms was mocked.

| Scenario | Tag Loaders Executed | GA4 `page_view` Beacons | `zq_quote_submitted` | `generate_lead` | Web3Forms POSTs | PII Hits | Finding |
| --- | --- | :---: | :---: | :---: | :---: | :---: | --- |
| 1. Before consent (`/office-removals-adelaide/`, 4.5s) | 0 | **0** | 0 | 0 | 0 | **0** | Consent defaults all 4 `denied`. |
| 2. After analytics-only consent (6.0s wait) | `gtm.js`, `gtag/js`, `gtag/js?cx=c&gtm` | **1** (`www.google-analytics.com/g/collect`, `gcs=G101`) | 0 | 0 | 0 | **0** | **No duplicate `page_view`** between `GTM-WJGKPXFL` and delayed 3.5s `__loadGtag()`. |
| 3. After rejecting optional consent (4.5s) | 0 | **0** | 0 | 0 | 0 | **0** | Zero loaders, zero beacons. |
| 4. Returning consented visitor (`/`, 6.0s) | `gtm.js`, `gtag/js`, `gtag/js?cx=c&gtm` | **1** (`www.google-analytics.com/g/collect`, `gcs=G101`) | 0 | 0 | 0 | **0** | Single `page_view` beacon on return visit. |
| 5. Moving quote accepted (`/contact-us/` → `/thank-you/`) | `gtm.js` (×2 nav), `gtag/js` | **1** (`analytics.google.com/g/collect`, `gcs=G111`) | **1** (1 unique UUIDv4) | **1** | 1 | **0** | Second beacon is `stats.g.doubleclick.net/g/collect` (Ads/Signals endpoint under `G111`), not a duplicate `page_view`. |
| 6. Clearance enquiry accepted (`/get-clearance-quote/`) | 0 | **0** | 0 | 0 | 1 | **0** | `hasAnalyticsConfig=false`, `hasGtag=false` — completely isolated from moving GA4/GTM. |
| 7. Failed submissions (`422` / `500` / `abort`) | `gtm.js` only | **0** | **0 / 0 / 0** | **0 / 0 / 0** | 1 each | **0** | Zero false conversions across all error modes. |
| 8. Duplicate submission protection | `gtm.js`, `gtag/js` | 0 | **3** (3 unique UUIDv4: 1 dedupe probe + 2 independent direct submits) | **3** | 2 | **0** | Same `leadId` rejected (`first: true, secondSameId: false`); forced rapid `dblclick` delivers both direct Web3Forms requests with distinct UUIDv4 IDs per repo policy; back + reload emits **0** extra events. |

**Conclusion:** No client-side duplicate `page_view` defect exists under `GTM-WJGKPXFL` + `__loadGtag()`. **No changes were made** to `src/layouts/Layout.astro`, `consent-manager.mjs`, `analytics.mjs`, GTM, or Google Ads. Once owner grants access to existing property `G-MNHNPP0087`, confirm in live GA4 DebugView (especially after checking the pre-existing GTM Ads conversion trigger rule noted in Section 6).
