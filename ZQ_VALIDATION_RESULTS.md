# ZQ Removals Adelaide — Validation Results

Updated: 2026-12-22 (UTC) / 2026-12-23 (AEDT)

| Check | Mode / Engine | Result | Notes |
| --- | --- | --- | --- |
| `npm run build` | Live (106) | PASS | `Production sitemap verified: 106 required paths present in 106 unique URLs`; `premium-clearance.min.css` 130,821 B (-42.5%) |
| `npm run build` (missing flags under `VERCEL_ENV=production`) | Fail-closed test | PASS (blocked as expected) | Postbuild guard caught 25 missing clearance paths |
| Full `npm run test:readability` (WCAG 2.2 AA `axe-core` + solid button contrast + 9 viewports) | Live (106) | PASS | 125 pages, 28 redirects, 0 axe rule failures, 0 solid button contrast failures, 0 overflowing pages, 0 clipped controls, 0 errors |
| 3-run median Lighthouse (10 priority routes, gzip) | Live (106) | PASS | Perf 97-100 across all 10 routes; A11y 100 on all 10; SEO 100 on all 9 indexable (69 on noindex quote); CLS 0; TBT 0-20ms; LCP 1,727-2,478ms |
| `tests/cross-browser.spec.ts` (30 projects: 3 engines x 10 viewports) | Live (106) | PASS | 348 passed, 0 failed, 12 skipped (4 desktop touch skips per engine), 0 flaky (Chromium 116/0/4, Firefox 116/0/4, WebKit 116/0/4) |
| `tests/clearance-conversion-journeys.spec.ts` (5 mocked journeys) | Live (106) | PASS | 15 passed, 0 failed (Chromium 5/5, Firefox 5/5, WebKit 5/5) |
| `npm run seo:validate` | Live (106) | PASS | `bad pages = 0`, 107 pages (pages:7, services:32, suburbs:46, guides:21, imageUrls:65, noindexExclusions:1) |
| `npm run seo:schema` | Live (106) | PASS | `Checked 106 indexable pages, Errors: 0` |
| `npm run seo:links` | Live (106) | PASS | 120 crawled, 106 indexable, 17,979 links (2,905 contextual), 0 broken, 0 redirects, 0 orphans, 0 missing contextual inbound, depth 0:1 / 1:72 / 2:33 |
| Live clearance Node tests (5 files) | Live (106) | PASS | 20 passed, 0 failed, 0 skipped |
| Final SEO exports regeneration | Live (106) | PASS | 106 rows, 15 new, 0 dupTitles, 0 dupDescs, 0 missingH1, 0 missingAlt, minInbound 3 (new pages 5-28 contextual), avgWords 1,584, suburbs <35%: 18 (down from 20) |
| `npm run build` | Default (81) | PASS | Clean default build |
| `npx tsc --noEmit` | Default (81) | PASS | 0 errors |
| `migration/next-platform` `npm run typecheck` | Migration | PASS | `Types generated successfully`, 0 errors |
| `migration/next-platform` `npm test` (non-CI) | Migration | 34/35 PASS | 1 pre-existing unrelated failure: `vercel-cutover.test.mjs` (`384 !== 383`, `vercel.json` untouched) |
| `npm test` (smoke + 139 Node test files) | Default (81) | PASS | 958 passed, 0 failed, 3 env-gated skips (2 clearance live-mode tests passed in live batch) |
| `npm run seo:validate` | Default (81) | PASS | `bad pages = 0`, 82 pages checked |
| `npm run seo:schema` | Default (81) | PASS | `Checked 81 indexable pages, Errors: 0` |
| `npm run seo:links` | Default (81) | PASS | `Broken internal link instances \| 0` |
| Default CI Playwright suite (8 specs, 832 tests) | Default (81) | PASS | 790 passed, 0 failed, 42 skipped (12.6m) |
| `npm run test:mobile-qa` (Phase 14) | Default (81) | PASS | 6 passed, 0 failed (25.3s) |
| `npm run lhci` | Default (81) | PASS | `/` 0.97/1/1, `/contact-us/` 0.99/1/1, `/removalists-adelaide/` 0.96/1/1 (warn: LCP 4811ms > 2500ms) |
| `AUDIT_FAST_SOLID=1 npm run test:readability` | Default (81) | 1 LEGACY FLAG | 97 pages, 0 overflow, 0 solid contrast failures, 1 pre-existing legacy `/` carousel radio input at 320-430px (`scrollWidth === innerWidth`) |
| Visual review (24 PNGs at 1440/768/390) | Live (106) | PASS | Form label alignment & table caption fixes applied and visually re-verified |