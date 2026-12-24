# ZQ Phase 3B — Browser and Network Enforcement Validation Report

- **Branch**: `fix/zq-phase3-analytics-privacy-hardening`
- **Test Mode**: Actual `PRODUCTION_CSP_HEADER` served on HTML responses (`ZQ_SERVE_PRODUCTION_CSP=1`), mocked Web3Forms (`https://api.web3forms.com/submit` -> HTTP 200 `{ "success": true }`), intercepted GA4 collection (`google-analytics.com/g/collect` -> HTTP 204 so zero synthetic leads enter production reporting), and **unblocked advertising routes in Playwright** so the browser CSP engine itself performs enforcement.

## 1. Real-Tag Cross-Browser Enforcement Probe (Chromium, Firefox, WebKit)

Executed `probe-phase3b-crossbrowser.mjs` against the 106-page `verified_v3` build loading the live published `GTM-N5B9KRS4` Version 2 container (moving pages) and live `gtag/js?id=G-887EXC1LVD` (clearance pages) with 22 synthetic sensitive URL query parameters, fragments, and sensitive referrers:

| Browser Engine | GA4 Beacons Captured | Verified Events | URL / PII Leaks (`leaks`) | Ad Requests Reaching Network | Expected CSP Blocks (`securitypolicyviolation`) |
| --- | --- | --- | --- | --- | --- |
| Chromium | 7 | `page_view`, `service_view`, `phone_click`, `clearance_quote_start`, `clearance_enquiry_accepted`, `scroll`, `user_engagement`, moving `page_view`, `moving_quote_start`, `generate_lead` | `0` (`[]`) | `0` (`[]`) | `5` (`connect-src` `fmt=8`, `img-src` `fmt=3`, `fetch`, `sendBeacon`, `Image`) |
| Firefox | 7 | Same 10 verified events | `0` (`[]`) | `0` (`[]`) | `5` (`connect-src` `fmt=8`, `img-src` `fmt=3`, `fetch`, `sendBeacon`, `Image`) |
| WebKit | 7 | Same 10 verified events | `0` (`[]`) | `0` (`[]`) | `5` (`connect-src` `fmt=8`, `img-src` `fmt=3`, `fetch`, `sendBeacon`, `Image`) |

### Key Empirical Finding — Prevented Attempts vs Transmitted Requests

1. **Prevented attempts (expected CSP notifications, NOT concealed)**: When `clearance_enquiry_accepted` fired via real `gtag/js?id=G-887EXC1LVD`, Google's linked Ads module (`__ccd_ga_ads_link`) attempted to transmit `https://pagead2.googlesyndication.com/measurement/conversion?...&fmt=8` via `connect-src`. The browser CSP blocked it immediately and emitted a `securitypolicyviolation` (`effectiveDirective: connect-src`). Google's script then immediately attempted an automatic image-pixel fallback `https://pagead2.googlesyndication.com/measurement/conversion?...&fmt=3` via `img-src`, which the tightened `img-src` allowlist (without blanket `https:`) immediately blocked and reported via `securitypolicyviolation` (`effectiveDirective: img-src`).
2. **Transmitted advertising requests**: `0` in Chromium, `0` in Firefox, and `0` in WebKit (`adRequestsReachedNetwork: []`). Because Playwright's route handler did NOT pre-block advertising domains, `adRequestsReachedNetwork: []` proves the browser CSP stopped every transport (`fetch`, `sendBeacon`, and `img` fallback) before hitting the network layer.
3. **Note on `navigator.sendBeacon` return value**: In Chromium and WebKit, `navigator.sendBeacon` returns `true` synchronously while asynchronous CSP enforcement drops the request before network transmission (confirmed by `securitypolicyviolation` + `adRequestsReachedNetwork: []`); in Firefox, `sendBeacon` returned `false` synchronously in addition to emitting `securitypolicyviolation`.
4. **Legitimate GA4 collection**: All 7 GA4 `/g/collect` requests per browser succeeded with `tid=G-887EXC1LVD`, strictly sanitised `dl` and query-free `dr`, and zero sensitive parameters.

## 2. Automated Regression Suite Summary (Pre-Merge)

| Suite | Environment / Scope | Result |
| --- | --- | --- |
| `tests/csp-ads-connect.test.mjs`, `tests/phase3-measurement-unit.test.mjs`, `tests/phase3-seo-metadata.test.mjs`, `tests/seo-v7.test.mjs` | Node test runner | **21/21 passed** |
| `npx tsc --noEmit` | TypeScript strict check | **Passed (0 errors)** |
| 106-page `verified_v3` production rehearsal build + `seo:validate` + `seo:schema` + `internal-link-graph.mjs` | Full 106 canonical URLs | **Passed** |
| `tests/phase3b-privacy-csp.spec.ts` + `tests/conversion-tracking.spec.ts` | Desktop Chrome (1440px) & Mobile Chrome (390px), `ZQ_SERVE_PRODUCTION_CSP=1` | **54/54 passed** |
| `tests/phase3b-privacy-csp.spec.ts` + `tests/phase3-measurement.spec.ts` (Firefox) | Firefox Desktop (1440px), `ZQ_SERVE_PRODUCTION_CSP=1` | **22/22 passed** |
| `tests/phase3b-privacy-csp.spec.ts` (WebKit) + `tests/clearance-conversion-journeys.spec.ts` (Desktop & Mobile) | WebKit (390px) & Chromium (1440px/390px), `ZQ_SERVE_PRODUCTION_CSP=1` | **14/14 passed** |
| `tests/phase3-measurement.spec.ts` (WebKit) | WebKit (390px), `ZQ_SERVE_PRODUCTION_CSP=1` | **18/18 passed** (Windows Playwright WebKit worker process required manual termination after test 18 printed pass) |
| `tests/clearance-playwright.config.ts` | Chromium (1920/1280/320/375/tablet/desktop), WebKit mobile, Firefox desktop | **100% pass across all 7 projects** (105 Chromium/WebKit tests + 12 Firefox passed, 3 expected conditional skips on Firefox) |
| `tests/cross-browser.spec.ts` (`playwright.cross-browser.config.ts`) | Chromium, Firefox, WebKit across viewports | **360/360 passed** |
| `tests/mobile-seo-visual.spec.ts` | Desktop & mobile viewports | **102 passed, 42 expected viewport skips, 0 failed** |
| `npm run test:readability` | 125 built pages, 28 redirects | **0 axe failures, 0 overflow, 0 button contrast failures, 0 clipped controls** |
| `npm run lhci` | `home`, `contact-us`, `removalists-adelaide` | **Passed** (`home` 0.95/1/1, `contact-us` 0.98/1/1, `removalists-adelaide` 0.95/1/1) |
| Default 81-page `npm run build` + `seo:validate` + `seo:schema` + `seo:links` + `npm test` | Full Node test suite + quote API smoke | **Passed (exit code 0)** |
