# 04 — Indexing & Sitemap Reconciliation

## Sitemap Inventory Reconciliation

| Source | Count | Notes |
|---|---:|---|
| Live `sitemap.xml` child sitemaps | 5 | `pages`, `services`, `suburbs`, `guides`, `images` |
| Live unique content sitemap URLs | **106** | Matches `scripts/check-production-sitemap.mjs` `required` list (106 paths) |
| Live `sitemap-images.xml` entries | 65 | Intentional image sitemap entries |
| Live `ai-sitemap.xml` entries | 106 | Exact 100% overlap with `sitemap.xml` content URLs — **root cause of Ahrefs "106 pages in multiple sitemaps"** |
| Local `site-dist` indexable pages | 81 | Local build sets `clearanceMode = 'off'`; production enables all 25 clearance pages/guides |
| GSC submitted sitemap status (2026-12-27) | Success | 0 errors, 0 warnings, last downloaded `2026-12-25T20:13:54Z` (162 web entries, 71 image entries) |
| GSC `robots.txt` fix | **Applied** | Removed redundant `Sitemap: .../ai-sitemap.xml` from `robots.txt` while keeping file emitted |

## Noindex Classification Summary

All local/live `noindex` pages were audited and classified in [`indexability-matrix.csv`](file:///C:/Users/abuba/zqremovels-worktrees/next-seo-growth-phase/docs/seo/next-phase/indexability-matrix.csv):
- **28** redirect stub HTML pages (handled by `vercel.json` 301/308 rules).
- **1** `404.html` error page.
- **2** legal pages (`/privacy-policy/`, `/terms-and-conditions/`).
- **1** confirmation page (`/thank-you/`).
- **5** design concept pages (`/premium-moving-concepts/*`).
- **1** paid campaign landing page (`/adelaide-removalists-facebook-offer/`).
- **1** internal SEO overview dashboard (`/seo-v4/overview/`).
- **1** utility consultation stub (`/book-consultation/`).
- **4** legacy `/guides/*` pages (superseded by `/adelaide-moving-guides/*`).
- **3** live clearance utility/parameter pages (`/get-clearance-quote/` + `?service=full`, `/clearance-restricted-items/`, `/clearance-partnerships/`).

**Accidental exclusions of commercial, suburb, or guide pages: 0.**
