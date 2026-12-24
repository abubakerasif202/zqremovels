# ZQ Removals Adelaide — GTM Trigger Configuration Handoff

Date: 2026-12-24 (Australia/Adelaide)
Target GTM Account: `6440388753`
Target GTM Container: `GTM-N5B9KRS4` (numeric ID `329393264`, Workspace ID `2`)
Target GA4 Measurement ID: `G-887EXC1LVD` (Property `571517034`, Stream `16617950314`)
Status: **Ready for Chrome GPT operator configuration in Workspace 2. Do NOT publish until preview validation passes and owner approves production cutover.**

## 1. Hard Rules (Do Not Violate)

1. **DO NOT** install `GTM-M63JKBG7` anywhere (website or GTM).
2. **DO NOT** install `GTM-WJGKPXFL` alongside `GTM-N5B9KRS4`.
3. **DO NOT** use `Initialization - All Pages` or `All Pages` on the Google Tag configuration or any event tag.
4. **DO NOT** fire any GTM tags on clearance templates (clearance uses direct GA4 `G-887EXC1LVD` outside GTM).
5. **DO NOT** create any `AW-` Google Ads conversion tags, remarketing tags, or Meta Pixel tags.
6. **DO NOT** invent or pass `submission_id`, `lead_id`, or `whatsapp_click` tags/triggers (no WhatsApp CTA exists in production).
7. **DO NOT** configure `zq_quote_submitted` as a second lead trigger (not emitted in `verified_v3`).
8. **DO NOT** switch production Vercel env `ZQ_MEASUREMENT_MODE=verified_v3` until Workspace 2 is configured, tested in Tag Assistant + DebugView, and published.

## 2. Required Data Layer Variables

Six variables already exist in Workspace 2. Add **one new variable**:

| Variable Name in GTM | Type | Data Layer Variable Name | Status |
| --- | --- | --- | --- |
| `DLV | Lead Type` | Data Layer Variable (v2) | `lead_type` | Existing draft |
| `DLV | Service Category` | Data Layer Variable (v2) | `service_category` | Existing draft |
| `DLV | Form Name` | Data Layer Variable (v2) | `form_name` | Existing draft |
| `DLV | CTA Location` | Data Layer Variable (v2) | `cta_location` | Existing draft |
| `DLV | Page Type` | Data Layer Variable (v2) | `page_type` | Existing draft |
| `DLV | Service Name` | Data Layer Variable (v2) | `service_name` | Existing draft |
| **`DLV | Analytics Allowed`** | **Data Layer Variable (v2)** | **`analytics_allowed`** | **NEW — MUST ADD** |

Also enable the built-in variable **`Page Hostname`** (if not already enabled).

Note on boolean matching: The website pushes actual boolean `true` (`analytics_allowed: true`). In GTM Custom Event trigger conditions, verify how `DLV | Analytics Allowed` evaluates — use `equals true` and confirm in Tag Assistant that `analytics_allowed` shows boolean `true` and matches the condition cleanly.

## 3. Common Moving Trigger Condition Block

Apply **all five** conditions on **every** moving GTM trigger below:

1. `Page Hostname` `equals` `zqremovalsadelaide.com.au`
2. `DLV | Analytics Allowed` `equals` `true`
3. `DLV | Page Type` `equals` `moving`
4. `DLV | Service Category` `equals` `removals`
5. Custom Event name matches the exact event name in Section 4 (regex matching OFF).

### Additional Consent Settings (on every tag)
Under **Advanced Settings -> Consent Settings**:
- Select **Require additional consent for tag to fire**
- Add: **`analytics_storage`**

Ensure built-in consent checks remain active and advertising consent (`ad_storage`, `ad_user_data`, `ad_personalization`) is never requested by these tags.

## 4. Triggers to Create in Workspace 2

### A. Existing 6 Draft Tags — Wire These Exact Triggers

