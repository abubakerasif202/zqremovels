# ZQ Removals Adelaide — Phase 3 Tracking Inventory

Date: 2026-12-24 (Australia/Adelaide)
Branch: `feat/zq-phase3-verified-ga4-gtm-migration`
Base production commit: `176b9fa161ad25ec6fa1c701079500d8e69cd4b9`

## 1. Authoritative Configuration Identifiers

| Resource | Identifier | Status |
| --- | --- | --- |
| New GA4 Account | `421886887` (`ZQ Removals Adelaide`) | Created |
| New GA4 Property | `571517034` (`ZQ Removals Adelaide - Website`) | Created (AU, AUD, `Australia/Adelaide`, 14-month retention) |
| New GA4 Web Stream | `16617950314` (`https://zqremovalsadelaide.com.au`) | Created |
| New GA4 Measurement ID | `G-887EXC1LVD` | Verified destination (clearance direct GA4 + GTM tag) |
| New GTM Account | `6440388753` | Created |
| New GTM Container | `GTM-N5B9KRS4` (numeric ID `329393264`, Workspace `2`) | Draft only; live Version 1 is Empty Container |
| Historical GA4 Measurement ID | `G-MNHNPP0087` | Preserved for rollback (`legacy` mode only) |
| Historical GTM Container ID | `GTM-WJGKPXFL` | Preserved for rollback (`legacy` mode only) |
| Historical Google Ads Customer | `684-819-0382` | Observed in Search Console only; NO `AW-` ID invented |
| Onboarding GTM Snippet ID | `GTM-M63JKBG7` | **FORBIDDEN** — blocked by code and tests |

## 2. Repository Search Inventory (Source Files)

Scan excluded `.git/`, `node_modules/`, `site-dist/`, `reports/`, `artifacts/`, `playwright-report/`, `test-results/`, `.astro/`, `.vercel/`, `.next/`, and `dist/`.

