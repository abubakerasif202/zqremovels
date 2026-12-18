# Phase 14A: GA4 conversion tracking audit

Date: 2026-12-19. Base: main a9e42b6. Production verified unchanged (see baseline.md).

## 1. Configuration (verified)

| Item | Finding | Evidence |
|---|---|---|
| GA4 measurement ID | `G-MNHNPP0087`, property `535181314`, stream default URI `https://zqremovals.au/` (legacy domain name on the stream) | GA Admin API (`ga_list_data_streams`); live `window.__analyticsConfig` on `/contact-us/` |
| GTM container | `GTM-WJGKPXFL`, hard-coded in `src/layouts/Layout.astro` | Source and live HTML |
| Meta Pixel | Not configured (no `metaPixelId` in the live config) | Live `window.__analyticsConfig` |
| Script loading | One GTM loader (existing Playwright test "one GTM loader..." passes). gtag.js loads separately, only after analytics consent, about 3.5 s after GTM | `consent-manager.mjs`, `Layout.astro`, Playwright 56/56 |
| Consent | Defaults all denied; saved choice read from cookie `zq_consent_v1`; updates pushed as `gtag` arguments objects; revoke deletes `_ga*` and `_gcl_*` cookies | `Layout.astro`, `consent-manager.mjs`, Playwright consent tests pass |
| WhatsApp | Site has zero `wa.me`/WhatsApp links, so there is nothing to track (not a gap). `trackWhatsAppClick` exists and is GTM-only | Live `/contact-us/` scan |

## 2. What GA4 actually receives (28 complete days, 21 Nov to 18 Dec 2026)

| Event | Count | Users |
|---|---|---|
| page_view | 299 | 50 |
| user_engagement | 133 | 22 |
| session_start | 130 | 50 |
| scroll | 44 | 9 |
| first_visit | 43 | 43 |
| form_start | 8 | 5 |
| click | 4 | 3 |
| phone_click | 1 | 1 |

Key events configured on the property: `close_convert_lead`, `qualify_lead`, `purchase`. **`generate_lead` is not a key event and has not been received.** No quote-related key event exists.

Reading of the data:

- `scroll`, `click`, `form_start`, `user_engagement`, `page_view` are consistent with GA4 Enhanced Measurement. The `form_start` in GA4 is very likely GA4's automatic form-interaction event, not the site's `quote_form_start`/`form_start` dataLayer push.
- Only `phone_click` is sent by the site straight to GA4 (`sendContactToGa`). It is the only custom site event in GA4.
- `quote_click`, `quote_cta_click`, `email_click`, `service_cta_click`, `suburb_cta_click`, `price_page_cta_click`, `sticky_cta_click`, `mobile_menu_open`, `outbound_click` and the `zq_quote_*` diagnostics are absent from GA4. They are pushed to the dataLayer only, and the GTM container has no GA4 tag for them.
- Volume is small (about 50 consenting users in 28 days), so absence of a rare event is weak evidence on its own. The structural reason above is the stronger one.
- Not verified: the GTM container's tag list. `gtm.js` was fetched but its tag definitions are not readable by plain matching. PR #162 reports the container holds only a Conversion Linker and one Google Ads conversion tag; the GA4 data is consistent with that, but it was not independently confirmed here.

## 3. Findings

| # | Finding | Severity | Action |
|---|---|---|---|
| F1 | Accepted quote enquiries never reach GA4 (`generate_lead` absent) | High | Already fixed in open PR #162. Do not merge until the owner sets any Ads import of GA4 `generate_lead` to Secondary (Ads does not dedupe across actions). Phase 14 does not duplicate it. |
| F2 | Clearance pages (house, property, estate, pricing) load no consent banner, no GTM, no GA4 | High (growth blind spot) | **Blocked on owner evidence, deliberately.** `lib/clearance/activation.server.mjs` lists `analytics` as needing `consentedAnalytics` ("No approved consent-gated clearance event destination or verified PII-free tracking"). Draft PR #165 prepares the contract, unbound. See section 5. |
| F3 | `zq_quote_validation_error` was allow-listed but nothing emitted it | Medium | **Fixed in this branch**: field-name-only event, consent-gated, with unit and browser tests. |
| F4 | Pairs of near-identical dataLayer pushes: `quote_click` + `quote_cta_click`; `form_start` + `quote_form_start` (+ `zq_quote_form_start`) | Low today | Not removed. No GA4 tag consumes them, so there is no double count now, but a GTM trigger or Ads rule might depend on either name. Revisit only with a GTM container export. If a GA4 event tag is ever added in GTM, map exactly one name per pair. |
| F5 | `generate_lead` carries `lead_type: "removal_quote"` for every form; no service segmentation (house/office/same-day) in the event | Low | Not changed. Page path already segments in GA4 reports, and the accepted-event contract in AGENTS.md must not change. If a param is added later it must also be cleared in `clearAcceptedQuoteKeys`. |
| F6 | Pricing calculator: no "calculator used" event; only `zq_quote_estimate_transfer` and `zq_quote_inventory_attached` when an estimate reaches the quote form | Low | Open. Transfer events (GTM only) cover the high-intent step. A separate engagement event is not added in this pass. |
| F7 | A submit before gtag.js loads (about 3.5 s) can lose the GA4 `generate_lead` once PR #162 ships | Low | Known limitation recorded in PR #162. Ads path unaffected. |
| F8 | GA4 stream still carries the legacy `zqremovals.au` default URI | Info | Cosmetic, owner-side in GA Admin. |

## 4. Consent and PII checks

- Existing Playwright coverage (all passing in this run: 56/56 across Desktop 1440 and Mobile 360): default-denied consent, accept all, reject optional, partial grants, revoke, cookie removal, no accepted event without a Web3Forms `success: true`, no conversion for 4xx/5xx/malformed/network failure, direct thank-you visits, duplicate-submit window, one conversion ID per accepted submission.
- The accepted-event test asserts that email, phone and name never appear in dataLayer pushes. The new validation-error event sends the field name only; free text is reduced to `unknown`.
- Declined and withdrawn consent: dataLayer pushes and gtag events are suppressed (`optionalTrackingAllowed` / `analyticsAllowed`); the new test confirms no validation event before consent.

## 5. Clearance tracking: why nothing was enabled

Setting `ZQ_CLEARANCE_ANALYTICS=1`, or adding tags to the `clearance` layout, is unsafe here. `clearanceReadiness` returns `ready: false` when a capability is requested with unmet blockers, and `clearanceBuildMode` then returns `off` in production, which would remove the live clearance pages. The correct route is: owner supplies evidence for `consentedAnalytics` (consent banner on clearance pages, GA4 destination verified, no PII), then PR #165 is finished and the evidence flag is flipped in `approvedClearanceRelease`.

Until then, clearance enquiry volume is visible only in Web3Forms/ops email and Search Console, not GA4.

## 6. Verification evidence

- `node --test tests/phase14-quote-validation-error.test.mjs`: 3 pass (RED before the change: missing export).
- `npx playwright test tests/conversion-tracking.spec.ts --project="Desktop Chrome (1440px)" --project="Mobile Chrome (360px)"`: 56 pass, including the new "a rejected quote submit reports one field name with consent and nothing without it".
- GA4 event counts: `ga_run_report` on property 535181314.
