# ZQ Removals Adelaide — Chrome Final Tracking Validation Handoff

Date: 2026-12-24 (Australia/Adelaide)
Repository: `https://github.com/abubakerasif202/zqremovels`
Branch: `feat/zq-phase3-verified-ga4-gtm-migration`
Base Production Commit: `176b9fa161ad25ec6fa1c701079500d8e69cd4b9` (106 canonical indexable URLs)
Draft PR URL: *(pending PR creation — will be updated immediately after opening Draft PR)*
Verified Preview URL: `https://zq-rgbplmdhj-abubakerasif202s-projects.vercel.app` (Deployment `dpl_FXho7yz3Pm1kGfub2KzcmRtdRxEo`, Vercel project `zq` / `prj_6vIhorJ04HTaDOn6oOSHNsezQ4Oh`, `environment: preview`, `deploymentProtection: ["vercel_authentication"]`)

**IMPORTANT STATUS:** End-to-end production tracking is **NOT operational yet**. Production (`VERCEL_ENV=production`) defaults to `legacy` (`GTM-WJGKPXFL`) until the remote GTM Workspace 2 is configured, tested in Tag Assistant + DebugView, published, and `ZQ_MEASUREMENT_MODE=verified_v3` is explicitly enabled and deployed.

## 1. Confirmed Google Identifiers

| Resource | ID | Status |
| --- | --- | --- |
| GA4 Account | `421886887` (`ZQ Removals Adelaide`) | Created |
| GA4 Property | `571517034` (`ZQ Removals Adelaide - Website`) | Created (AU, AUD, `Australia/Adelaide`, 14-month retention) |
| GA4 Web Stream | `16617950314` (`https://zqremovalsadelaide.com.au`) | Created |
| GA4 Measurement ID | `G-887EXC1LVD` | Verified destination |
| GTM Account | `6440388753` | Created |
| GTM Container | `GTM-N5B9KRS4` (numeric ID `329393264`, Workspace `2`) | Draft only; live v1 is Empty Container |
| Historical GA4 / GTM | `G-MNHNPP0087` / `GTM-WJGKPXFL` | Preserved for rollback (`legacy` default) |
| Forbidden Onboarding ID | `GTM-M63JKBG7` | **NEVER install** |
| Historical Ads Customer | `684-819-0382` | Pending owner review; NO `AW-` ID invented |

## 2. Exact GTM Workspace 2 Changes Required (See `ZQ_GTM_TRIGGER_CONFIGURATION.md`)

1. **Add 1 new Data Layer Variable**:
   - Name: `DLV | Analytics Allowed`
   - Type: Data Layer Variable (v2)
   - Data Layer Variable Name: `analytics_allowed`
   - Enable built-in variable `Page Hostname`.
2. **Apply common conditions on every moving trigger**:
   - `Page Hostname` `equals` `zqremovalsadelaide.com.au`
   - `DLV | Analytics Allowed` `equals` `true`
   - `DLV | Page Type` `equals` `moving`
   - `DLV | Service Category` `equals` `removals`
   - Exact Custom Event name (regex OFF).
   - Tag Additional Consent: require `analytics_storage`.
3. **Wire all 6 existing draft tags**:
   - GA4 Configuration (`G-887EXC1LVD`): Custom Event = `zq_analytics_ready` (**Once per page**; NEVER `Initialization - All Pages`; `send_page_view` ON; user-provided data OFF).
   - Moving Lead: Custom Event = `generate_lead` + extra checks `DLV | Lead Type = moving` AND `DLV | Form Name = quote_form`.
   - Phone Click: `phone_click`
   - Email Click: `email_click`
   - Quote CTA: `quote_cta_click`
   - Quote Started: `moving_quote_start`
4. **Create and wire 4 missing approved secondary moving tags** (`G-887EXC1LVD`, same trigger block + `analytics_storage` Additional Consent):
   - `GA4 | Moving Quote Error` (`moving_quote_error`)
   - `GA4 | Pricing View` (`pricing_view`)
   - `GA4 | Service View` (`service_view`)
   - `GA4 | Clearance CTA Click` (`clearance_cta_click`)
5. **Tag Sequencing on all 9 GA4 Event tags**:
   - Fire **GA4 Configuration (`G-887EXC1LVD`)** as Setup Tag before each event tag.
   - Check **Don't fire [this tag] if [GA4 Configuration] fails or is paused**.
6. **Confirm exclusions**:
   - Zero clearance tags in GTM (clearance uses direct GA4 `G-887EXC1LVD` outside GTM).
   - Zero `whatsapp_click`, zero `zq_quote_submitted`, zero `AW-` Ads tags, zero Meta Pixel tags, zero `GTM-M63JKBG7`.

## 3. Verified Event Payloads

```js
// Moving readiness (once per document after analytics consent)
{
  event: 'zq_analytics_ready',
  analytics_allowed: true,
  page_type: 'moving',
  service_category: 'removals'
}

// Moving accepted conversion (HTTP 2xx && result.success === true only; exact 6 keys)
{
  event: 'generate_lead',
  analytics_allowed: true,
  page_type: 'moving',
  lead_type: 'moving',
  form_name: 'quote_form',
  service_category: 'removals'
}

// Clearance accepted conversion (direct GA4 only, outside GTM)
gtag('event', 'clearance_enquiry_accepted', {
  send_to: 'G-887EXC1LVD',
  lead_type: 'clearance',
  service_category: 'property_clearance'
});
```

Approved secondary parameters:
- `cta_location`: strictly `header`, `body`, `form`, or `footer`.
- `service_name`: fixed slug from `MOVING_SERVICE_REGISTRY` or `CLEARANCE_ROUTE_REGISTRY`.
- `form_name`: `quote_form` (moving) or `clearance_quote` (clearance).
- No `submission_id`, `lead_id`, phone numbers, emails, names, addresses, notes, photo links, or form values.