| Search Term | Active Runtime / Config Files | Tests & Tooling | Historical Docs / Future Platform |
| --- | --- | --- | --- |
| `G-MNHNPP0087` | `site-src/data/measurement-config.mjs` (legacy constant & exclusion guard) | `tests/eeat-audit.test.mjs`, `tests/phase3-measurement.spec.ts`, `tests/seo-v4-domination.test.mjs`, `tests/tracking-v2.test.mjs` | `docs/lead-tracking-recovery-2026-10-19.md`, `docs/seo/phase-14/*`, `docs/seo/phase-16/*`, `TODO_seo-auditor.md`, `TRACKING_V2.md` |
| `GTM-WJGKPXFL` | `site-src/data/measurement-config.mjs` (legacy constant & exclusion guard), `analytics.mjs` (rollback comment) | `tests/accepted-quote-contract.test.mjs`, `tests/ads-recovery-attribution.test.mjs`, `tests/eeat-audit.test.mjs`, `tests/phase14-quote-validation-error.test.mjs`, `tests/phase3-measurement.spec.ts`, `tests/seo-v4-domination.test.mjs`, `tests/tracking-v2.test.mjs` | `docs/ads-conversion-audit-2026-10-22.md`, `docs/gtm-public-container-*.json`, `migration/next-platform/app/layout.tsx` |
| `GTM-M63JKBG7` | `site-src/data/measurement-config.mjs` (`FORBIDDEN_GTM_IDS` blocklist) | `tests/eeat-audit.test.mjs`, `tests/phase3-measurement-unit.test.mjs`, `tests/phase3-measurement.spec.ts`, `tests/seo-v4-domination.test.mjs`, `tests/tracking-v2.test.mjs` | None |
| `G-887EXC1LVD` | `site-src/data/measurement-config.mjs` (`VERIFIED_GA4_MEASUREMENT_ID`) | `tests/clearance-analytics.test.mjs`, `tests/phase3-measurement.spec.ts` | None |
| `GTM-N5B9KRS4` | `site-src/data/measurement-config.mjs` (`VERIFIED_GTM_CONTAINER_ID`) | `tests/accepted-quote-contract.test.mjs`, `tests/ads-recovery-attribution.test.mjs`, `tests/clearance-analytics.test.mjs`, `tests/conversion-tracking.spec.ts`, `tests/eeat-audit.test.mjs`, `tests/ga-loader.test.mjs`, `tests/phase14-quote-validation-error.test.mjs`, `tests/phase3-measurement.spec.ts`, `tests/seo-v4-domination.test.mjs`, `tests/tracking-v2.test.mjs` | None |
| `gtag` | `src/layouts/Layout.astro`, `consent-manager.mjs`, `analytics.mjs`, `clearance-analytics.mjs`, `types/analytics.d.ts` | `scripts/verify-ads-conversion.mjs`, `tests/clearance-analytics.test.mjs`, `tests/clearance-quote-layout.test.mjs`, `tests/conversion-tracking.spec.ts`, `tests/eeat-audit.test.mjs`, `tests/phase16-conversion-optimisation.test.mjs`, `tests/phase3-measurement.spec.ts`, `tests/seo-v4-domination.test.mjs`, `tests/tracking-v2.test.mjs` | `docs/google-ads-conversion-tracking.md`, `migration/next-platform/app/production-consent.tsx` |
| `dataLayer` | `src/layouts/Layout.astro`, `consent-manager.mjs`, `analytics.mjs`, `site.js`, `types/analytics.d.ts` | `scripts/capture-conversion-requests.mjs`, `scripts/verify-ads-conversion.mjs`, plus analytics/clearance/conversion test suites | `docs/*`, `migration/next-platform/app/production-consent.tsx`, `migration/next-platform/tests/consent-production.fixture.ts` |
| `generate_lead` | `analytics.mjs`, `consent-manager.mjs` (withdrawal queue purge set) | `scripts/verify-ads-conversion.mjs`, `tests/accepted-quote-contract.test.mjs`, `tests/clearance-analytics.test.mjs`, `tests/clearance-quote-layout.test.mjs`, `tests/conversion-tracking.spec.ts`, `tests/eeat-audit.test.mjs`, `tests/lead-machine-v7.test.mjs`, `tests/phase-17a-journey.spec.ts`, `tests/phase16-conversion-optimisation.test.mjs`, `tests/phase3-measurement-unit.test.mjs`, `tests/phase3-measurement.spec.ts`, `tests/tracking-v2.test.mjs` | `docs/*`, `IMPLEMENTATION-ROADMAP.md`, `README.md`, `TRACKING_V2.md` |
| `zq_quote_submitted` | `analytics.mjs` (legacy mode ONLY), `consent-manager.mjs` (withdrawal queue purge set) | `scripts/capture-conversion-requests.mjs`, `scripts/verify-ads-conversion.mjs`, `tests/accepted-quote-contract.test.mjs`, `tests/clearance-analytics.test.mjs`, `tests/clearance-quote-layout.test.mjs`, `tests/conversion-tracking.spec.ts`, `tests/phase16-conversion-optimisation.test.mjs`, `tests/phase3-measurement.spec.ts` | `AGENTS.md`, `docs/*`, `README.md`, `SEO_*.md`, `migration/next-platform/tests/consent-production.fixture.ts` |
| `clearance_enquiry_accepted` | `clearance-analytics.mjs` | `tests/clearance-analytics.test.mjs`, `tests/phase3-measurement.spec.ts` | `docs/seo/phase-16/*` |
| `__loadGtag` | `src/layouts/Layout.astro` (legacy mode ONLY), `consent-manager.mjs` (legacy mode ONLY), `analytics.mjs` (legacy mode ONLY) | None | `migration/next-platform/app/production-consent.tsx` |
| `googletagmanager` | `src/layouts/Layout.astro`, `consent-manager.mjs`, `scripts/build-site.mjs` (`dns-prefetch` legacy mode ONLY), `vercel.json` (CSP) | `scripts/ads-readiness-performance.mjs`, `scripts/verify-ads-conversion.mjs`, analytics/SEO tests | `docs/gtm-public-container-*.json`, `migration/next-platform/app/production-consent.tsx`, `migration/next-platform/next.config.ts` |
| `google-analytics` | `vercel.json` (CSP) | `scripts/ads-readiness-performance.mjs`, `scripts/capture-conversion-requests.mjs`, `scripts/verify-ads-conversion.mjs`, `tests/clearance-analytics.test.mjs`, `tests/phase3-measurement.spec.ts`, `tests/seo-v7.test.mjs` | `migration/next-platform/next.config.ts` |
| `googleadservices` | `vercel.json` (CSP) | `scripts/ads-readiness-performance.mjs`, `scripts/capture-conversion-requests.mjs`, `scripts/verify-ads-conversion.mjs`, `tests/csp-ads-connect.test.mjs`, `tests/phase3-measurement.spec.ts` | `docs/*`, `migration/next-platform/next.config.ts` |
| `whatsapp` | `analytics.mjs` (no-op outside `legacy`), `consent-manager.mjs` (queue purge set), `site.js` (legacy-only listener) | `tests/conversion-tracking.spec.ts`, `tests/phase3-measurement.spec.ts`, `tests/tracking-v2.test.mjs` | `docs/*`, `IMPLEMENTATION-ROADMAP.md`, `SEO-STRATEGY.md`, `SEO_PHASE2_REMAINING.md` |

## 3. Existing Loaders, Destinations, Triggers and Risks

