# ZQ Removals Adelaide — Phase 3 SEO Corrections

Date: 2026-12-24 (Australia/Adelaide)

## 1. Root Cause Diagnosed on `main` (`176b9fa161ad25ec6fa1c701079500d8e69cd4b9`)

`site-src/data/seo-v4.mjs` defines `suburbSeoOverrides`, which took precedence over `site-src/pages.json` and shadowed the approved Phase 2 metadata for three northern Adelaide suburb pages:

- `/removalists-salisbury/`
- `/removalists-elizabeth/`
- `/removalists-gawler/`

## 2. Corrections Applied (`site-src/data/seo-v4.mjs`)

| Route | Required Rendered `<title>`, `og:title`, `twitter:title` | Rendered `<meta name="description">` | Status |
| --- | --- | --- | --- |
| `/removalists-salisbury/` | `Removalists Salisbury | Northern Adelaide Movers | ZQ` | `Salisbury removalists for family homes, units, townhouses & local office moves across northern Adelaide. Clear GST-inclusive rates & access planning.` | Fixed & Verified |
| `/removalists-elizabeth/` | `Removalists Elizabeth | Northern Adelaide Movers | ZQ` | `Elizabeth removalists for homes, units, townhouses & northern Adelaide moves. Clear GST-inclusive rates and local access planning. Request a quote.` | Fixed & Verified |
| `/removalists-gawler/` | `Gawler Removalists | Local Movers in Gawler SA | ZQ Removals` | `Gawler removalists for family homes, newer estates & Main North Road moves. Clear GST-inclusive rates and driveway access planning. Request a quote.` | Fixed & Verified |

Added targeted regression test:
- [tests/phase3-seo-metadata.test.mjs](file:///C:/Users/abuba/zqremovels-worktrees/zq-phase3-verified-ga4-gtm-migration/tests/phase3-seo-metadata.test.mjs) — asserts exact decoded `<title>`, `og:title`, `twitter:title`, and `<meta name="description">` for all three routes.

## 3. Other Audited Items Left Intentionally Unchanged

- `/removalists-adelaide-prices/` and `/cheap-removalists-adelaide/`: retain `inc GST` titles established intentionally in PR #218 (protected by `tests/phase2-commercial-ctr-conversion.test.mjs`).
- `/packing-services-adelaide/`: pre-existing `<title>` (`Packing Services Adelaide | Professional Packing Help`) differs from `og:title`/`twitter:title` (`Packing Services Adelaide | Fragile, Partial & Full Packing Help | ZQ Removals`) in `site-src/pages.json`. Left unchanged to avoid unrelated SEO rewrites outside Phase 3 scope; tracked as optional future cleanup.
- `$140` disposal fee disclosure remains isolated strictly to `/house-clearance-prices-adelaide/`.

## 4. 106-Page Technical SEO Validation (`verified_v3` Production-Mode Build)

- `scripts/check-production-sitemap.mjs`: **106 required paths present in 106 unique URLs**.
- `npm run seo:validate`: `bad pages = 0`, `pageUrls: 106`, `imageUrls: 65`, `sitemapCounts: {"sitemap-pages.xml":7,"sitemap-services.xml":32,"sitemap-suburbs.xml":46,"sitemap-guides.xml":21}`, `noindexExclusions: 1`, `redirectExclusions: 0`, **seo validation passed for 107 pages**.
- `npm run seo:schema`: **106 indexable pages checked, Errors: 0**.
- `node scripts/internal-link-graph.mjs --dir site-dist`: **120 crawled, 106 indexable, 18,058 links (15,103 chrome, 2,955 contextual), 0 broken, 0 redirected, 0 orphans, 0 contextual orphans, 0 canonical mismatches, max depth 2**.
- `node --test tests/phase3-seo-metadata.test.mjs`: **PASS**.
