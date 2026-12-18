# Phase 14A: event specification

Transport: **GA** = gtag straight to GA4 (needs analytics consent). **DL** = dataLayer push for GTM (needs analytics or advertising consent). Source: `analytics.mjs`, `site.js`. "Reaches GA4" is from the 28-day GA4 report in ga4-conversion-audit.md.

| Event | Trigger | Transport | Parameters (no PII) | Consent | Reaches GA4 | Test evidence |
|---|---|---|---|---|---|---|
| `page_view` | Load and history changes | DL + GA when no GTM | `page_path` (no query) | analytics or ads | Yes | tracking-v2, Playwright history test |
| `phone_click` | Click on the business `tel:` link | DL + GA | `contact_method`, `link_location`, `page_path` | analytics (GA), either (DL) | Yes (1 in 28 days) | Playwright "phone and email clicks..." |
| `email_click` | Click on a `mailto:` link | DL + GA | `category`, `label`, `location` | analytics | No events seen (low volume) | same test |
| `whatsapp_click` | Click on a WhatsApp link | DL | `contact_method`, `link_location`, `page_path` | either | N/A: site has no WhatsApp links | n/a |
| `quote_click` / `quote_cta_click` | Click on a quote or contact CTA | DL | `category`, `label`, `location` | either | No | tracking-v2 (`quote_click`), lead-machine-v7 (`quote_cta_click`) |
| `sticky_cta_click` | Sticky mobile CTA | DL | `category`, `label`, `location` | either | No | tracking-v2 |
| `service_cta_click`, `suburb_cta_click`, `price_page_cta_click` | Quote CTA on service, suburb or price pages | DL | `service_name` / `suburb_name` / `page_path` | either | No | tracking-v2 (service), lead-machine-v7 and door2door-outrank-system (all three) |
| `quote_form_start`, `form_start`, `zq_quote_form_start` | First focus in a quote form (once per page per form per session) | DL | `form_name` | either | No (GA4 `form_start` is Enhanced Measurement) | tracking-v2 (`form_start`), lead-machine-v7 (`quote_form_start`) |
| `zq_quote_form_view` | Quote form scrolls into view | DL | `form_name` | either | No | ads-recovery-attribution |
| **`zq_quote_validation_error`** (new) | Browser rejects a quote form field on submit; first field per attempt | DL | `form_name`, `reason` = field name or `unknown` | either | No (DL only) | `tests/phase14-quote-validation-error.test.mjs` (3), Playwright "a rejected quote submit..." |
| `quote_form_submit` | Submit attempt | DL | `form_name` | either | No | lead-machine-v7; accepted-quote-contract asserts it never produces `zq_quote_submitted` |
| `zq_quote_submission_error` | Web3Forms rejected or unavailable | DL | `form_name`, `reason` | either | No | Playwright failure scenarios |
| `zq_quote_estimate_transfer`, `zq_quote_inventory_attached` | Calculator estimate or inventory passed into the quote | DL | `form_name` | either | No | phase-17a-journey.spec.ts |
| `zq_quote_submitted` | Provider-confirmed acceptance only (`success: true`) | DL | `form_name=quote_form`, `submission_status=accepted`, `submission_id` (UUIDv4), `lead_id`, `source_form` | either | Ads only | accepted-quote-contract, Playwright |
| `generate_lead` | Same acceptance, one per accepted submission | DL (GA4 via PR #162, not yet merged) | `lead_type=removal_quote`, `form_name`, `lead_id`, `submission_status`, `submission_id` | either (GA4 needs analytics) | **No, pending PR #162** | accepted-quote-contract, Playwright |
| `mobile_menu_open`, `outbound_click` | Menu open; off-site link | DL | `category`, `label` (`url` without query) | either | No (GA4 `click` is Enhanced Measurement) | tracking-v2 |

## Rules the implementation already enforces

- A click, a submit attempt or a thank-you page visit is never a conversion. Only a provider-confirmed acceptance emits `zq_quote_submitted` / `generate_lead`, once per UUID (in-memory set plus sessionStorage).
- An enquiry is not a confirmed booking; no event is named or valued as one.
- Accepted-event keys are cleared after GTM processes them so later pushes cannot inherit them. Any new key added to an accepted event must be added to `clearAcceptedQuoteKeys`.
- Attribution query values stay out of events (they can carry PII); they travel in the enquiry payload only.

## Not covered (needs owner evidence)

Clearance enquiries (house, property, deceased estate, pricing page) have no consent banner and no analytics. Blocked by the `consentedAnalytics` gate; see ga4-conversion-audit.md section 5 and draft PR #165.
