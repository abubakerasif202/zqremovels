# ZQ Removals Adelaide — Implementation Progress

Updated: 2026-12-22 (UTC) / 2026-12-23 (AEDT)
Branch: `feat/zq-organic-seo-clearance-expansion`

## Completed Milestones

1. **`ea44fa5` — Baseline & Tracking**: Copied supplied copy/CSV exports (91 URLs, 18 cols) into gitignored `private/seo-baseline/`, pulled authenticated GSC data, created 6 tracking docs + `reports/ZQ_SEO_BASELINE.md`, `reports/ZQ_PAGE_ACTION_MATRIX.csv`, `reports/ZQ_KEYWORD_PAGE_MAP.csv`, `reports/ZQ_CLEARANCE_EXPANSION_MATRIX.csv`.
2. **`20d0bbc` — Moving Pages & Double-FAQ Cleanup**: Fixed double-FAQ guards in `scripts/build-site.mjs` and `scripts/seo-validate.mjs`, routed `clearance-guides/*` into `sitemap-guides.xml`, tightened core titles/descriptions in `site-src/pages.json` and `seo-v4.mjs`, fixed interstate typo and added 2 interstate FAQs, added clearance cross-links on office & furniture pages.
3. **`67f5d36` — Clearance Commercial Expansion**: Added `aged-care`, `white-goods`, `storage-unit` services + 3 regional hubs (`northern`, `southern`, `adelaide-hills`), expanded hub + all 8 existing services with `buyerOverview()`, expanded pricing guide (keeping single `$140` disclosure), added optional `authority` select on `site-src/content/clearance/quote.html`.
4. **`bc019bb` — Clearance Guides**: Added `site-src/data/clearance-guides.mjs` (`/clearance-guides/` hub + 8 distinct practical Adelaide/SA planning guides).
5. **`cc629cb` — Suburb Uniqueness & Internal Linking**: Added 14 unique 3-paragraph `suburbMoveBriefs` + expanded `port-adelaide`, upgraded 28 short non-pinned suburb titles, expanded `suburbClearanceContext` from 10 to 42 suburbs, added homepage `#property-clearance` discovery strip inside `<!-- zq:clearance-enabled -->`, rescued low-inbound pages.
6. **`777bcbf` — Sitemap, Tests & History**: Updated `scripts/check-production-sitemap.mjs` (91 -> 106), created `tests/organic-seo-clearance-expansion.test.mjs`, synced `site-src/data/sitemap-content-history.json`.
7. **`9f704b8`, `6f83869`, `55dfb06` — Accessibility, Exports & Draft PR #216**: Fixed `.clearance-scope` and list link contrast, generated initial after-exports and master report, opened Draft PR #216.
8. **Final Validation & Release Readiness Pass (pending commit/push in Step 6)**:
   - Fixed CodeQL `js/bad-tag-filter` alert in `tests/organic-seo-clearance-expansion.test.mjs` using `ultrahtml` AST traversal and added production sitemap guardrail regression test.
   - Fixed `migration/next-platform` sync scripts/route/tests so `npm run typecheck` passes cleanly (0 errors).
   - Verified Vercel Production clearance flags via `vercel env ls --project zq` and confirmed fail-closed `postbuild` guard (`scripts/check-production-sitemap.mjs`).
   - Added route-scoped `premium-clearance.min.css` (-42.5% clearance CSS, -11.3% general CSS), responsive clearance hero preloads, `fetchpriority="low"` on text-LCP font preloads, and HTTP gzip in `scripts/serve-site.mjs`.
   - Visually inspected 24 Playwright screenshots (desktop 1440 / tablet 768 / mobile 390); fixed form label baseline alignment on `/get-clearance-quote/`, table caption spacing, and archived concept `.btn.btn-primary` contrast (27 -> 0 failures).
   - Strengthened cross-links from `/property-clearance-adelaide/` and all 3 regional hubs to all 8 clearance guides.
   - Added `tests/clearance-conversion-journeys.spec.ts` (5 mocked E2E journeys x Chromium/Firefox/WebKit = 15/15 PASS).
   - Ran full WCAG 2.2 AA readability (125 pages, 0 failures), 3-run median Lighthouse (97-100 on all 10 priority routes), 3-engine cross-browser suite (348/0/12), live 106-page SEO/schema/links/sitemap/Node checks (20/20), default 81-page CI parity (`npm test` 958/0/3, 8 CI Playwright specs 790/0/42, mobile QA 6/6, `lhci` exit 0).
   - Regenerated final after-exports and authored `reports/ZQ_NEW_CLEARANCE_PAGES.md` and `reports/ZQ_FINAL_RELEASE_READINESS.md`.

## Remaining

- Commit logical groups, push to `origin/feat/zq-organic-seo-clearance-expansion`, update Draft PR #216 body, verify GitHub CI (`CodeQL`, `lighthouse`, `Vercel`) green, and await explicit owner approval before merging to `main`.