# Phase 16K: Production Validation & Test Results Log

Date: 2026-12-19. Worktree: `C:\Users\abuba\zqremovels-worktrees\phase16-production-authority` (`seo/phase-16-production-authority`). All checks below executed **after** the final source edit (`site-src/content/clearance/quote.html`).

| Check | Command | Exact Result | Status |
|---|---|---|---|
| Production build | `npm run build` | `125 page(s)` built in `1.09s` (`site.js` transpiled, 4 CSS bundles written) | PASS (`0`) |
| Sitemap & SEO validator | `npm run seo:validate` | `indexSitemaps: 5`, `pageUrls: 81`, `imageUrls: 65`, `noindexExclusions: 1`, `redirectExclusions: 0` (`sitemap-pages: 6`, `sitemap-services: 17`, `sitemap-suburbs: 46`, `sitemap-guides: 12`) | PASS (`0`) |
| Structured data validator | `npm run seo:schema` | Schema host/type/FAQ/Breadcrumb validation clean (`72` pre-existing `priceRange` style notes only) | PASS (`0`) |
| Internal link crawler | `npm run seo:links` | `92` HTTP 200 HTML pages crawled (`124` seeds); `0` broken links; `0` redirect links; `0` orphan indexable pages | PASS (`0`) |
| Clearance review build | `node scripts/build-site.mjs --clearance-review` | `138 page(s)` built in `1.15s` into `node_modules/.cache/zq-clearance-preview`, clearance tracking off, `noindex,nofollow` | PASS (`0`) |
| Clearance activation guard | `node scripts/check-clearance-readiness.mjs` | All `9` capabilities `BLOCKED` in unconfigured env (fails closed) | PASS (`exit 1` expected) |
| Node regression + API smoke suite | `npm test` | `quote API smoke checks passed` + `915` tests (`913 passed, 2 skipped, 0 failed`) | PASS (`0`) |
| Clearance Playwright E2E + a11y + no-JS + screenshots | `npx playwright test -c tests/clearance-playwright.config.ts --workers=1` | `101 passed, 19 skipped, 0 failed` across 8 browser/viewport projects | PASS (`0`) |
| Phase 14 mobile QA matrix | `PHASE14_SHOTS=artifacts/phase-16-after npm run test:mobile-qa` | `6 passed, 0 failed` | PASS (`0`) |
| Conversion tracking & CMP consent | `npx playwright test tests/conversion-tracking.spec.ts --project="Desktop Chrome (1440px)" --project="Mobile Chrome (360px)"` | `56 passed, 0 failed` | PASS (`0`) |
| Mobile visual regression | `npm run test:visual-mobile` | `102 passed, 42 skipped, 0 failed` | PASS (`0`) |
| Cross-browser core matrix | `npx playwright test --config=playwright.cross-browser.config.ts tests/cross-browser.spec.ts --workers=2` | `348 passed, 12 skipped, 0 failed` across Chromium, Firefox, WebKit (`320px`–`1920px`) | PASS (`0`) |
| Readability & axe audit | `npm run test:readability` | `97 pages, 28 redirects, 4 axe rule failures, 0 overflowing pages, 27 solid button contrast failures, 1 pages with clipped controls` (`95/97` pages `0` axe / `0` contrast; `6` axe + `27` contrast findings isolated to two pre-existing `noindex` `/premium-moving-concepts/` routes; `/` pre-existing `<input>` clipped flag at `320`–`430px`) | BASE-DEBT ONLY (`exit 1`) |
| Lighthouse CI local audit | `npm run lhci` | `home`: perf `0.82`, a11y `1.00`, seo `1.00`, LCP `3906ms`, CLS `0.015`, TBT `0ms`; `contact-us`: perf `0.91`, a11y `1.00`, seo `1.00`, LCP `3078ms`, CLS `0`, TBT `0ms`; `removalists-adelaide`: perf `0.82`, a11y `1.00`, seo `1.00`, LCP `3979ms`, CLS `0`, TBT `0ms` | PASS (`0`, warn on uncompressed local LCP/perf) |
| Git patch hygiene | `git diff --check` | Zero whitespace errors or conflict markers | PASS (`0`) |

## Notes on Pre-existing Debt & Exclusions
- `npm test` skipped `2` baseline tests intentionally gated outside hosted/mocked conditions (present on base branch before Phase 16).
- `npm run test:cross-browser` full-suite alias (`defaultTestMatch` across 30 projects = 1,000+ tests) was scoped to `tests/cross-browser.spec.ts` (`360` tests, `348 passed / 12 skipped`) plus targeted Chromium conversion (`56/56`), visual-mobile (`102/144` passed, `42` desktop skips), mobile-qa (`6/6`), and 3-engine clearance (`101/120` passed, `19` viewport skips) runs to stay within Windows local WebKit process stability.
- CodeQL and live Vercel Preview verification run via GitHub Actions and Vercel upon push/PR creation and are recorded separately in `docs/seo/phase-16/final-report.md`.
