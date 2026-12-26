# 03 — Structured Data Remediation

## Before vs After (`scripts/validate-structured-data.mjs site-dist`)

| Metric | Before | After |
|---|---:|---:|
| Indexable pages checked | 81 | 81 |
| JSON-LD Errors | 0 | **0** |
| Optional enhancement kinds | **9** | **3** |
| Bare-origin `url` notices | 10 | **0** |
| Articles missing `datePublished`/`image` | 5 (local) + 8 (live clearance) | **0** |
| Clearance `BreadcrumbList` missing `Home` | 24 (live clearance) | **0** |

## Remaining 3 Optional Enhancement Kinds (Intentional)

1. `x72 MovingCompany priceRange is a long sentence` — pinned to `movingRates.priceRange` (`$71.50-$97.90 per 30 minutes inc GST. 3-hour minimum + 1-hour call-out fee.`) by `tests/gst-pricing.test.mjs` and `tests/gsc-2026-11-21-seo-fixes.test.mjs`.
2. `x63 Service Offer has no price` — informational; `Service` offers are not a Google rich result and quotes depend on access/inventory.
3. `x9 MovingCompany has no priceRange` — expected on individually assessed routes (interstate, piano, office).

## Privacy & Policy Compliance

- No `AggregateRating` or `Review` self-serving markup added.
- No residential street address exposed (locality `Andrews Farm SA 5114` only).
- No fabricated founding dates, certifications, awards, or NDIS/approved-provider claims.
- Every `@id`, `url`, `item`, `image`, and `contentUrl` stays on apex `https://zqremovalsadelaide.com.au/`.
- Breadcrumb hierarchies match visible page breadcrumbs across both moving and clearance layouts.

See [`schema-validation.csv`](file:///C:/Users/abuba/zqremovels-worktrees/next-seo-growth-phase/docs/seo/next-phase/schema-validation.csv).
