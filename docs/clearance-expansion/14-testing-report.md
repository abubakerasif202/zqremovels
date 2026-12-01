# 14 — Testing report

## Baseline and comparable checks

| Check | Status and evidence |
|---|---|
| Locked dependency install | Passed on Node 22.23.1; npm reported three existing advisories and blocked the esbuild postinstall. Production build still succeeded. |
| Clean baseline build and unit suite | Passed: 619 Node tests across 77 files, plus moving quote API smoke. Baseline TypeScript also passed. |
| Clearance pricing, page registry and API | Independent temporary-copy run: 13/13. Tests cover invalid pricing and margins, GST cent rounding, non-double-counted disposal, approval gating, noindex default, rejected enquiries and mock accepted/duplicate results. |
| TDD | Pricing and intake modules first failed in the absence of an implementation. Preview browser regression reproduced an existing moving copy transform rewriting fixed-price clearance as hourly; the corrected generated output is explicitly asserted. |
| Candidate full Node suite | Passed: 632 tests across 80 files, plus moving quote API smoke. |
| Existing moving browser regression | Passed: 26 consent and conversion tests at 375 px using mock Web3Forms responses. No live submission. |
| TypeScript | `tsc --noEmit --pretty false` passed with the standalone Playwright configuration. No separate lint task is configured. |
| Default-off Vercel production simulation | Setting both the preview flag and Vercel production context emitted no clearance HTML or static assets. Nine reference hashes (including homepage, contact, prices, consultation, sitemap, robots and moving JS) matched baseline. |
| SEO validator | Passed for 80 reviewed existing pages; 79 sitemap page URLs and 65 image URLs. |
| Local preview links and SEO | 14 preview routes, apex canonicals, noindex/nofollow, 203 distinct per-page local href and asset targets resolved in the final preview. No clearance URL in 7 sitemap outputs. Independent reviewer also counted 289 resolved link occurrences. |
| Browser matrix | Passed 12/12 across Chromium 320/375, 768 tablet and 1440 desktop, WebKit mobile and Firefox desktop. Hub, FAQ, no moving event hooks, axe on the hub, keyboard invalid-focus and all six preview steps covered. |
| Live delivery, photo privacy, production tracking and indexing | **Not run**: no authorised intake or private photo provider configured, no remote deployment and no analytics or GBP account changes. |
| Local mobile Lighthouse (hub) | Performance 100, accessibility 100, best practices 100, SEO 69 (intentional noindex), LCP 0.90 s, CLS 0 and TBT 0 ms. Local lab only. |
| Field Web Vitals | **Not established**. Local Lighthouse is a lab check, not INP, ranking or customer evidence. Preview SEO score is intentionally penalised by noindex. |

Generated screenshots are linked from [the pull request draft](17-final-implementation-report.md).

## Native candidate review

Four lenses approved commit `b695176` for its disabled preview scope. Exact acknowledgement completed; no correction was requested or applied. The review does not approve live activation.

Advisories for separate work: the caller must build preview output before running the browser matrix; the preview build log can misleadingly say “tracked”; and a non-Vercel production environment must not inherit the preview flag. Before enabling intake, bound the response deadline even when an adapter ignores abort, test a stalled adapter, and honour `Retry-After` in the form without creating a new submission ID. The stalled-adapter advisory was independently reported by two lenses.

To reproduce the preview matrix, build with the flags in [the deployment checklist](15-deployment-checklist.md), then run `npx playwright test --config tests/clearance-playwright.config.ts` against the existing preview output.