## 4. Tag Assistant & DebugView Testing Instructions

### Note on Preview Hostname Protection
The verified preview URL (`https://zq-rgbplmdhj-abubakerasif202s-projects.vercel.app`) intentionally enforces `productionOnly: true` and `allowedHostnames: ["zqremovalsadelaide.com.au"]`. Therefore, ordinary preview browsing **will NOT fire `GTM-N5B9KRS4` or send test traffic into production GA4 `G-887EXC1LVD`**.

To validate tags manually before production cutover:
1. **Isolated test build check (recommended for pre-cutover rehearsal)**:
   - Temporarily deploy or serve locally with `ZQ_MEASUREMENT_MODE=isolated_test`, `ZQ_TEST_GTM_ID=<non-production GTM>`, `ZQ_TEST_GA4_ID=<non-production GA4>`, and `ZQ_MEASUREMENT_ALLOWED_HOSTS=127.0.0.1,localhost,<test-host>`.
   - Verify `GTM-N5B9KRS4`, `G-887EXC1LVD`, `GTM-WJGKPXFL`, `G-MNHNPP0087`, and `GTM-M63JKBG7` are completely rejected in `isolated_test`.
2. **Tag Assistant preview against `GTM-N5B9KRS4` Workspace 2** (during approved cutover window only, or with local host override):
   - Launch GTM Preview on Workspace 2 (`https://tagmanager.google.com/#/container/accounts/6440388753/containers/329393264/workspaces/2`).
   - Check initial load **before consent**: 0 GTM requests, 0 GA4 requests, all 4 consent defaults `denied`.
   - Click **Accept analytics**: verify `gtm.js?id=GTM-N5B9KRS4` loads once, `ad_storage`/`ad_user_data`/`ad_personalization` remain `denied`, `zq_analytics_ready` fires once, and **exactly 1** `page_view` arrives in GA4 DebugView.
   - Check **Reject optional**: 0 requests.
   - Check **Privacy choices** withdrawal: `_ga`, `_ga_887EXC1LVD`, `_gcl_*` removed, clean reload on clean form.
   - Check moving `phone_click`, `email_click`, `quote_cta_click`, `moving_quote_start`, `moving_quote_error`, `pricing_view`, `service_view`, and `clearance_cta_click`.
   - Navigate moving -> clearance: verify full page load, `gtag/js?id=G-887EXC1LVD` only, zero GTM tags, `allow_google_signals: false`, `allow_ad_personalization_signals: false`.
   - Verify outbound clicks and file downloads carry no sensitive parameters.
   - **Disable DebugView / debug mode for general traffic** once validation passes.

## 5. Approved Production Cutover Sequence

Execute ONLY after owner approval and passing Tag Assistant + DebugView checks:
1. Publish GTM Workspace 2 (`GTM-N5B9KRS4`) with version description:
   > ZQ moving analytics with consent checks, accepted Web3Forms leads and interaction reporting. Clearance remains direct GA4 only.
2. Confirm published GTM version is active (no longer Version 1 Empty Container).
3. Merge the reviewed PR to `main` (production deploy stays on `legacy` default automatically).
4. In Vercel project `zq` (`prj_6vIhorJ04HTaDOn6oOSHNsezQ4Oh`) -> **Settings -> Environment Variables** (Production), set:
   - `ZQ_MEASUREMENT_MODE` = `verified_v3`
5. Redeploy Production on Vercel.
6. Verify live production HTML on `https://zqremovalsadelaide.com.au/`:
   - Moving pages emit `"mode":"verified_v3"`, `GTM-N5B9KRS4`, zero `GTM-WJGKPXFL`, zero `G-MNHNPP0087`, zero `GTM-M63JKBG7`.
   - Clearance pages emit `"mode":"verified_v3"`, `G-887EXC1LVD`, zero GTM, zero `/site.js`.
7. Confirm live GA4 DebugView / Realtime receives **exactly 1** `page_view` per consented navigation and zero PII. Compare anonymous accepted enquiry counts against consented GA4 key events after launch (do not upload customer data).

## 6. Rollback Instructions

- **Fast website rollback**: Set Vercel Production `ZQ_MEASUREMENT_MODE=legacy` (or delete the env var) and redeploy. Restores `GTM-WJGKPXFL` and disables clearance tracking in 1-2 minutes.
- **Emergency kill switch**: Set `ZQ_MEASUREMENT_MODE=disabled` and redeploy.
- **GTM rollback**: Republish the prior known-good version (or Version 1 Empty Container) inside `GTM-N5B9KRS4`.
- See `reports/ZQ_PHASE3_ROLLBACK_PLAN.md` for full details.

## 7. Remaining Account Dependencies (Owner Action Required)

1. **Historical Google Ads account `684-819-0382`**: Sign in with an authorised administrator to inspect account status, restrictions, billing, conversions, and existing campaigns before opening any new Ads advertiser account. Do not invent an `AW-` ID or import conversions yet. Note: `sanitizeMeasurementUrl` currently strips `gclid`/`gbraid`/`wbraid` until separate Ads auto-tagging approval.
2. **Search Console -> GA4 link**: A verified Search Console owner with GA4 edit access must link `sc-domain:zqremovalsadelaide.com.au` to stream `16617950314`.
3. **Google Business Profile verification**: Verification is processing (up to 5 days). Keep residential street address hidden. Do not link location assets until verified and publicly previewed.
4. **Historical GA4 `G-MNHNPP0087` and GTM `GTM-WJGKPXFL` recovery**: Locate the original administrator to preserve historical reporting access. Do not delete or modify historical resources.
