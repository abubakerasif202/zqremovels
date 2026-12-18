# Phase 14 baseline

Date: 2026-12-19. Base: `origin/main` a9e42b6 (PR #197).

## Production

- Deployment `dpl_6tCHyMan5Eu9p9hhLYLvJAbaiLCK`, target production, READY, commit a9e42b6. No change since Phase 13.
- Rollback candidate: `dpl_2P3pJkgky43ryZUu4uAWtz8kvXb4` (b0c4d71).

## Live route status (HEAD, no redirect follow)

| URL | Status |
|---|---|
| / | 200 |
| /house-clearance-adelaide/ | 301 (legacy redirect, intentional) |
| /property-clearance-adelaide/ | 200 |
| /house-clearance-prices-adelaide/ | 200 |
| /deceased-estate-clearance-adelaide/ | 200 |
| /removalists-adelaide-prices/ | 200 |

## Phase 13 carry-over

- Node suite 836/836 and `seo:validate` passed at end of Phase 13.
- Not done in Phase 13 (now in scope): Playwright/Lighthouse/accessibility runs, GA4 conversion audit, schema audit, competitor research, preview deployment, internal-link graph.
- Monitoring dates retained: 25 Dec 2026 (7 day), 1 Jan 2027 (14 day), 15 Jan 2027 (28 day).
