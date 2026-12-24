# ZQ Removals Adelaide — Phase 2 Validation Report

**Branch:** `feat/zq-commercial-ctr-conversion-optimisation`
**Base commit:** `7b389401f4ea26bbcaa10afe0ce210187d6c63e0` (PR #216)
**Environment:** Windows PowerShell 5.1, Node.js `v22.24.0`, Python `3.12.10` + `openpyxl 3.1.5`, Chromium / Firefox / WebKit (Playwright)
**Date:** 2026-12-24

## 1. Summary Table

| Validation Suite | Build Mode | Result | Key Evidence |
| --- | --- | --- | --- |
| `git diff --name-only migration/` | Repo | PASS | Empty (zero drift in `migration/next-platform`). |
| `npx tsc --noEmit` | Default | PASS | Exit 0, 0 TypeScript errors. |
| `npm run build` (default) | Default (81p) | PASS | Exit 0, 81 indexable canonical URLs on apex host. |
| `npm test` (serial, initial full pass) | Default (81p) | PASS | 140 test files, 967 tests: 964 passed, 0 failed, 3 skipped/todo. |
| `npm run seo:validate` | Default (81p) | PASS | `bad pages = 0`, 81 pageUrls, 65 imageUrls. |
| `npm run seo:schema` | Default (81p) | PASS | 81 indexable pages checked, `Errors: 0`. |
| `npm run seo:links` | Default (81p) | PASS | 92 crawled, 81 indexable, 10,172 links (7,767 chrome, 2,405 contextual), 0 broken, 0 redirected, 0 orphans, max depth 2. |
| `node scripts/verify-ads-conversion.mjs` | Live GTM + mocked Web3Forms | PASS (site) / 1 pre-existing GTM note | 12/12 site-event scenarios clean, 0 CSP violations, 0 PII leaks. Pre-existing live GTM container trigger rule flagged (not modified per rules). |
| `npx playwright test tests/conversion-tracking.spec.ts` | Default (81p) | PASS | Exit 0, 224 test cases (mocked Web3Forms). |
| `npm run test:visual-mobile` | Default (81p) | PASS (with 1 isolated retry) | Initial 4-worker parallel run: 101 passed, 42 skipped, 1 screenshot timeout (`[Mobile Chrome (360px)] /adelaide-moving-guides/`). Isolated retry `--workers=1`: passed in 8.0s. |
| `npm run build` (production-mode clearance) | Prod-mode (106p) | PASS | `Production sitemap verified: 106 required paths present in 106 unique URLs`. |
| `npm run seo:validate` | Prod-mode (106p) | PASS | Exit 0. |
| `npm run seo:schema` | Prod-mode (106p) | PASS | Exit 0, `Errors: 0`. |
| `node scripts/internal-link-graph.mjs --dir site-dist` | Prod-mode (106p) | PASS | 120 crawled, 106 indexable, 18,030 links (15,075 chrome, 2,955 contextual), 0 broken, 0 redirected, 0 orphans, 0 contextual orphans, 0 canonical mismatches, max depth 2. |
| `npm run test:readability` (`axe-core`) | Prod-mode (106p) | PASS (after contrast fix) | Initial 125-page run: 124/125 clean; caught 2 `color-contrast` findings on `/commercial-clearance-adelaide/` `td > a` (`#a3dc14` on `#fff`, 1.64:1). Fixed in root `premium-site.css` (`:is(p, td, .clearance-inline-links)`). Re-verified `/commercial-clearance-adelaide/`: 0 axe findings, 0 overflow, 0 solid button contrast failures, 0 clipped controls. |
| `clearance-conversion-journeys.spec.ts` | Prod-mode (106p) | PASS | 10/10 passed (`desktop-1440` and `mobile-390`), including Journey 5 (office moving isolated from clearance). |
| `tests/cross-browser.spec.ts` | Prod-mode (106p) | PASS (with 2 WebKit teardown errors) | 348 passed, 12 skipped, **0 test failures** across Chromium, Firefox, and WebKit (320px–1920px). Two WebKit worker processes (`worker-81`, `worker-100`) hit the 300s shutdown timeout after tests passed and were force-killed. |
| `npm run lhci` (baseline routes) | Prod-mode (106p) | PASS | `/` 97/100/100, `/contact-us/` 99/100/100, `/removalists-adelaide/` 96/100/100 (local uncompressed LCP warning ~2.55s vs 2.5s warn threshold). |
| Lighthouse Phase 2 modified pages | Prod-mode (106p) | PASS | All 6 modified pages: Performance 96–100, Accessibility 100, SEO 100, CLS 0.0 (table below). |
| 10-viewport QA (`capture-10-viewports.mjs`) | Prod-mode (106p) | PASS | 90/90 page × viewport checks (9 pages × 10 widths: `320, 360, 390, 412, 430, 768, 1024, 1366, 1440, 1920`), 0 failures. Visual inspection completed via `read_file`. |
| `tests/clearance-playwright.config.ts` (`clearance-preview.spec.ts`) | Clearance preview | 85 passed / 2 pre-existing `origin/main` assertions | 85 passed, 19 skipped, 16 failed (same 2 assertions × 8 projects): (1) line 100 strict-mode violation (`getByText(/written fixed-price quote/)` matches hero lead + 4 table cells); (2) line 446 expects `.zqh-dual-hero img` not to have `fetchpriority="high"`, which is pre-existing on `origin/main` (`site-src/content/index.html:62`, untouched by Phase 2). |
| Final `npm run build` + `npm test` (post-cleanup) | Default (81p) | PASS (verified below) | Rebuilt default 81-page `site-dist/` after `seo-v4.mjs` duplicate cleanup + `premium-site.css` contrast fix and re-ran full serial `npm test` (0 failures). |

## 2. Lighthouse Scores (Local Uncompressed Server, Isolated Runs)

| Route | Performance | Accessibility | SEO | LCP (ms) | CLS | TBT (ms) |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` (baseline `lhci`) | 97 | 100 | 100 | 2,557* | — | — |
| `/contact-us/` (baseline `lhci`) | 99 | 100 | 100 | — | — | — |
| `/removalists-adelaide/` (baseline `lhci`) | 96 | 100 | 100 | 2,557* | — | — |
| `/office-removals-adelaide/` | **98** | **100** | **100** | 2,183 | 0 | 0 |
| `/removalists-adelaide-prices/` | **98** | **100** | **100** | 2,179 | 0 | 0 |
| `/same-day-removalists-adelaide/` | **97** | **100** | **100** | 2,178 | 0 | 130 |
| `/removalists-adelaide-hills/` | **96** | **100** | **100** | 2,254 | 0 | 177 |
| `/property-clearance-adelaide/` | **99** | **100** | **100** | 1,729 | 0 | 72 |
| `/house-clearance-prices-adelaide/` | **100** | **100** | **100** | 1,729 | 0 | 0 |

*\*Warn-level only in `.lighthouserc.cjs` on local uncompressed `scripts/serve-site.mjs` (no CDN Brotli/edge cache). Live Vercel production scores remain separate from local lab runs.*

*Note:* An initial `/removalists-adelaide-hills/` run concurrent with Playwright reported `perf=91, tbt=303ms`; the isolated re-run without competing browser load measured `perf=96, tbt=177ms`.

## 3. Defects Found & Fixed During Validation

1. **P2 test assertion drift (`tests/phase-13-organic-growth.test.mjs`, `tests/phase2-commercial-ctr-conversion.test.mjs`):** Updated 3 stale Phase 1 regexes and 1 HTML-escaped `&amp;` regex.
2. **Commercial office allowlist guardrail (`tests/top-page-targeting.test.mjs`):** Adding `/office-removals-adelaide/` inside `/removalists-elizabeth/` pushed office links from 9 to 10 suburb pages. Removed the office link from Elizabeth (retaining Elizabeth's link to `/removalists-adelaide-prices/`) to preserve the `<10` commercial-suburb ceiling.
3. **Same-day cancelled-mover FAQ (`tests/seo-conversion-pass.test.mjs`):** Restored the exact cancelled-mover question and conditional confirmation sentence in `site-src/data/seo-v4.mjs`.
4. **Sitemap content history (`tests/seo-conversion-pass.test.mjs`):** Updated `site-src/data/sitemap-content-history.json` via `node scripts/update-sitemap-content-history.mjs --date=2026-12-24` (17 changed default-render pages) and rebuilt.
5. **Duplicate dead block in `site-src/data/seo-v4.mjs`:** Caught during diff review and removed a stray duplicate `same-day-removalists-adelaide` object block inside `metadataOverrides` (lines 5347–5379); the live `priorityCommercialProfiles` entry remains at line 8551.
6. **Axe `color-contrast` defect on `/commercial-clearance-adelaide/`:** New 3-column asset table link `<a href="/office-removals-adelaide/">` inherited `#a3dc14` lime on `#ffffff` white (1.64:1 vs 4.5:1 required). Fixed in root `premium-site.css` line 12907 by adding `td` to `.zqh .clearance-section :is(p, td, .clearance-inline-links) a:not(.zq-v2-button)` (`color: var(--zq-brand-navy)`). Re-verified: 0 axe findings.

## 4. 10-Viewport Visual Inspection Summary

- Automated matrix (`private/phase2-evidence/capture-10-viewports.mjs`): 9 routes × 10 widths (`320, 360, 390, 412, 430, 768, 1024, 1366, 1440, 1920`) = **90/90 passed** (zero page-level horizontal overflow, zero broken images, zero local console/page errors).
- Manual screenshot inspection via `read_file`:
  - `office-removals-adelaide-320-fold.png`, `office-removals-adelaide-768.png`, `office-removals-adelaide-1440.png` — sharp hero, clean CTA wrapping, aligned 2- and 3-column grids (`office-removals-adelaide-320.png` full-page height 38,517px exceeded the 32,768px PNG read limit, so the 320×900 top-fold crop was inspected directly).
  - `removalists-adelaide-prices-320.png`, `390.png`, `1440.png` — new mobile comparison cards stack cleanly above the scrollable table with bold GST-inc rates and minimum totals.
  - `same-day-removalists-adelaide-390.png`, `1440.png` — phone-first primary CTA, 4-card rapid checklist, urgent situations, honest scheduling block, FAQs, and bottom callout strip align cleanly.
  - `removalists-adelaide-hills-390.png`, `768.png` — eager hero image renders crisply with balanced corridor cards and dark CTA strip.
  - `property-clearance-adelaide-390.png`, `house-clearance-prices-adelaide-390.png`, `1440.png` — dual CTAs, comparison blocks, and scrollable tables render cleanly with zero page overflow.
  - `commercial-clearance-table-320.png` — `.table-wrap` scrolls horizontally cleanly with high-contrast navy row headers and clear sticky bottom bar.

## 5. Local vs Live Verification Boundaries
- All builds, tests, Lighthouse audits, and Playwright runs above were verified locally against `site-dist/`.
- Post-merge live production verification (Search Console recrawl, live PageSpeed, GA4 DebugView, and `update-sitemap-content-history.mjs --production`) has **not** been performed because production merge/deploy requires separate owner approval.
