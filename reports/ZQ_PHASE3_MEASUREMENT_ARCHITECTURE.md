# ZQ Removals Adelaide — Phase 3 Measurement Architecture

Date: 2026-12-24 (Australia/Adelaide)
Status: Implemented in branch `feat/zq-phase3-verified-ga4-gtm-migration` — **NOT active in production** (`VERCEL_ENV=production` defaults to `legacy` until remote GTM Workspace 2 is configured, published, and explicitly cut over).

## 1. Central Source of Truth

All build-time and browser-time measurement rules reside in one pure ES module with zero Node-only imports:

- [site-src/data/measurement-config.mjs](file:///C:/Users/abuba/zqremovels-worktrees/zq-phase3-verified-ga4-gtm-migration/site-src/data/measurement-config.mjs)

Consumed by:
- `scripts/build-site.mjs` (enforces explicit clearance classification, hashes measurement files into `assetVersion`, gates `dns-prefetch`, bundles `analytics.mjs`, `consent-manager.mjs`, and `clearance-analytics.mjs` via `esbuild` with `.mjs` output)
- `src/pages/[...slug].astro` and `src/pages/book-consultation.astro` (compute page-level config via `resolvePageMeasurementConfig(page, process.env)`)
- `src/layouts/Layout.astro` (injects compact frozen `window.__zqMeasurementConfig`, consent defaults, banner markup, and division-specific module scripts)
- `consent-manager.mjs`, `analytics.mjs`, `clearance-analytics.mjs`, and `site.js`

## 2. Measurement Modes

`resolveMeasurementMode(env)` supports exactly four modes. Any unrecognized non-empty value fails closed to `disabled`.

| Mode | Trigger | Moving Destination | Clearance Destination | Legacy / Ads / Meta | Production Default |
| --- | --- | --- | --- | --- | --- |
| `legacy` | `ZQ_MEASUREMENT_MODE=legacy` OR (`VERCEL=1 && VERCEL_ENV=production` with unset mode) | `GTM-WJGKPXFL` (+ optional `VITE_GA_MEASUREMENT_ID` / Meta Pixel) | Disabled (`none`) | Preserved for rollback | **Yes** (protects live site from empty `GTM-N5B9KRS4` v1) |
| `verified_v3` | `ZQ_MEASUREMENT_MODE=verified_v3` (or non-Vercel-production local builds) | `GTM-N5B9KRS4` only | Direct GA4 `G-887EXC1LVD` only | **Blocked** | No (explicit cutover flag) |
| `isolated_test` | `ZQ_MEASUREMENT_MODE=isolated_test` with non-production test IDs | `ZQ_TEST_GTM_ID` (default `GTM-TEST0001`) | `ZQ_TEST_GA4_ID` (default `G-TEST000001`) | **Blocked** | No (blocks production IDs & production hostname) |
| `disabled` | `ZQ_MEASUREMENT_MODE=disabled` or unknown value | None | None | **Blocked** | No |

### Exclusivity & Fail-Closed Guarantees

1. Only one mode and one destination exist per document.
2. `verified_v3` requires `location.protocol === 'https:'` AND exact `location.hostname === 'zqremovalsadelaide.com.au'`. Ordinary Vercel preview URLs (`*.vercel.app`) automatically fail closed and send zero production requests.
3. `isolated_test` explicitly rejects `G-887EXC1LVD`, `GTM-N5B9KRS4`, `G-MNHNPP0087`, `GTM-WJGKPXFL`, `GTM-M63JKBG7`, and `zqremovalsadelaide.com.au`.
4. `GTM-M63JKBG7` is hard-blocked across all modes via `FORBIDDEN_GTM_IDS`.
5. Missing or corrupted `window.__zqMeasurementConfig` (without `legacy` `__analyticsConfig`) resolves to `disabled` and emits zero requests.

## 3. Explicit Template Classification (No URL Substring Matching)

`classifyPageTemplate(page)` classifies routes strictly by `page.layout` and normalized `page.output`:

- **Moving (`pageType: 'moving'`, `serviceCategory: 'removals'`)**: `layout === 'standard'` or `layout === 'bare'`, excluding `redirect` and `404.html`/`404/index.html`. Roles: `home`, `service`, `pricing`, `contact`, `hub`, `guide`, `suburb`, `confirmation`, `other`.
- **Clearance (`pageType: 'clearance'`, `serviceCategory: 'property_clearance'`)**: `layout === 'clearance'` AND explicit membership in `CLEARANCE_ROUTE_REGISTRY` (all 28 clearance routes plus `clearance-thank-you/index.html`). Unclassified clearance templates throw a build error in `scripts/build-site.mjs`.
- **Excluded (`pageType: 'unknown'`, `serviceCategory: null`)**: `redirect` layout, `404.html`, missing/unmapped entries. Receives `mode: 'disabled'`, no consent banner, and no loader scripts.

## 4. Division Separation

| Aspect | Moving Pages | Clearance Pages |
| --- | --- | --- |
| Scripts loaded | `/consent-manager.mjs`, `/site.js` (lazy-imports `/analytics.mjs`) | `/site-navigation.mjs`, `/consent-manager.mjs`, `/clearance-analytics.mjs` |
| Excluded scripts | `/clearance-analytics.mjs`, `/clearance-quote.mjs` | `/site.js`, `/analytics.mjs`, `gtm.js`, Google Ads |
| Transport | GTM `GTM-N5B9KRS4` via `dataLayer` | Direct GA4 `G-887EXC1LVD` via `gtag('event', ..., { send_to })` |
| Initial `page_view` | Single initial `page_view` from GTM Google Tag triggered once by `zq_analytics_ready` | Single initial `page_view` from `gtag('config', 'G-887EXC1LVD', { send_page_view: true })` |
| Accepted lead event | `generate_lead` (exact 6 keys, no IDs) | `clearance_enquiry_accepted` (`send_to`, `lead_type`, `service_category`) |
| Cross-division transition | Full document navigation (zero SPA state carryover) | Full document navigation (zero SPA state carryover) |

## 5. Browser Contract

```js
// Moving readiness (once per document after affirmative analytics consent)
window.dataLayer.push({
  event: 'zq_analytics_ready',
  analytics_allowed: true,
  page_type: 'moving',
  service_category: 'removals',
});

// Moving accepted Web3Forms quote conversion (only on HTTP 2xx && result.success === true)
window.dataLayer.push({
  event: 'generate_lead',
  analytics_allowed: true,
  page_type: 'moving',
  lead_type: 'moving',
  form_name: 'quote_form',
  service_category: 'removals',
});

// Clearance accepted enquiry conversion (only on HTTP 2xx && result.success === true)
window.gtag('event', 'clearance_enquiry_accepted', {
  send_to: 'G-887EXC1LVD',
  lead_type: 'clearance',
  service_category: 'property_clearance',
});
```

### Data Layer Hygiene
- Before every verified moving event push, `analytics.mjs` resets optional keys (`lead_type: undefined`, `form_name: undefined`, `cta_location: undefined`, `service_name: undefined`) to prevent stale carryover across events.
- `window.__zqReadyEventEmittedOnce` prevents emitting `zq_analytics_ready` twice on the same document if a user withdraws consent on a dirty form and later re-grants it; `window.__zqAnalyticsReadyPushed` tracks active event eligibility.
- `consent-manager.mjs` sets `allow_google_signals: false` and `allow_ad_personalization_signals: false` on direct GA4 clearance config.
- `site.js` uses a 500ms confirmation hold in `verified_v3`/`isolated_test` (bypassed immediately if consent is denied/revoked or `gtm.js` failed to load). Customer quote delivery and `/thank-you/` navigation never fail because of blocked analytics.
- Internal deduplication uses UUIDv4 in memory (`Set`) and `sessionStorage` only; UUIDs are never transmitted to `dataLayer` or GA4.
