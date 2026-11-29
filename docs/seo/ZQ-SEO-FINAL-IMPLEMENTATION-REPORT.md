# ZQ Removals: SEO implementation report (2026-11-30)

## Summary

The unfinished SEO repair (37 modified files) was recovered, moved onto `origin/main` at `7bb0a50`, corrected and extended. The recovered work was not releasable: it had 8 failing node tests, shifted the page on first visits, and drew the site header over the new privacy notice. Those are fixed.

Parts of the original brief are **not done**. They are listed under "Not completed". No ranking outcome is promised.

## Audit score and method

The brief cites an earlier score of 85/100. Its method is not recorded in this repository and it was not re-scored, so there is no comparable "after" score. The measurable before and after values are below.

| Measure | Before | After |
|---|---|---|
| Node tests (clean `origin/main`) | 581 pass, 0 fail | 595 pass, 0 fail |
| Node tests (recovered work) | 579 pass, 8 fail | 595 pass, 0 fail |
| SEO validation | 80 pages, 79 sitemap URLs | 80 pages, 79 sitemap URLs, 0 bad pages |
| Image sitemap entries | 79 | 65 (repeated logo and agency artwork removed) |
| Playwright, Chromium, 8 projects | not run | 357 pass, 147 skipped by configuration, 0 fail |
| First visit, 3 engines x 11 widths x 4 pages | not run | 132 combinations, 0 problems |

### Lighthouse, median of 3, local build, no consent cookie

Both builds used the same local gzip server. Measured before the final change that turned the notice title into a paragraph. These are lab results, not field Core Web Vitals.

| Page | Mobile performance | Mobile LCP (ms) | Desktop performance | Desktop LCP (ms) |
|---|---|---|---|---|
| Home | 95 to 98 | 2335 to 2261 | 100 to 100 | 724 to 728 |
| Prices | 98 to 98 | 2257 to 2233 | 100 to 100 | 486 to 485 |
| Contact | 99 to 99 | 1955 to 1880 | 100 to 100 | 447 to 466 |

Accessibility, best practices and SEO scored 100 on every page, in both builds and form factors. CLS was 0. On the home page the reported LCP element changed from the `h1` to the hero section. Full values: `reports/seo/2026-11-29/lighthouse-median-of-3.json`.

## Defects confirmed and repaired

| Defect | Repair |
|---|---|
| Large-truck prices presented as the whole price list | One source in `site-src/data/business.mjs`, hourly equivalents added, scoped copy labelled "Large truck" |
| `llms.txt` had no price list; `pricing.md` and `llms-full.txt` omitted the small truck | All three packages and the call-out charge |
| Contact and landing quote forms offered no small truck | Added, with crew confirmed in the quote; chat crew choices and AI chat prompt updated |
| Inaccurate "From $75" (Toorak Gardens title, Unley Park description) | "From" claim removed |
| `serviceType` on `MovingCompany`; two different shapes for one business `@id` | Property removed; one shared `areaServed`. Suburb detail stays on `Service` and `WebPage` |
| Cost guide structured headline differed from its H1 | Headline and breadcrumb follow the H1 |
| H2 ahead of the H1 on moving guides | Guide contents moved below the hero |
| Internal heading "Priority money pages" published in `llms.txt` | Renamed |
| Old promotional images with outdated branding and wrong alt text | Replaced with existing illustrative artwork described as illustrations |
| Large truck-selector artwork download | Responsive 768, 1440 and 1760 px variants |
| Six near-identical suburb introductions (Grange, West Beach, St Peters, Linden Park, Goodwood, Woodcroft) | Introductions only, worded as things to check. Page-level repetition remains (see "Not completed") |
| Floating privacy notice covered quote and call buttons | Notice sits in the page; only the opened settings panel floats |
| Recovered notice caused CLS 0.136 to 0.325 with JavaScript delayed 1.2 s | Revealed during HTML parsing; CLS 0 |
| Recovered notice was overlapped by the home page header | Header starts below the notice |
| Chat button covered quote or call buttons at 375 and 390 px | Button and "Privacy choices" lift clear and stay visible |