| Draft Tag Name | Custom Event Name | Extra Trigger Conditions (in addition to Section 3) | Event Parameters Mapped to GA4 |
| --- | --- | --- | --- |
| GA4 Configuration (`G-887EXC1LVD`) | `zq_analytics_ready` | None (fires once per document) | Set Tag Firing Options to **Once per page**. Keep `send_page_view` enabled (default `true`) so this emits the **single** initial `page_view`. User-provided data OFF. |
| Moving Lead (`generate_lead`) | `generate_lead` | `DLV | Lead Type` `equals` `moving` AND `DLV | Form Name` `equals` `quote_form` | `lead_type` = `{{DLV | Lead Type}}`, `form_name` = `{{DLV | Form Name}}`, `service_category` = `{{DLV | Service Category}}`, `page_type` = `{{DLV | Page Type}}` |
| Phone Click (`phone_click`) | `phone_click` | None | `cta_location` = `{{DLV | CTA Location}}`, `page_type` = `{{DLV | Page Type}}`, `service_category` = `{{DLV | Service Category}}` |
| Email Click (`email_click`) | `email_click` | None | `cta_location` = `{{DLV | CTA Location}}`, `page_type` = `{{DLV | Page Type}}`, `service_category` = `{{DLV | Service Category}}` |
| Quote CTA (`quote_cta_click`) | `quote_cta_click` | None | `cta_location` = `{{DLV | CTA Location}}`, `page_type` = `{{DLV | Page Type}}`, `service_category` = `{{DLV | Service Category}}`, `service_name` = `{{DLV | Service Name}}` |
| Quote Started (`moving_quote_start`) | `moving_quote_start` | None | `form_name` = `{{DLV | Form Name}}`, `cta_location` = `{{DLV | CTA Location}}`, `page_type` = `{{DLV | Page Type}}`, `service_category` = `{{DLV | Service Category}}` |

### B. 4 Missing Approved Secondary Moving Tags — Create & Wire

| New Tag Name | Tag Type | Measurement ID | Custom Event Name | Event Parameters Mapped to GA4 |
| --- | --- | --- | --- | --- |
| `GA4 | Moving Quote Error` | Google Analytics: GA4 Event | `G-887EXC1LVD` | `moving_quote_error` | `form_name` = `{{DLV | Form Name}}`, `cta_location` = `{{DLV | CTA Location}}`, `page_type` = `{{DLV | Page Type}}`, `service_category` = `{{DLV | Service Category}}` |
| `GA4 | Pricing View` | Google Analytics: GA4 Event | `G-887EXC1LVD` | `pricing_view` | `page_type` = `{{DLV | Page Type}}`, `service_category` = `{{DLV | Service Category}}` |
| `GA4 | Service View` | Google Analytics: GA4 Event | `G-887EXC1LVD` | `service_view` | `service_name` = `{{DLV | Service Name}}`, `page_type` = `{{DLV | Page Type}}`, `service_category` = `{{DLV | Service Category}}` |
| `GA4 | Clearance CTA Click` | Google Analytics: GA4 Event | `G-887EXC1LVD` | `clearance_cta_click` | `cta_location` = `{{DLV | CTA Location}}`, `page_type` = `{{DLV | Page Type}}`, `service_category` = `{{DLV | Service Category}}` |

All 4 new tags must use:
- Exact Section 3 trigger conditions (`Page Hostname`, `DLV | Analytics Allowed = true`, `DLV | Page Type = moving`, `DLV | Service Category = removals`).
- Additional Consent: `analytics_storage`.

## 5. Tag Sequencing

On every GA4 Event tag (both Section 4A and Section 4B — all 9 event tags):
1. Open **Advanced Settings -> Tag Sequencing**.
2. Check **Fire a tag before [this tag] fires**.
3. Setup Tag: select the **GA4 Configuration (`G-887EXC1LVD`)** Google Tag.
4. Check **Don't fire [this tag] if [GA4 Configuration] fails or is paused**.

This guarantees `G-887EXC1LVD` is initialized exactly once on `zq_analytics_ready` before any dependent event fires, without double-initializing (`Once per page` prevents repeat setup firing).

## 6. Enhanced Measurement & Query String Note

- Confirm GA4 stream `16617950314` keeps automated form interaction tracking **OFF**, video engagement **OFF**, site search **OFF**, Signals **OFF**, user-provided data **OFF**, and advertising personalisation **0 of 307 regions**.
- Note: website `sanitizeMeasurementUrl` strips fragments and all query parameters except safe UTMs (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`). This intentionally strips `gclid`/`gbraid`/`wbraid` until a separate Google Ads approval authorizes auto-tagging.
- Check outbound click and file download events in Tag Assistant/DebugView to confirm zero sensitive query strings or private links appear.

## 7. Explicit Clearance Division Exclusion

Clearance templates **never load `GTM-N5B9KRS4`**. They load direct GA4 `G-887EXC1LVD` via `/consent-manager.mjs` and `/clearance-analytics.mjs`. Do NOT create any clearance tags or triggers (`clearance_enquiry_accepted`, `clearance_quote_start`, `clearance_quote_error`) inside GTM.

## 8. Proposed Container Version Description (When Approved)

When all preview/Tag Assistant checks pass and the owner approves publication:

> ZQ moving analytics with consent checks, accepted Web3Forms leads and interaction reporting. Clearance remains direct GA4 only.
