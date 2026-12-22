# ZQ Removals Adelaide — Implementation Progress

Updated: 2026-12-22 (UTC) / 2026-12-23 (AEDT)
Branch: `feat/zq-organic-seo-clearance-expansion`

## Completed Milestones

1. **`ea44fa5` — Baseline & Tracking**: Copied supplied copy/CSV exports (91 URLs, 18 cols) into gitignored `private/seo-baseline/`, pulled authenticated GSC data, created 6 tracking docs + `reports/ZQ_SEO_BASELINE.md`, `reports/ZQ_PAGE_ACTION_MATRIX.csv`, `reports/ZQ_KEYWORD_PAGE_MAP.csv`, `reports/ZQ_CLEARANCE_EXPANSION_MATRIX.csv`.
2. **`20d0bbc` — Moving Pages & Double-FAQ Cleanup**: Fixed double-FAQ guards in `scripts/build-site.mjs` and `scripts/seo-validate.mjs`, routed `clearance-guides/*` into `sitemap-guides.xml`, tightened core titles/descriptions in `site-src/pages.json` and `seo-v4.mjs`, fixed interstate typo and added 2 interstate FAQs, added clearance cross-links on office & furniture pages.
3. **`67f5d36` — Clearance Commercial Expansion**: Added `aged-care`, `white-goods`, `storage-unit` services + 3 regional hubs (`northern`, `southern`, `adelaide-hills`), expanded hub + all 8 existing services with `buyerOverview()`, expanded pricing guide (keeping single `$140` disclosure), added optional `authority` select on `site-src/content/clearance/quote.html`.
4. **`bc019bb` — Clearance Guides**: Added `site-src/data/clearance-guides.mjs` (`/clearance-guides/` hub + 8 distinct practical Adelaide/SA planning guides).
5. **`cc629cb` — Suburb Uniqueness & Internal Linking**: Added 14 unique 3-paragraph `suburbMoveBriefs` + expanded `port-adelaide`, upgraded 28 short non-pinned suburb titles, expanded `suburbClearanceContext` from 10 to 42 suburbs, added homepage `#property-clearance` discovery strip inside `<!-- zq:clearance-enabled -->`, rescued low-inbound pages (`door-2-door`, `queens-park`, `campbelltown`, `estimate-moving-volume`).
6. **`777bcbf` — Sitemap, Tests & History**: Updated `scripts/check-production-sitemap.mjs` (91 -> 106), created `tests/organic-seo-clearance-expansion.test.mjs`, synced `site-src/data/sitemap-content-history.json`.
7. **`9f704b8` — Accessibility & Copy Alignment**: Fixed `.clearance-scope` and list-item link contrast in `premium-site.css` (bringing all 10 Lighthouse routes to Accessibility 100 and 0 axe critical/serious violations), aligned hub description to match `/assessed quote/i`, separated `port-adelaide`/`Pennington` council wording.
8. **Milestone 7b (Reports & Exports)**: Regenerated `reports/zq-removals-website-copy-after.md`, `reports/zq-removals-seo-data-after.csv` (106 rows, 18 cols), `reports/ZQ_SEO_BEFORE_AFTER.csv` (106 rows, 18 cols), updated `reports/ZQ_PAGE_ACTION_MATRIX.csv`, wrote `reports/ZQ_MASTER_SEO_COMPLETION_REPORT.md`.

## Remaining

- Phase 8: Push isolated branch, create draft PR (no merge to `main`), inspect Vercel preview URL.