## Decisions and changed expectations

- The owner decision of 2026-11-21 limits the $65 rate in page copy to six pages. It still applies. Quote forms are the one widening, because this brief asks for every form to offer all packages.
- Some suburb search descriptions quote only the crew-based large-truck prices. Their wording is pinned by earlier tests and they were left to be measured.
- Existing assertions changed on purpose: `llms.txt` heading, cost guide breadcrumb, Toorak Gardens title, $65 allowlist (quote forms excluded), contact form label count (15 to 16) and the truck artwork check. The artwork check now requires an approved variant at least as wide as it is drawn.
- New guards: `tests/pricing-drift.test.mjs`, `tests/full-seo-followups.test.mjs`, `tests/quote-overlay-layout.spec.ts`.

## Search Console

Source: `reports/seo/2026-11-29/gsc-analysis.md` and `gsc-summary.json`. Latest 28 days is 1 to 28 November 2026; recent days may be provisional. Earlier periods are derived by subtraction.

| Clicks / impressions | Latest 28 | Previous 28 | Latest 90 | Previous 90 |
|---|---|---|---|---|
| New domain | 40 / 6,424 | 31 / 6,629 | 90 / 16,735 | no comparable history |
| Legacy domain | 1 / 213 | 3 / 1,059 | 25 / 6,736 | 171 / 28,568 |

- Combined 90-day clicks fell 34% and impressions 18%. The cause is not established.
- These figures predate this release and say nothing about its effect.
- "office removalists adelaide": 85 impressions, average position 3.9, no clicks. Check the live results page before editing.
- The prices page had 552 impressions at position 13.7 and shares price queries with the cost guide.
- Mobile 23 clicks, desktop 16, tablet 1. All 40 were from Australia.
- 14 priority URLs were indexed with matching Google-selected canonicals.
- Legacy contact URLs carrying booking parameters still appear. Possibly an old Google Business Profile link; check the profile.

## Keyword to page mapping

The full list is `reports/seo/2026-11-29/keyword-to-page.csv`. No new page is proposed; every priority intent already has one.

| Intent | Page |
|---|---|
| General Adelaide removalists | `/` and `/removalists-adelaide/` (check overlap before retitling) |
| Prices and cost | `/removalists-adelaide-prices/`; the cost guide covers cost factors and links to it |
| Cheap or affordable | `/cheap-removalists-adelaide/` |
| Furniture | `/furniture-removalists-adelaide/` |
| Office and commercial | `/office-removals-adelaide/` |
| Piano | `/services/piano-movers-adelaide/` (confirm accepted piano types) |
| Interstate | `/interstate-removals-adelaide/` and the existing route pages |

## Competitors

Reviewed from public pages on 2026-11-29 with a US-based search tool, so nothing here is a Google ranking. Adelaide operators, national carriers and quote marketplaces were compared.

- Some competitors state minimum hire terms or worked minimum spends. ZQ's reviewed pages leave minimum hire to the quote. Publish a term only once the owner confirms it.
- Lower headline prices exist, so ZQ should not claim to be the cheapest.
- Some competitors show truck capacity tables. ZQ could add one from verified vehicle data.
- ZQ's insurance page gives no policy details. Add only verified ones.
- Backlinks, Google Business Profiles and competitor mobile performance were not measured.

## Technical crawl and redirects

A GET-only crawl of production before this release (`reports/seo/2026-11-29/crawl.md`) found all 79 sitemap pages returning 200 with self-referencing apex canonicals, unique titles and descriptions, no accidental `noindex`, no broken internal links and a real 404 for unknown URLs.

`/adelaide-moving-guides/moving-house-checklist-adelaide` without a trailing slash still takes two hops from the legacy hosts over HTTPS (three over HTTP). The first hop adds the slash, which matches `trailingSlash: true` in `vercel.json`; the second changes host. Query strings are preserved. It was not changed. DNS, email records and domain bindings were not touched.

## Not completed

