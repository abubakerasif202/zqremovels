# Phase 14: final report

Date: 2026-12-19. Branch `seo/phase-14-authority-growth` (9 commits ahead of `origin/main` a9e42b6 at the time of writing, 33 files, about 3,300 added lines, mostly tests and docs). **Not merged, not deployed, no external account changed.**

## Result by task

| Task | Previous condition | Implemented change | Verification evidence | Remaining risk | Status |
|---|---|---|---|---|---|
| 14A GA4 conversion tracking | Quote validation errors not reported; no event spec; GA4 receives no `generate_lead` | Audit, event specification, new `zq_quote_validation_error` (field name only, consent-gated) | 3 unit tests, 1 Playwright test (56 passed with the existing suite); GA4 property data read | `generate_lead` to GA4 is open PR #162 and needs the owner to set any Ads import of it to Secondary first; clearance pages have no analytics by design; paired dataLayer pushes not de-duplicated without a GTM export | Done; two items blocked on the owner |
| 14B Structured data | No reusable validator | Validator and CLI; audit of 81 local and 91 live pages | 9 tests; 0 errors locally; 1 live error found | Live error fixed only after deploy; 72 pages have a long-sentence `priceRange` (enhancement) | Done |
| 14C Internal links | No graph or regression guard | Crawler, CSV and audit, link-floor tests | 22 tests; live crawl of 96 pages: 0 broken, 0 redirected, 0 orphans | Moving-page links not edited (owner approval) | Done |
| 14D Competitors | None | Analysis of 5 of 16 queries, 1 Maps query, 13 competitor pages | `competitor-analysis.md` | 11 queries not run (credits); no paid-ad data; no traffic or backlink metrics | Done with limits |
| 14E Clearance growth | Thin contextual links; one page without business reference | Generator edits; contextual referrers up on 4 pages (estate 4 to 6, commercial 3 to 6, pre-sale 3 to 6, rental 5 to 6) | 8 new tests (3 fail on old code); related suites 131 run, 0 failed | Benefit unproven until deploy and recrawl; homepage, nav, suburb links deferred; analytics and real photos need the owner | Done at generator level |
| 14F Local SEO and GBP | Unknown | Consistency checklist, 7 listing options, 8 post drafts, review templates | All linked routes 200; costs quoted from provider pages | Live GBP not re-read (browser missing, supplier error); hours conflict and legacy link need the owner; nothing published | Drafts only |
| 14G Lighthouse | No Phase 14 baseline | Matrix runner; live baseline 10 pages x 2 form factors x 3 runs | Performance 99 to 100; mobile LCP 1.58 to 2.18 s; CLS 0 to 0.023 | Lab only; no CrUX data exists for the site; no changes made because none were needed | Done |
| 14H Mobile UX | No 8-viewport matrix | Spec and config at 320, 360, 390, 412, 768, 1024, 1440, 1920 | 6 of 6 passed; no real enquiry sent | Calculator UI, Safari and Firefox, real devices not run | Done with limits |
| 14I Search Console | Baseline only in Phase 13 | Monitoring record and review dates | 28-day totals pulled (69 clicks, 13,286 impressions, position 31.3) | No gain can be claimed before 25 Dec; only top 25 queries pulled | Done |
| 14J Regression | Partial | New suites for links, schema, clearance, mobile | `npm test` 880 tests: 878 pass, 2 skipped, 0 fail; `seo:validate` 82 pages; 80 Playwright passed | Readability audit reports failures only on noindex premium concept pages; not compared with a base run | Done |

## Files changed outside docs

`analytics.mjs`, `site.js`, `site-src/data/clearance-pages.mjs`, `package.json` (3 scripts), `playwright.phase14.config.ts`, `scripts/internal-link-graph.mjs`, `scripts/lighthouse-matrix.mjs`, `scripts/validate-structured-data.mjs`, `tests/conversion-tracking.spec.ts`, and 7 new or helper test files. Only `analytics.mjs`, `site.js` and `clearance-pages.mjs` affect the shipped site.

## Unresolved issues and owner decisions

1. Merge PR #162 (accepted leads to GA4) only after setting any Google Ads GA4-imported `generate_lead` to Secondary.
2. Clearance analytics needs `consentedAnalytics` evidence (draft PR #165). Enabling it by other means switches the live clearance pages off.
3. Google Business Profile: hours (7am to 7pm versus 24/7), quote link still on `zqremovals.au`, stale description price, address display, add "House clearance service" as a category.
4. Real, owner-approved before-and-after job photos for the clearance pages.
5. Approve or decline linking clearance from the homepage, main nav, suburb pages and guides.
6. GA4 stream still carries the legacy zqremovals.au URI; a GTM container export is needed to de-duplicate paired dataLayer pushes safely.
7. Decide on AFRA membership and the lead-marketplace directories.

## Deployment readiness

Ready for review. The branch builds, passes validation and tests locally, and the shipped-code change is small (one analytics event and clearance schema and links). Production still runs a9e42b6. Rollback: see `rollback-plan.md` (known-good deployments `dpl_6tCHyMan5Eu9p9hhLYLvJAbaiLCK` and `dpl_2P3pJkgky43ryZUu4uAWtz8kvXb4`). PR #198 is open. CodeQL raised one high alert (double entity decoding in `tests/helpers/link-graph.mjs`); fixed in 5bc7aa6 and CodeQL now passes. The Vercel preview build completed; its pages were not inspected. The `lighthouse` CI job was still pending at the last check.
