# Phase 14G: Lighthouse results

Date: 2026-12-19. Target: live production (`https://zqremovalsadelaide.com.au`, deployment from commit a9e42b6). Tool: Lighthouse 13.5 from `node_modules`, performance category only, headless Chrome on one Windows machine with Lighthouse's default throttling (mobile preset: simulated slow 4G, 4x CPU slowdown; desktop preset). 3 runs per page and form factor; the table shows medians. Raw samples: `lighthouse-live-baseline.json`. Runner: `scripts/lighthouse-matrix.mjs`.

## Limits

- **Lab data, not field data.** The Chrome UX Report has no data for this origin (too little traffic), so no real-user Core Web Vitals exist to report. INP is not measured by Lighthouse; TBT is the lab proxy.
- One machine and one network path; absolute numbers will differ elsewhere. Compare only like with like.
- The 10 pages are representative, not exhaustive: home, main moving pages, price, same-day, office, house, Hills suburb, contact, and two clearance pages.
- Accessibility, SEO and best-practice categories were not run here; `npm run lhci` covers accessibility and SEO against local output.

## Medians

### Mobile

| Page | Perf | FCP ms | LCP ms | CLS | TBT ms | Speed Index ms | TTFB ms | KB | Req |
|---|---|---|---|---|---|---|---|---|---|
| / | 99 | 1358 | 2183 | 0.000 | 0 | 1358 | 8 | 280 | 16 |
| /removalists-adelaide/ | 99 | 1360 | 2110 | 0.000 | 0 | 1360 | 8 | 278 | 17 |
| /removalists-adelaide-prices/ | 99 | 1362 | 2037 | 0.000 | 0 | 1362 | 8 | 213 | 14 |
| /same-day-removalists-adelaide/ | 99 | 1359 | 2109 | 0.000 | 0 | 1359 | 7 | 209 | 16 |
| /office-removals-adelaide/ | 99 | 1359 | 2034 | 0.000 | 0 | 1359 | 8 | 202 | 14 |
| /house-removals-adelaide/ | 99 | 1358 | 2108 | 0.000 | 0 | 1358 | 8 | 214 | 16 |
| /removalists-adelaide-hills/ | 100 | 1207 | 1666 | 0.000 | 0 | 1207 | 7 | 210 | 16 |
| /contact-us/ | 100 | 1059 | 1659 | 0.000 | 0 | 1059 | 7 | 158 | 14 |
| /property-clearance-adelaide/ | 100 | 1065 | 1590 | 0.000 | 0 | 1065 | 8 | 142 | 10 |
| /house-clearance-prices-adelaide/ | 100 | 1058 | 1583 | 0.000 | 0 | 1058 | 8 | 137 | 10 |

### Desktop

| Page | Perf | FCP ms | LCP ms | CLS | TBT ms | Speed Index ms | TTFB ms | KB | Req |
|---|---|---|---|---|---|---|---|---|---|
| / | 100 | 355 | 471 | 0.000 | 0 | 430 | 8 | 638 | 17 |
| /removalists-adelaide/ | 100 | 451 | 526 | 0.000 | 15 | 462 | 8 | 278 | 17 |
| /removalists-adelaide-prices/ | 100 | 328 | 451 | 0.000 | 0 | 363 | 8 | 213 | 14 |
| /same-day-removalists-adelaide/ | 100 | 383 | 503 | 0.001 | 3 | 396 | 8 | 209 | 16 |
| /office-removals-adelaide/ | 100 | 365 | 484 | 0.000 | 6 | 412 | 8 | 202 | 14 |
| /house-removals-adelaide/ | 100 | 328 | 469 | 0.000 | 0 | 332 | 8 | 214 | 16 |
| /removalists-adelaide-hills/ | 100 | 345 | 486 | 0.023 | 5 | 370 | 8 | 210 | 16 |
| /contact-us/ | 100 | 341 | 377 | 0.000 | 0 | 341 | 8 | 158 | 14 |
| /property-clearance-adelaide/ | 100 | 290 | 370 | 0.000 | 0 | 290 | 8 | 142 | 10 |
| /house-clearance-prices-adelaide/ | 100 | 286 | 366 | 0.000 | 0 | 289 | 7 | 137 | 10 |

## Findings

- Performance scores are 99 to 100 on every page and both form factors.
- Mobile LCP is 1.58 to 2.18 s, under the 2.5 s target. The slowest pages are the home and the five main moving pages (about 2.0 to 2.2 s); clearance and contact pages are about 1.6 s.
- CLS is 0 on every page except desktop Hills (0.023, still under the 0.1 target; one page, one form factor, not pursued).
- TBT is 0 to 15 ms. TTFB is 7 to 8 ms (CDN edge).
- Page weight is 137 to 280 KB on mobile with 10 to 17 requests, well inside the 150 KB JS and 30 KB CSS budgets for landing pages in the project rules (script and CSS sizes were not itemised). The desktop home loads 638 KB against 280 KB on mobile (larger imagery for wide screens).

## Decision: no performance changes

Every measured page already meets the targets, so changing images, fonts, CSS or JS would add regression risk with no measured benefit. No before/after pair exists because nothing was changed. If a later change touches the hero or fonts, rerun this matrix and compare against `lighthouse-live-baseline.json`.

Candidate for later, unproven: the home and moving pages' mobile LCP (2.0 to 2.2 s) is about 0.5 s slower than the clearance pages (1.6 s); the difference points at the hero image on the moving layout. Investigate only if field data ever shows a problem.
