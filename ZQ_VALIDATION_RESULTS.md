# ZQ Removals Adelaide — Validation Results

Updated: 2026-12-22 (UTC) / 2026-12-23 (AEDT)

| Check | Mode | Result | Notes |
| --- | --- | --- | --- |
| `npm run build` | Default (81) | PASS | Clean build |
| `npm test` (smoke + 139 files) | Default (81) | PASS | 957 pass, 0 fail, 3 env-gated skips |
| `npm run seo:validate` | Default (81) | PASS | `bad pages = 0`, 82 pages checked |
| `npm run seo:schema` | Default (81) | PASS | `Errors: 0`, 81 indexable pages |
| `npm run seo:links` | Default (81) | PASS | 0 broken, 0 redirected, 0 orphans, max depth 2 |
| `tests/mobile-seo-visual.spec.ts` | Default (81) | PASS | 24 pass, 0 fail, 12 small-phone-only skipped (system Chrome) |
| `node scripts/build-site.mjs --clearance-review` | Preview | PASS | Verified `noindex,nofollow` in cache output |
| `npm run build` | Live (106) | PASS | `106 required paths present in 106 unique URLs` |
| `npm run seo:validate` | Live (106) | PASS | `bad pages = 0`, 107 pages checked (pages:7, services:32, suburbs:46, guides:21) |
| `npm run seo:schema` | Live (106) | PASS | `Errors: 0`, 106 indexable pages |
| `npm run seo:links` | Live (106) | PASS | 120 crawled, 106 indexable, 17,969 links (2,895 contextual), 0 broken/redirect/orphan, depth 0:1 / 1:72 / 2:33 |
| Live focused test batch (5 files) | Live (106) | PASS | 47 pass, 0 fail, 0 skipped |
| `tests/conversion-tracking.spec.ts` | Live (106) | PASS | 28 pass, 0 fail (mocked Web3Forms, system Chrome) |
| 11-viewport + `axe-core` QA | Live (106) | PASS | 143/143 checks, 0 overflow, 0 broken images, 0 console/page errors, 0 axe critical/serious |
| Lighthouse lab audit (10 routes) | Live (106) | PASS | Accessibility 100 on all 10; SEO 100 on all 9 indexable (69 on noindex quote); CLS 0; TBT 0–121ms; Perf 83–93 |
| After-exports regeneration | Live (106) | PASS | 106 rows, 15 new, 0 dupTitles, 0 dupDescs, 0 missingH1, 0 missingAlt |
| `npm run test:readability` | Default | BLOCKED | Playwright 1.60.0 expects `chromium_headless_shell-1223` (system Chrome/chromium-1260 installed) |
| `test:cross-browser:quick` (FF/WebKit) | Live | BLOCKED | Same Playwright bundled binary mismatch |
