# ZQ Phase 3C — Returning Visitor Cache Regression Test Report

- **Branch**: `fix/zq-phase3c-measurement-cache-versioning`
- **Unit & Manifest Regression Suite**: `tests/phase3c-cache-versioning.test.mjs`
- **Returning-Visitor Playwright Suite**: `tests/phase3c-returning-visitor-cache.spec.ts`

## 1. Real Persistent Browser Disk-Cache Reproduction and Fix Proof

Executed via `chromium.launchPersistentContext(tmpUserDataDir)` against a real local HTTP server emitting genuine `Cache-Control` headers **without** Playwright `page.route()` on local static assets (keeping Chromium's real HTTP disk cache 100% active across browser restarts):

| Stage | Simulated Deployment | Observed Persistent Browser Behaviour | Verdict |
| --- | --- | --- | --- |
| Stage 1 (Seed) | Pre-Phase-3 unversioned `/consent-manager.mjs` (`6,955`-byte legacy stub lacking `zq_analytics_ready`, `public, max-age=86400, stale-while-revalidate=604800`) with persistent `zq_consent_v1` analytics consent cookie | Browser caches `/consent-manager.mjs` on disk; `__zqStaleConsentLoaded = 'phase3_stale_6955'`, `zq_analytics_ready = 0` | Seeded |
| Stage 2 (Before Fix — Defect Reproduced) | Server updates `/consent-manager.mjs` bytes to current 16,934-byte bundle, keeping unversioned URL; persistent browser reopened | Browser makes **`0`** network requests for `/consent-manager.mjs`, executes stale 6,955-byte cached script, emits **`0`** `zq_analytics_ready` events | Defect reproduced |
| Stage 3 (After Phase 3C v1 — Immediate Fix) | Exact same persistent browser profile (still holding stale unversioned `/consent-manager.mjs` on disk) navigates to Phase 3C HTML referencing `/consent-manager.mjs?v=4c94b24a73e9` | Browser immediately fetches `/consent-manager.mjs?v=4c94b24a73e9` (`public, max-age=31536000, immutable`), executes current bundle (`__zqStaleConsentLoaded = null`), emits `zq_analytics_ready = 1`, injects GTM script; second navigation serves `?v=4c94b24a73e9` from disk cache (`0` extra network hits) | PASS |
| Stage 4 (Subsequent Deploy — Phase 3C v2) | Server deploys new versioned hash `/consent-manager.mjs?v=<nextHash>` | Exact same persistent browser immediately fetches v2 (`__zqDeployV2Loaded = true`, `zq_analytics_ready = 1`); direct unversioned `/consent-manager.mjs` returns `no-cache, must-revalidate` | PASS |

## 2. Dependency Invalidation and Determinism Proof (`tests/phase3c-cache-versioning.test.mjs`)

- **Determinism across unchanged rebuilds**: Repeated `esbuild` builds of identical source inputs produced byte-for-byte identical 12-character SHA-256 fingerprints for `consent-manager.mjs`, `analytics.mjs`, `clearance-analytics.mjs`, `clearance-quote.mjs`, `site.js`, and split `/chunks/*.js`.
- **Nested shared dependency invalidation**:
  - Editing `site-src/data/measurement-config.mjs` automatically invalidated the SHA-256 fingerprints of `consent-manager.mjs`, `analytics.mjs`, `clearance-analytics.mjs`, AND `site.js` (via its content-hashed split chunks).
  - Editing `site-src/resources/brief-transfer.mjs` automatically invalidated the SHA-256 fingerprints of `clearance-quote.mjs` AND `site.js`.

## 3. All 12 Returning-Visitor Scenarios Covered

Verified across Desktop (`1440x900`) and Mobile (`390x844`) under `PRODUCTION_CSP_HEADER` and `verified_v3`:

1. Browser holding previous Phase 3 unversioned consent script -> bypassed immediately via `/consent-manager.mjs?v=<hash>`.
2. Browser holding previous Phase 3B unversioned consent script -> bypassed immediately via `/consent-manager.mjs?v=<hash>`, preserving `gtag('set', ...)` sanitisation and CSP ad blocking.
3. Returning visitor with analytics consent granted -> loads versioned scripts + content-hashed `/chunks/analytics-*.js`, emits `zq_analytics_ready` once, loads `GTM-N5B9KRS4` once, keeps `ad_*` denied.
4. Returning visitor with analytics refused -> loads versioned scripts, makes `0` Google/Ad requests.
5. Visitor withdrawing consent -> clears analytics cookies, revokes tracking, blocks subsequent events.
6. Returning visitor after subsequent deployment (`?v=<hash1>` -> `?v=<hash2>`) -> loads new versioned bundle immediately.
7. Cached clearance module dependencies (`consent-manager.mjs?v=...`, `clearance-analytics.mjs?v=...`, `clearance-quote.mjs?v=...`, `site-navigation.mjs?v=...`) -> direct GA4 `G-887EXC1LVD` only, `0` GTM requests, sanitised `page_location`/`page_referrer`.
8. Cached moving analytics dependencies (`site.js?v=...` -> `/chunks/analytics-*.js`) -> single `generate_lead` on mocked Web3Forms acceptance, `0` PII/ad/legacy leaks.
9. Browser back-forward cache (`pageshow` `persisted: true`) restoration after external consent revocation -> blocks further events and reloads cleanly.
10. New visitor without existing storage -> `0` optional requests before consent.
11. Mobile returning visitor (`390x844`) -> full parity with desktop.
12. Navigation between moving and clearance pages -> strict division isolation with versioned scripts on both sides.

## 4. Full Pre-Merge Regression Matrix

| Suite | Scope | Result |
| --- | --- | --- |
| `tests/phase3c-cache-versioning.test.mjs` + `csp-ads-connect` + `phase3-measurement-unit` + `phase3-seo-metadata` | Node test runner | **14/14 passed** |
| `tests/phase3c-returning-visitor-cache.spec.ts` | Desktop Chrome (`1440px`) & Mobile Chrome (`390px`) | **4/4 passed** |
| `tests/phase3b-privacy-csp.spec.ts`, `tests/phase3-measurement.spec.ts`, `tests/conversion-tracking.spec.ts` | Desktop Chrome (`1440px`) & Mobile Chrome (`390px`), `ZQ_SERVE_PRODUCTION_CSP=1` | **90/90 passed** |
| Live-tag real-CSP cross-browser probe (`GTM-N5B9KRS4` v2 + `gtag/js?id=G-887EXC1LVD`) | Chromium, Firefox, WebKit | **Passed** (`7` beacons/engine, `0` leaks, `0` ad requests transmitted, `5` expected CSP blocks/engine) |
| `npx tsc --noEmit` | TypeScript strict check | **Passed (`0` errors)** |
| 106-page `verified_v3` build + `seo:validate` + `seo:schema` + `internal-link-graph.mjs` | 106 canonical URLs | **Passed (`0` errors, `0` broken links)** |
| `npm run test:readability` | 125 built pages, 28 redirects | **Passed (`0` axe, contrast, overflow, or clipping failures)** |
| `npm run lhci` | `home`, `contact-us`, `removalists-adelaide` | **Passed** (`0.97/1/1`, `0.99/1/1`, `0.96/1/1`) |
| Default 81-page `npm run build` + `seo:validate` + `seo:schema` + `seo:links` + full `npm test` | Full Node test suite + quote API smoke | **Passed (exit `0`)** |
| `tests/clearance-playwright.config.ts` | Chromium (6 projects), WebKit mobile, Firefox desktop | **Passed** (`76` Chromium + `13` WebKit + `12` Firefox passed, `19` expected conditional skips, `0` test failures) |
| `tests/cross-browser.spec.ts` (`playwright.cross-browser.config.ts`) | Chromium, Firefox, WebKit across viewports | **348 passed, 12 expected skips, `0` test failures** |
| `tests/mobile-seo-visual.spec.ts` | 8 desktop & mobile viewports | **102 passed, 42 expected viewport skips, `0` failed** |
