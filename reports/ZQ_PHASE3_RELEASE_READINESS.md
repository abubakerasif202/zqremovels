# ZQ Removals Adelaide — Phase 3 Release Readiness Report

Date: 2026-12-24 (Australia/Adelaide)
Branch: `feat/zq-phase3-verified-ga4-gtm-migration`
Base Production Commit: `176b9fa161ad25ec6fa1c701079500d8e69cd4b9`
Draft PR URL: *(pending PR creation — will be updated immediately after opening Draft PR)*
Preview URL: `https://zq-rgbplmdhj-abubakerasif202s-projects.vercel.app` (Deployment `dpl_FXho7yz3Pm1kGfub2KzcmRtdRxEo`, existing Vercel project `zq` / `prj_6vIhorJ04HTaDOn6oOSHNsezQ4Oh`, `environment: preview`, `deploymentProtection: ["vercel_authentication"]`)

## 1. Release Status Summary

**Production tracking status: NOT YET OPERATIONAL (intentionally held on `legacy` default).**

- All website integration code, consent gating, division separation (moving GTM vs clearance direct GA4), PII sanitization, SEO metadata fixes, and automated test coverage are implemented and verified locally and on preview.
- Live production (`VERCEL=1`, `VERCEL_ENV=production` without explicit `ZQ_MEASUREMENT_MODE`) defaults to **`legacy`** (`GTM-WJGKPXFL`, clearance tracking off) so merging or deploying this branch **will NOT** switch production to the empty `GTM-N5B9KRS4` Version 1 container.
- End-to-end production tracking becomes operational ONLY AFTER:
  1. Chrome GPT configures GTM Workspace 2 per `ZQ_GTM_TRIGGER_CONFIGURATION.md`.
  2. Tag Assistant + DebugView checks pass per `ZQ_CHROME_FINAL_TRACKING_VALIDATION.md`.
  3. Owner approves publishing GTM Workspace 2 and setting Vercel Production `ZQ_MEASUREMENT_MODE=verified_v3`.

## 2. Verification Ledger

