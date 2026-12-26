# 11 — Post-Deployment Checklist

Run these checks **only after** owner approval, merge to `main`, and Vercel production deploy:

1. **Verify live `robots.txt`:** Confirm `https://zqremovalsadelaide.com.au/robots.txt` lists only `Sitemap: https://zqremovalsadelaide.com.au/sitemap.xml` (no duplicate `ai-sitemap.xml` directive).
2. **Verify live clearance schema:** Run `node scripts/live-seo-crawl.mjs docs/seo/next-phase` and confirm:
   - 0 non-200 responses across all 106 content sitemap URLs.
   - 0 `Article` schemas missing `datePublished`, `dateModified`, or `image`.
   - 0 `BreadcrumbList` schemas missing `Home` at position 1.
   - 0 bare-origin `author.url` / `publisher.url` warnings.
3. **Verify production sitemap:** `VERCEL_ENV=production node scripts/check-production-sitemap.mjs`.
4. **Google Search Console checks (manual UI):**
   - Confirm validation progresses on the two stale redirect errors (`storage-planning-adelaide` & `how-much-do-removalists-cost-adelaide`).
   - Confirm the 4 clearance URLs remain `Submitted and indexed` after recrawl.
   - Inspect Ahrefs Site Audit on the next scheduled crawl to confirm **106 multiple-sitemap warnings** drop and **Article/Breadcrumb structured data issues** clear.
5. **Post-2026-12-31 CTR experiment review:** Evaluate `FROZEN_SEARCH_PRESENTATION` titles using 28 days of finalized GSC data (`npm run gsc:fetch`). Consider testing `"Commercial"` explicitly in `/office-removals-adelaide/` title only after the experiment window closes.
6. **Confirm Google Ads remains paused** unless explicitly approved by the owner.