| Component | Division | Mode | Loader / Producer | Destination | Consent Gate | Duplicate Risk & Mitigation |
| --- | --- | --- | --- | --- | --- | --- |
| `src/layouts/Layout.astro` | Moving + Clearance | All except `disabled` | Inline `<head>` script | Sets `window.__zqMeasurementConfig`, all 4 consent defaults `denied`, restores analytics-only `update` in `verified_v3`/`isolated_test` | Always runs locally before external scripts | Never injects GTM, `gtag.js`, or Meta Pixel from `<head>`. `window.__analyticsConfig` and `__loadGtag` emitted ONLY in `legacy` mode. |
| `consent-manager.mjs` | Moving | `verified_v3` / `isolated_test` | Injects `gtm.js?id=<gtmId>` once, sanitizes `page_location`/`page_referrer`, pushes `zq_analytics_ready` once | `GTM-N5B9KRS4` (production) or isolated test GTM ID | Requires `choice.analytics === true`, `https://zqremovalsadelaide.com.au`, and `pageType === 'moving'` | Separate `__zqReadyEventEmittedOnce` and `__zqAnalyticsReadyPushed` flags prevent duplicate `zq_analytics_ready` or `page_view` after dirty-form withdrawal and re-grant. |
| `consent-manager.mjs` | Clearance | `verified_v3` / `isolated_test` | Injects `gtag/js?id=<gaId>` once, calls `gtag('config', gaId, { allow_google_signals: false, allow_ad_personalization_signals: false, send_page_view: true })` | `G-887EXC1LVD` (production) or isolated test GA4 ID | Requires `choice.analytics === true`, `https://zqremovalsadelaide.com.au`, and `pageType === 'clearance'` | Zero GTM, zero Ads, zero `site.js`. Full-document navigation resets runtime globals across moving/clearance boundaries. |
| `analytics.mjs` | Moving | `verified_v3` / `isolated_test` | `dataLayer.push` events after `zq_analytics_ready` | `GTM-N5B9KRS4` data layer only | Checks consent cookie state, `!__zqAnalyticsRevoked`, `__zqAnalyticsReadyPushed`, and runtime eligibility | No manual `page_view` and no history monkey-patching outside `legacy`. Resets optional keys (`lead_type`, `form_name`, `cta_location`, `service_name`) before every push. No `zq_quote_submitted` alias emitted outside `legacy`. |
| `site.js` | Moving | All moving | Delegates click, first-edit, validation-error, and Web3Forms acceptance callbacks to `analytics.mjs` | `analytics.mjs` | Pre-consent edits mark `dataset.zqDirty` only and are never replayed | Uses `CLEARANCE_ROUTE_PATHS` Set (never URL substring) for `clearance_cta_click`. Normalizes moving form name to `'quote_form'` outside `legacy`. Holds thank-you navigation 500ms only when analytics is granted and GTM load did not fail. |
| `clearance-quote.mjs` | Clearance | All clearance | Dispatches `zq:clearance-quote-start`, `zq:clearance-quote-error`, `zq:clearance-quote-accepted` (`detail: { operationId }`) | Internal DOM events only | Zero Google SDK, zero `dataLayer`, zero `gtag` imports | Keeps quote submission completely decoupled from optional analytics. |
| `clearance-analytics.mjs` | Clearance | `verified_v3` / `isolated_test` | Direct `gtag('event', ..., { send_to })` listener | `G-887EXC1LVD` (production) or isolated test GA4 ID | Re-checks consent cookie + `!__zqAnalyticsRevoked` + `__zqAnalyticsReadyPushed` at delivery time | Deduplicates accepted operations internally via UUIDv4 (`sessionStorage` + in-memory `Set`); never transmits `operationId`/`lead_id`/`submission_id`. Never emits `generate_lead`. |
| `migration/next-platform/` | Non-production future app | Not deployed | Contains legacy `GTM-WJGKPXFL` / `__loadGtag` references | Not live | Not applicable | Out of Phase 3 scope; documented for future platform parity. |
| `whatsapp_click` | Moving | `legacy` only | No verified WhatsApp link exists in `site-src/` or `src/` | None in `verified_v3` | Disabled outside `legacy` | Prevents ungrounded trigger drift. |

## 4. Historical Asset Preservation

- Historical GA4 (`G-MNHNPP0087`) and GTM (`GTM-WJGKPXFL`) remain completely untouched and preserved as the default rollback path (`ZQ_MEASUREMENT_MODE=legacy`, which is the active default when `VERCEL=1` and `VERCEL_ENV=production` without explicit override).
- No historical Ads customer (`684-819-0382`) was modified or used as a conversion destination.
- `GTM-M63JKBG7` is never installed and is explicitly rejected by runtime and unit validation.
