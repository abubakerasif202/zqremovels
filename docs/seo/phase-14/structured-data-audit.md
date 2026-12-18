# Phase 14B: structured data audit

Date: 2026-12-19. Method: parse every JSON-LD block on every indexable page, locally (`site-dist`, 81 indexable pages) and on **live production** (all 91 sitemap URLs, fetched 2026-12-19). Tool: `tests/helpers/structured-data.mjs` (validator), `scripts/validate-structured-data.mjs` (`npm run seo:schema`), `tests/phase14-structured-data.test.mjs` (9 tests: 8 rule tests with negative cases, 1 all-pages test).

Not done: validation against Google's Rich Results Test / Schema Markup Validator (no API access from this session). The validator checks the rules in this document, not the full Schema.org vocabulary; run the two Google tools on one page per template before relying on rich-result eligibility.

## Result

| Scope | Pages | Errors | Optional enhancements |
|---|---|---|---|
| Local build, indexable | 81 | 0 | 9 kinds |
| Live production, sitemap | 91 | 1 | see below |

The 10 live pages not in the local build are the clearance routes, which are only generated in production (`clearanceBuildMode` is `live` only on Vercel production).

## Actual errors

| Page | Finding | Plan |
|---|---|---|
| `/house-clearance-prices-adelaide/` (live) | Emits `WebPage`, `BreadcrumbList`, `FAQPage` but nothing that identifies the business: no `MovingCompany`, no `provider`/`publisher`/`about` reference. | Fix in 14E (clearance schema in `site-src/data/clearance-pages.mjs` and the `clearance` layout branch of `buildHeadHtml`). Not fixed yet. |

## Verified clean (both scopes)

- Business identity: one `MovingCompany` per page, `@id` `https://zqremovalsadelaide.com.au/#movingcompany`, name "ZQ Removals Adelaide", telephone "0433 819 989", email, url, on all 81 local indexable pages. Values are compared with `site-src/data/business.mjs`.
- Opening hours: 24/7 `openingHoursSpecification` (all 7 days, 00:00 to 23:59) everywhere; matches the confirmed policy and Phase 13 wording.
- Entity relationships: every `Service.provider` resolves to the `MovingCompany` `@id`; no `@id` reused for a different type; no duplicate `@id`; 376 distinct `@id`s across the build.
- Duplicates: no duplicate `FAQPage` or `BreadcrumbList`; at most one primary page entity per page.
- Canonicals: every page-entity `url` equals the page canonical; every breadcrumb ends on its canonical URL; positions run 1..n; all URLs use the apex host (no `www`, `http`, legacy domain).
- FAQ: every FAQ question text appears in the visible page text.
- Reviews and ratings: **none** on any page (no `AggregateRating`, `Review`, `aggregateRating`, `review`). Note `site-src/data/business.mjs` holds Google review data (`googleReviews`); it is not emitted as markup. The validator treats any future emission as an error so it needs a deliberate decision.
- Pricing: no `Offer` states a price (`price`, `lowPrice`, `highPrice`, `priceSpecification` absent on all 63 Service offers). The only price statement in markup is `MovingCompany.priceRange` on the 72 pages that publish hourly rates.
- JSON-LD syntax: 0 parse errors; every block has `@context`.
- Live service area / address: `areaServed` has 9 entries on every page; address is Andrews Farm SA 5114 (from `businessIdentity`). Not compared against the Google Business Profile in this section (14F).

## Optional enhancements (not defects)

| Count (local) | Item | Suggestion |
|---|---|---|
| 72 | `priceRange` is a long sentence ("$71.50-$97.90 per 30 minutes inc GST. 3-hour minimum + 1-hour call-out fee.") | Schema.org expects a short value such as "$$". The sentence is accurate and matches the pricing config, so leave unless a validator complains. |
| 9 | No `priceRange` (interstate, office, piano, one guide) | Intentional: individually assessed services. Keep. |
| 63 | Service `Offer` has no price | Informational only. Do not add a price without verified source data. |
| 10 | Article author/publisher `url` is the bare host (no trailing slash) while `MovingCompany.url` ends in `/` | Cosmetic; normalise in the generator when next touched. |
| 3 / 2 | Four Articles lack `image` (3 pages) or `datePublished` (2 pages) | Google lists these as recommended. Add real values from content history; do not invent dates. |
| 9 live | Clearance and related pages reference the business inline (`provider`: type, `@id`, name, url) without the full node (telephone, hours, address) | The `clearance` layout intentionally skips the generator's business block. Add it in 14E. |
| 9 live | Breadcrumb trail on clearance pages starts at "House clearance", not Home | Valid but skips the homepage. Review with 14E. |

## Reproduce

```
npm run build
npm run seo:schema           # or: node scripts/validate-structured-data.mjs site-dist --json
node --test tests/phase14-structured-data.test.mjs
```