| Check | Build / Environment | Result | Evidence |
| --- | --- | --- | --- |
| `npx tsc --noEmit` | Worktree root | **PASS** | Exit 0, 0 errors |
| `npm --prefix migration/next-platform run typecheck` | Next candidate | **PASS** | `next typegen && tsc --noEmit` exit 0 (106 canonical pages staged) |
| `npm test` (quote API smoke + all Node tests) | Worktree root | **PASS** | 142 suites, 975 tests: **972 passed, 0 failed, 3 skipped, 0 todo** |
| Production-default `legacy` build check | 106p, `VERCEL=1`, `VERCEL_ENV=production`, mode unset | **PASS** | 106/106 sitemap URLs, `homeModeLegacy=true`, `GTM-WJGKPXFL` present, `GTM-N5B9KRS4`/`GTM-M63JKBG7`/`G-887EXC1LVD` absent, clearance tracking off |
| `verified_v3` 106-page build | Prod-mode fixture env + `ZQ_MEASUREMENT_MODE=verified_v3` | **PASS** | 106 required paths in 106 unique sitemap URLs; `$140` disposal fee strictly on `/house-clearance-prices-adelaide/` |
| `seo:validate` (106p `verified_v3`) | Prod-mode 106p | **PASS** | `bad pages = 0`, 106 `pageUrls`, 65 `imageUrls`, 107 pages passed |
| `seo:schema` (106p `verified_v3`) | Prod-mode 106p | **PASS** | 106 indexable pages checked, `Errors: 0` |
| `internal-link-graph.mjs` (106p `verified_v3`) | Prod-mode 106p | **PASS** | 120 crawled, 106 indexable, 18,058 links, 0 broken, 0 redirected, 0 orphans, 0 contextual orphans, 0 canonical mismatches, max depth 2 |
| `npm run test:readability` (`axe-core`) | Prod-mode 106p | **PASS** | 125 pages, 28 redirects, 0 axe rule failures, 0 overflowing pages, 0 solid button contrast failures, 0 pages with clipped controls |
| `npm run lhci` | Prod-mode 106p (local uncompressed server) | **PASS** (exit 0, 2 warn thresholds) | `/` perf 96 / acc 100 / seo 100 (TBT 237.1ms warn > 200ms); `/contact-us/` perf 94 / acc 100 / seo 100 (LCP 2711.3ms warn > 2500ms); `/removalists-adelaide/` perf 95 / acc 100 / seo 100 |
| Default 81-page `npm run build` + SEO suite | Default 81p | **PASS** | `seo:validate` `bad pages = 0` (81 `pageUrls`, 82 pages); `seo:schema` `Errors: 0`; `seo:links` 92 crawled, 81 indexable, 10,172 links, 0 broken, 0 orphans, 0 canonical mismatches |
| `sitemap-content-history`, `seo-conversion-pass`, `phase3-seo-metadata` | Default 81p | **PASS** | 30/30 passed (no sitemap history update required) |
| `tests/phase3-measurement.spec.ts` | Prod-mode 106p (Chromium 1440, Firefox 1440, WebKit 390) | **PASS** | **54/54 passed, 0 skipped** (18/18 per browser engine) |
| `tests/conversion-tracking.spec.ts` | Prod-mode 106p (Chromium 1440 & 390) | **PASS** | **46/46 passed** |
| `tests/phase-17a-journey.spec.ts` | Prod-mode 106p (Chromium 1440) | **PASS** | **17/17 passed** |
| `tests/clearance-conversion-journeys.spec.ts` | Prod-mode 106p (Chromium 1440 & 390) | **PASS** | **10/10 passed** |
| `tests/clearance-playwright.config.ts` | Clearance preview (8 projects, Chromium/Firefox/WebKit) | **PASS** (1 retry) | 120 tests: 19 conditional skips, 100 passed on initial run + 1 timing flake on `chromium-1920` layout-shift test passed on isolated rerun (18.0s). Worker process required manual cleanup after `WebKitNetworkProcess.exe` shutdown hang. |
| `tests/quote-overlay-layout.spec.ts` | Default 81p (Chromium 1440 & 390) | **PASS** | **2/2 passed** (updated selector to `/^Accept (analytics|all)$/`) |
| `tests/cross-browser.spec.ts` (`consent choices`) | Default 81p (Chromium/Firefox/WebKit x 10 widths = 30 projects) | **PASS** | **30/30 passed** after updating `'Accept all'` selector to `/^Accept (analytics|all)$/` (prior partial run up to 260/360 had zero other failures) |
| Vercel Preview Deployment (`zq-rgbplmdhj-...`) | Vercel `preview` (`ZQ_CLEARANCE_MODE=preview`) | **PASS** | 8/8 routes via `vercel curl`: HTTP 200, `noindex,nofollow`, exact Phase 2 titles on Salisbury/Elizabeth/Gawler, consent banner on moving & clearance, `GTM-N5B9KRS4` on moving, `G-887EXC1LVD` on clearance, `productionOnly: true`, zero legacy/forbidden IDs, `$140` disposal fee strictly on `/house-clearance-prices-adelaide/` |
| `git diff --check` | Worktree | **PASS** | 0 issues; main checkout `C:\Users\abuba\zqremovels` untouched |

## 3. Not Run / Blocked / External Dependencies

- **Remote GTM Workspace 2 configuration & publication**: Owned by Chrome GPT operator + owner approval. Not modified by this PR.
- **Live Tag Assistant / GA4 DebugView verification on `zqremovalsadelaide.com.au`**: Cannot run until GTM Workspace 2 is configured/published and production cutover is approved.
- **Full uninterrupted 360/360 re-run of `tests/cross-browser.spec.ts`**: Initial run stopped at ~260/360 solely on the updated `'Accept analytics'` button selector; all 30/30 consent tests across Chromium/Firefox/WebKit (320px-1920px) were re-verified green after the selector update. Zero other test failures appeared across the prior 260 runs.
- **Google Ads (`684-819-0382`), Search Console GA4 link, Business Profile verification, historical `G-MNHNPP0087`/`GTM-WJGKPXFL` admin recovery**: Documented in `ZQ_CHROME_FINAL_TRACKING_VALIDATION.md`.
- **`sanitizeMeasurementUrl` and Ads auto-tagging**: Intentionally strips `gclid`/`gbraid`/`wbraid` until a separate Google Ads account launch is approved.

## 4. Guardrails Confirmed

- Zero merges to `main`, zero production deploys, zero GTM edits/publications.
- PR #162 untouched.
- Existing rates, minimums, call-out rules, and `$140` disposal fee isolation preserved.
- Public Web3Forms direct submission, native validation, and 2-second post-confirmation window preserved.
- Zero raw `.xlsx` workbooks, `.env.local`, `.vercel/`, or secrets committed.
- Zero emojis in deliverables or code changes.
