# Phase 14: rollback plan

Nothing from Phase 14 is deployed. The branch `seo/phase-14-authority-growth` is local until a pull request is opened, and nothing has been merged or promoted.

## Known-good production

- Current production: deployment `dpl_6tCHyMan5Eu9p9hhLYLvJAbaiLCK`, commit a9e42b6 (Phase 13, PR #197), state READY when checked on 2026-12-19.
- Previous known-good: deployment `dpl_2P3pJkgky43ryZUu4uAWtz8kvXb4`, commit b0c4d71.

## What Phase 14 changes in production

| Change | Files | Effect if live |
|---|---|---|
| `zq_quote_validation_error` event | `analytics.mjs`, `site.js` | One extra consented analytics event when a quote form is rejected by native validation. Field name only, no values |
| Clearance schema and links | `site-src/data/clearance-pages.mjs` | `publisher` on the pricing guide's WebPage node; extra links between clearance pages and a sentence on the pricing guide and estate page |
| Tests, scripts, docs, configs | `tests/`, `scripts/`, `docs/`, `package.json`, `playwright.phase14.config.ts` | No runtime effect on the site |

## Rollback options, smallest first

1. **Before merge:** close the pull request. Nothing is live.
2. **After merge, before or after deploy:** revert the merge commit on `main` (`git revert -m 1 <merge-sha>`), then let Vercel build. This restores the Phase 13 behaviour. A revert is a new commit, not a force-push.
3. **Fastest, no build:** promote the previous deployment `dpl_6tCHyMan5Eu9p9hhLYLvJAbaiLCK` (or `dpl_2P3pJkgky43ryZUu4uAWtz8kvXb4`) in the Vercel dashboard or with `vercel rollback`. This is a production action and needs the owner's explicit approval. Project: `zq`, team `abubakerasif202s-projects`.

## Partial rollback

- Analytics event only: revert the `analytics.mjs` and `site.js` hunks (commit e61c79d). The related Playwright test in `tests/conversion-tracking.spec.ts` must be reverted with it.
- Clearance changes only: revert commit db32231. The new test `tests/phase14-clearance-growth.test.mjs` must be reverted with it, since it asserts the new links and schema.

## Verify after any rollback

`npm run build`, `npm run seo:validate`, then confirm `/`, `/contact-us/`, `/property-clearance-adelaide/` and `/house-clearance-prices-adelaide/` return 200 and the canonical host is the apex.

## Risks that rollback does not fix

Google may have crawled changed pages before a rollback; recrawl is Google's schedule. The clearance pages are only generated in a production Vercel build with the clearance readiness evidence; a rollback does not change that gate.
