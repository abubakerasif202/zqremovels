# 02 — Technical SEO Audit

Crawled both the local Astro build (`site-dist/`, 125 HTML files, 81 indexable) and live production (`https://zqremovalsadelaide.com.au/`, 115 URLs including all 106 content-sitemap pages + 9 utility/parameter URLs).

## Summary Findings

| Finding | Source | Status | Resolution |
|---|---|---|---|
| `robots.txt` listed duplicate `Sitemap: .../ai-sitemap.xml` (106/106 overlap with `sitemap.xml` children) | Confirmed live + Ahrefs ("106 pages in multiple sitemaps") | **Fixed** | Removed duplicate `Sitemap:` line from `robots.txt` (`scripts/build-site.mjs`). `ai-sitemap.xml` remains emitted for existing tooling/tests. |
| 8 clearance guide `Article` schemas missing `datePublished`, `dateModified`, `image` | Confirmed live + Ahrefs | **Fixed** | Added verified dates (`datePublished: 2026-12-23`, `dateModified: 2026-12-27`/`2026-12-24`), `image`, and `inLanguage: en-AU` in `site-src/data/clearance-guides.mjs`. |
| 24 clearance pages/guides `BreadcrumbList` started at `/property-clearance-adelaide/` instead of `/` | Confirmed live | **Fixed** | Rooted all clearance JSON-LD and visible breadcrumbs at `Home` (`https://zqremovalsadelaide.com.au/`). |
| 5 moving guide `Article`/`BlogPosting` schemas missing `datePublished`, `dateModified`, or `image` | Confirmed local + live | **Fixed** | Updated `site-src/pages.json` with verified git dates and default social image. |
| 10 `Article` `author.url` / `publisher.url` values lacked trailing slash | Confirmed local + live | **Fixed** | Normalized to `${preferredSiteOrigin}/` in `scripts/build-site.mjs`. |
| `office-removals-adelaide` had mismatched `aria-labelledby="office-inventory-heading"` and raw `/removalists-north-adelaide/` link | Confirmed in source | **Fixed** | Fixed `aria-labelledby="office-asset-heading"` and updated link to `/removalists-northern-adelaide/`. |
| Two historical GSC redirect errors (`storage-planning`, `how-much-do-removalists-cost`) | Live curl + GSC inspection | **Verified fixed live** | Single-hop `308`/`301` → `200 OK`; awaiting Google recrawl validation. |
| Five `zqremovals.au` URLs still appearing in GSC (220 impr, 4 clicks) | Live curl | **Verified clean** | All 5 return single-hop `301`/`308` → canonical apex `200 OK`. |
| `MovingCompany.priceRange` is 75 chars (verbose) | Schema validator notice | **Preserved intentionally** | Explicitly pinned by `tests/gst-pricing.test.mjs:68` & `tests/gsc-2026-11-21-seo-fixes.test.mjs:283`. |
| 19 non-redirect `noindex` URLs | Live + local audit | **Verified intentional** | Legal, confirmation, utility, campaign, concept, legacy `/guides/` and parameter quote pages. Zero accidental exclusions. |

See [`url-inventory.csv`](file:///C:/Users/abuba/zqremovels-worktrees/next-seo-growth-phase/docs/seo/next-phase/url-inventory.csv), [`technical-issues.csv`](file:///C:/Users/abuba/zqremovels-worktrees/next-seo-growth-phase/docs/seo/next-phase/technical-issues.csv), and [`redirect-audit.csv`](file:///C:/Users/abuba/zqremovels-worktrees/next-seo-growth-phase/docs/seo/next-phase/redirect-audit.csv).