- Suburb content: **largely unresolved.** Only six introductions changed. An independent five-word similarity check on Grange and West Beach moved only from 0.58 to 0.55. The bodies need page-level rewrites based on verified local facts, and the other priority suburbs were not touched.
- Conversion tracking: existing automated conversion tests pass; no separate GA4 or Google Ads account audit was done.
- ESLint: not run. TypeScript (`tsc --noEmit`) passes.
- INP and field Core Web Vitals: not measured.
- Image replacement: no new photography; existing generated artwork was reused. `docs/stitch-integration/recon.md` records that the scenes in `media/` are AI-generated and that none is verified ZQ photography.
- The chat button moves clear of buttons, but not of form fields, and stays put if there is no clear space.
- The older audit score was not recalculated.

## Owner actions

1. Confirm or remove the home page "inc. GST" calculator label and "Blankets, straps & GST" text. Nothing in the repository confirms them. They were not changed.
2. Decide whether $65 should appear in page copy beyond the pages allowed on 2026-11-21.
3. Confirm accepted piano types, including grand pianos.
4. Check the Google Business Profile website and booking links.
5. The original checkout has uncommitted changes, including a piano page text edit, that are not part of this release.
6. Supply real ZQ photographs to replace the generated scenes.

## Pull request and deployment

- [Pull request #125](https://github.com/abubakerasif202/zqremovels/pull/125) merged on 2026-11-29 (UTC) as `6cf4eb2`.
- All required checks passed. The first run failed a TypeScript check (an invalid option in a new browser test) and two CodeQL alerts in test helpers; all were fixed, not dismissed.
- The Vercel preview built. It requires a Vercel login, so its pages were not tested directly.
- Vercel production deployment succeeded and the live site serves the new markup.

### Production verification

- 79 sitemap pages: all 200, self-canonical, indexable, one H1, valid JSON-LD, no company `serviceType`.
- Sitemap images load; `pricing.md`, `llms.txt` and `llms-full.txt` list all three rates; an unknown URL returns 404.
- The four tested legacy and `www` URLs redirect in one hop and keep query strings. The no-trailing-slash legacy case above was not retested.
- 45 browser checks (Chromium, Firefox, WebKit; 320, 375, 390, 768, 1440 px; home, contact, prices): no problems. Rejecting optional storage saved the choice. All third-party and non-GET requests were blocked, so no enquiry or analytics hit was sent.
- Live Lighthouse, median of 3: desktop performance 100; mobile 92 on home (runs 92, 92, 99), 99 on prices and contact. Accessibility, best practices and SEO 100; CLS 0; LCP 1.8 to 2.2 s mobile. The home mobile median is below the 95 target; its total blocking time median was 277 ms.
- The repository's own `npm run lhci` serves without compression and warns at 0.80 to 0.92 locally on both the old and new build.

## Illustration disclosure (follow-up release)

The generated scenes look like photographs of uniformed crews, and only their alt text said otherwise. Each framed scene now carries a visible "Illustration" label, and the shared footer states that the moving scenes are not photographs of ZQ staff or completed jobs. The footer line also covers scenes used as backgrounds or in cards. The standalone `noindex` booking page shows no scenes and has no footer line. This follow-up post-dates the browser and Lighthouse figures above; it was checked with node tests, label colour checks and pull request CI.

## Rollback

Run `git revert -m 1 6cf4eb2`, push, and let Vercel redeploy. For an immediate rollback, promote the previous production deployment (built from `7bb0a50`) in Vercel. There are no data, DNS or environment changes.

## 30, 60 and 90 days

- **30 days:** after Google recrawls, compare clicks, CTR and position against the table above by page. Check the office and prices results pages by hand. Fix the Business Profile links. Avoid retitling pages changed in November.
- **60 days:** if the prices page and cost guide still share price queries, narrow the guide further. Improve the same-day, packing and piano pages with verified service details only.
- **90 days:** compare with the pre-migration 90 days. Expand a suburb page only where there is a real access difference to describe. Build genuine reviews and local citations.
