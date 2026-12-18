# Phase 16: Production Rollback & Recovery Plan

Date: 2026-12-19. Target release branch: `seo/phase-16-production-authority` (integrating Phase 14 `33c1c76`, Phase 15 `787ff8a`, and Phase 16 work over `origin/main` `a9e42b6`).

## 1. Verified Production & Previous Deployment Anchors

- **Current Live Production (`main`):** commit `a9e42b630646a8d650244197865ae5ec20c11dc3` (Phase 13, PR #197) — Vercel deployment `dpl_6tCHyMan5Eu9p9hhLYLvJAbaiLCK`.
- **Prior Verified Production Deployment:** commit `b0c4d71` — Vercel deployment `dpl_2P3pJkgky43ryZUu4uAWtz8kvXb4`.
- **Held Analytics PR (untouched):** PR #162 (`fix/ga4-accepted-lead-event`).

## 2. Instant Vercel Rollback (< 2 minutes, no code rebuild)

If an issue is discovered immediately after a future merge/promotion of Phase 16:

1. In Vercel Dashboard (`zqremovels`), promote prior verified deployment **`dpl_2P3pJkgky43ryZUu4uAWtz8kvXb4`** (or whichever deployment SHA preceded Phase 16 merge, e.g. `dpl_6tCHyMan5Eu9p9hhLYLvJAbaiLCK` for `a9e42b6`) back to Production, **or** via CLI (only with explicit owner approval):
   ```powershell
   vercel rollback dpl_6tCHyMan5Eu9p9hhLYLvJAbaiLCK --yes
   ```
2. Verify `https://zqremovalsadelaide.com.au/` returns HTTP `200` and `/` + `/contact-us/` + `/sitemap.xml` match pre-release output.

## 3. Full Git Revert (Clean PR-based recovery)

If merged into `main` via squash or merge commit `<merge_sha>`:

```powershell
git checkout main
git pull origin main
git revert -m 1 <merge_sha>   # omit -m 1 if squash-merged
npm ci
npm run build
npm run seo:validate
npm test
git push origin main
```

## 4. Selective / Component-Level Rollback

Phase 16 changes are isolated into discrete commits so individual changes can be reverted without unwinding Phase 14/15 or other improvements:

| Scope | Revert Action | Risk / Side Effect |
|---|---|---|
| Clearance content authority, SA disposal links, planner links & gated suburb clearance context | Revert commit `feat(clearance): deepen clearance content authority, SA disposal links and planner discovery` (`site-src/data/clearance-pages.mjs`, `site-src/resources/registry.mjs`, `site-src/data/seo-v4.mjs`, `tests/phase16-clearance-authority.test.mjs`) | Restores Phase 15 clearance FAQs/suburb copy cleanly; preserves redirects and schemas |
| Clearance assessment optional fields & 320px package stack CSS | Revert commit `feat(conversion): refine clearance assessment fields and fix 320px quote package overlap` (`site-src/content/clearance/quote.html`, `clearance-quote.mjs`, `premium-site.css`, `src/styles/premium-site.css`, `tests/phase16-conversion-optimisation.test.mjs`) | Reverts optional `propertyType`/`access`/`retain` fields and `<375px` `.quote-package-rate` stacking; keeps Web3Forms contract intact |
| Isolated GA4 clearance acceptance helper | Revert commit `feat(analytics): isolate consented GA4-only clearance acceptance tracking contract` (`clearance-analytics.mjs`, `tests/clearance-analytics.test.mjs`) | Zero production impact either way (`clearance-analytics.mjs` is unreferenced in `site-dist/`) |

## 5. Emergency Clearance Circuit Breaker

Because clearance availability stays governed by `lib/clearance/activation.server.mjs`, setting `ZQ_CLEARANCE_PUBLIC_PAGES=0` or unsetting clearance env vars in Vercel immediately disables clearance routes (`off` mode) on rebuild without touching source code or moving-quote flows.

## 6. Post-Rollback Verification Checklist

1. `curl.exe -I https://zqremovalsadelaide.com.au/` -> HTTP `200`, `x-robots-tag` absent.
2. `curl.exe -I https://zqremovalsadelaide.com.au/house-clearance-adelaide/` -> `301` to `/property-clearance-adelaide/`.
3. `curl.exe -I https://zqremovals.au/contact-us/` -> `308` to `https://zqremovalsadelaide.com.au/contact-us/`.
4. `curl.exe -s https://zqremovalsadelaide.com.au/sitemap.xml | Select-String "sitemap-"` -> HTTP `200`, valid apex sitemap index.
5. `npm test` + `npm run seo:validate` green on reverted `main`.
