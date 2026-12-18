# Phase 14J: regression results

Date: 2026-12-19. Branch `seo/phase-14-authority-growth`, local build from the branch head.

| Check | Result |
|---|---|
| `npm run build` | Passed |
| `npm run seo:validate` | Passed, 82 pages |
| `npm test` (quote API smoke, then all `tests/*.test.{mjs,cjs}`) | 880 tests: 878 passed, 2 skipped, 0 failed (totalled from the per-file summaries in the log) |
| `node scripts/validate-structured-data.mjs site-dist` | 0 errors on 81 indexable pages |
| `node --test tests/phase14-internal-links.test.mjs` | 22 passed; crawl of the local build: 0 broken, 0 redirected, 0 orphan, 0 canonical mismatch |
| `node --test tests/phase14-clearance-growth.test.mjs` | 8 passed (3 fail on the pre-change generator) |
| `npx playwright test tests/mobile-seo-visual.spec.ts tests/conversion-tracking.spec.ts` at 360 and 1440 px | 80 passed, 12 skipped, 0 failed |
| `npm run test:mobile-qa` (8 viewports) | 6 passed |
| `npm run test:readability` | 97 pages. All 4 axe rule failures and all 27 solid-button contrast failures are on two `/premium-moving-concepts/` pages (noindex, excluded from the sitemap, untouched by Phase 14). The 1 clipped-control page was not identified in the output reviewed. See note below |
| Lighthouse (live, lab) | Performance 99 to 100 on 10 pages, see `lighthouse-results.md` |

Skipped tests: the 2 skips in `npm test` are conditional on environment flags (for example the indexed-clearance build test requires `ZQ_CLEARANCE_INDEXING=1`); 12 Playwright skips are viewport-conditional tests in the existing specs. I did not enumerate them individually.

**Readability note.** I compared the failures only by page path, not against a run on `origin/main`. The failing pages are concept routes that Phase 14 does not touch, so a Phase 14 cause is unlikely, but this is inference, not a measured baseline. The full readability run is slow (over 5 minutes); one run was started a second time to list pages and was still in progress when this was written.

## Coverage added in Phase 14 by area

| Area | Guard |
|---|---|
| Structured data | `tests/helpers/structured-data.mjs` validator; `phase14-structured-data.test.mjs` runs it on every indexable page of the build |
| Internal links, orphans, canonicals, redirects | `tests/helpers/link-graph.mjs`; `phase14-internal-links.test.mjs` |
| Clearance pricing consistency and form | `phase14-clearance-growth.test.mjs` |
| Conversion duplication, consent | existing `conversion-tracking.spec.ts` plus the new validation-error test; consent states covered in `tracking-v2.test.mjs` |
| Responsive layout, accessibility basics | `phase14-mobile-qa.spec.ts` |
| Sitemap, metadata | existing `seo:validate` and suites |

No existing test was weakened or edited to pass. Where an existing test pinned behaviour (estate related cards, breadcrumb arrays), the code was changed to fit it.
