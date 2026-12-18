# Phase 14 progress tracker

Branch: `seo/phase-14-authority-growth`
Worktree: `C:\Users\abuba\zqremovels-worktrees\phase14` (based on `origin/main` a9e42b6, 2026-12-19).
Resume rule: read this file first; do not redo items marked DONE.

## Status

| Section | Scope | Status |
|---|---|---|
| 14 setup | Worktree, baseline, tracker | DONE |
| 14A | GA4 conversion tracking audit | DONE (audit + validation-error event); clearance tracking BLOCKED on owner evidence; generate_lead→GA4 is open PR #162 |
| 14B | Structured data audit + validator | DONE (1 live error, /house-clearance-prices-adelaide/ lacks any business reference; fix scheduled in 14E) |
| 14C | Internal link graph | NOT STARTED |
| 14D | Competitor intelligence | NOT STARTED |
| 14E | Clearance growth | NOT STARTED |
| 14F | Local SEO / GBP | NOT STARTED |
| 14G | Lighthouse / CWV | NOT STARTED |
| 14H | Mobile UX / conversion QA | NOT STARTED |
| 14I | Search Console monitoring | NOT STARTED |
| 14J | Regression infrastructure | NOT STARTED |

## Confirmed facts (2026-12-19)

1. Production runs commit a9e42b6 (Vercel deployment `dpl_6tCHyMan5Eu9p9hhLYLvJAbaiLCK`, READY). It is unchanged since Phase 13.
2. Previous known-good deployment for rollback: `dpl_2P3pJkgky43ryZUu4uAWtz8kvXb4` (b0c4d71).
3. The site is a static generator (`scripts/build-site.mjs`, `site-src/`), not Astro-only or Next.js. Vercel project `zq` (team `abubakerasif202s-projects`).
4. Live status checks: `/` 200, `/property-clearance-adelaide/` 200, `/house-clearance-prices-adelaide/` 200, `/deceased-estate-clearance-adelaide/` 200, `/removalists-adelaide-prices/` 200, `/house-clearance-adelaide/` 301 (redirect).
5. Open PRs not touched: #196, #178, #165, #162.
6. Original checkout `seo/serp-ctr-titles` has uncommitted changes and was left alone.
7. Node v22.24.0; `npm ci` succeeded in the worktree.

8. GA4 property for G-MNHNPP0087 is `535181314`. 28-day data (21 Nov to 18 Dec): no `generate_lead`, `quote_click` or `email_click`; only Enhanced Measurement events plus 1 `phone_click`.
9. Clearance layout loads no consent or analytics BY DESIGN (gate `consentedAnalytics` in `lib/clearance/activation.server.mjs`). Never set `ZQ_CLEARANCE_ANALYTICS=1` or add tags to that layout: an unmet requested capability makes `clearanceBuildMode` return `off` in production and removes the clearance pages.
10. Windows notes: use the PowerShell tool (Git Bash has no PATH here). Playwright Chromium was installed with `npx playwright install chromium`. Build takes about 5 s. Tracking spec: `npx playwright test tests/conversion-tracking.spec.ts --project="Desktop Chrome (1440px)" --project="Mobile Chrome (360px)"` (56 pass).

## 14A result

- Added `trackQuoteValidationError` (analytics.mjs) wired to native `invalid` events in `site.js`; field name only; tests: `tests/phase14-quote-validation-error.test.mjs` (3) and a Playwright test.
- Docs: ga4-conversion-audit.md, event-specification.md.
- Open owner items: merge PR #162 only after Google Ads GA4-imported `generate_lead` is Secondary; supply clearance consented-analytics evidence (draft PR #165).

## 14B result

- Validator: tests/helpers/structured-data.mjs; CLI: npm run seo:schema; tests/phase14-structured-data.test.mjs (9 pass). 81 local indexable pages: 0 errors. 91 live sitemap URLs: 1 error (house-clearance-prices page has no business reference).
- Clearance layout skips the generator business block by design (build-site.mjs buildHeadHtml): fix with 14E.
- Doc: structured-data-audit.md.

## Next actions

1. 14C: internal link crawler over site-dist (graph csv + audit md), then add contextual links and regression tests.
