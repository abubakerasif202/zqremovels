# Phase 14I: Search Console monitoring

Date: 2026-12-19. Source: Search Console property `sc-domain:zqremovalsadelaide.com.au` through the gsc-magic connector (web search, Australia not filtered separately). Search Console data lags 2 to 3 days, so the latest complete day used is 2026-12-16.

## No gains can be claimed yet

Phase 13 went live on 2026-12-18. The newest data (to 2026-12-16) predates it, so nothing below measures Phase 13 or Phase 14. Any difference from the baseline is pre-existing movement and normal variation on a very small sample.

## Property totals, two comparable 28-day windows

| Window | Clicks | Impressions | CTR | Avg position |
|---|---|---|---|---|
| Phase 13 baseline: 10 Nov to 7 Dec 2026 | 56 | 9,095 | 0.6157% | 30.03 |
| Latest available: 18 Nov to 16 Dec 2026 | 69 | 13,286 | 0.52% | 31.3 |

The windows overlap by 20 days and sit before the deployment. Impressions rose and CTR and position were flat to slightly lower. At 69 clicks this is within noise; do not read it as a trend.

## Monitored queries, latest window (18 Nov to 16 Dec)

Only the top 25 query rows were pulled; the connector marked the result truncated, and Google withholds rare queries, so the list is not the full query set.

| Query | Clicks | Impressions | Position |
|---|---|---|---|
| zq removals (brand) | 13 | 63 | 1.5 |
| house clearance adelaide | 3 | 13 | 29.8 |
| house clearances adelaide | 2 | 4 | 8.0 |
| property clearance | 1 | 16 | 43.0 |
| property clearance services | 1 | 12 | 23.1 |
| removalists adelaide | 2 | 43 | 20.1 |
| cheap removalists adelaide | 2 | 122 | 13.5 |
| commercial removalists adelaide | 2 | 46 | 21.4 |
| adelaide hills removals | 2 | 128 | 9.9 |
| removalists adelaide prices | 1 | 136 | 17.1 |
| same day removalists | 1 | 262 | 18.1 |
| same day movers | 1 | 71 | 33.5 |

Clearance queries are already earning clicks at position 8 to 30 on tiny impressions. This agrees with 14D, where ZQ did not appear in the top 10 for the same queries on one SERP check; the two are different measurements (Search Console averages over a month and many locations).

## Segments not pulled

Page-level, mobile versus desktop, suburb-page and enquiry segments were not queried in this pass. Pull them at each review date from the same property so that all three reviews use identical filters. Consented enquiry counts are not available from this connector.

## Core Web Vitals field data

The Chrome UX Report has no origin-level data for this site (too little Chrome traffic in 28 days). Field Core Web Vitals therefore cannot be reported, and 14G is lab-only.

## Review schedule (kept from Phase 13)

| Date | Review | What to compare |
|---|---|---|
| 25 Dec 2026 | 7-day | Technical health: indexing of the pages changed in Phase 13, sitemap, 404s, any change in coverage |
| 1 Jan 2027 | 14-day | Early query and landing-page shifts for the monitored queries above |
| 15 Jan 2027 | 28-day | Full window versus the 10 Nov to 7 Dec baseline (planning range 80 to 120 clicks, 10,000 to 13,000 impressions, 0.8% to 1.0% CTR, position below 28) |

Pull the same dimensions each time and annotate seasonality. Christmas and New Year will depress moving demand, so the 14-day review in particular should not be read as a ranking change without checking impressions.

## Rules carried forward

- Do not rewrite recently changed titles without new evidence from these reviews.
- Keyword overlap between pages has not shown harmful competition (Phase 13 verdict, 2026-12-18); keep it that way unless a review shows two ZQ pages swapping position for one query.
- The legacy sitemap endpoint stays in place.
- The checklist guide redirect has a documented Vercel trailing-slash limitation. No global URL configuration change was made to remove its extra hop, and none should be made for that reason.
