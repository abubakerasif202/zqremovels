# 00 — Baseline

- **Date:** 2026-12-27 (AEDT)
- **Repository:** `C:\Users\abuba\zqremovels` (clean worktree: `C:\Users\abuba\zqremovels-worktrees\next-seo-growth-phase`)
- **Primary workspace note:** Existing uncommitted edits and untracked files in `C:\Users\abuba\zqremovels` (branch `seo/serp-ctr-titles`, `4f5a09e`) were preserved untouched.
- **Starting commit (`origin/main`):** `b011bbf` (Merge PR #223 `seo/zq-organic-growth-dec2026`, after PR #222 `feat/visual-seo-upgrade`)
- **Feature branch:** `feature/zq-next-seo-growth-phase`
- **Production URL:** `https://zqremovalsadelaide.com.au/`
- **Legacy domain:** `https://zqremovals.au/`
- **Framework:** Astro `^7.4.13` + custom Node.js generator (`scripts/build-site.mjs`), Tailwind CSS v4, Vercel static hosting (`site-dist/`)
- **Node / npm:** `v22.24.0` / `10.9.9`
- **Pricing source of truth (`site-src/data/business.mjs`):**
  - Small truck (crew confirmed with quote): **$65.00 ex GST / $71.50 inc GST per 30 min** ($130.00 ex / $143.00 inc per hour)
  - 2 men and a truck: **$75.00 ex GST / $82.50 inc GST per 30 min** ($150.00 ex / $165.00 inc per hour)
  - 3 men and a truck: **$89.00 ex GST / $97.90 inc GST per 30 min** ($178.00 ex / $195.80 inc per hour)
  - Policy: **3-hour minimum + 1-hour call-out fee** (minimum total = 4 hours at selected rate inc GST: $572.00 / $660.00 / $783.20)
  - *Reconciliation note:* The brief cited `$75`/`$89` per 30 min without GST qualification. Owner-confirmed repository pricing (2026-11-30) treats `$65`/`$75`/`$89` as **ex GST** and publishes GST-inclusive amounts in titles/snippets and structured `priceRange`. Source of truth preserved.

## Baseline Checks (commit `b011bbf`)

- `npm ci`: Passed (430 packages added in 25s)
- `npm run build`: Passed (125 Astro pages built; post-processed by `scripts/build-site.mjs`; `site-dist` local build omits clearance routes unless `ZQ_CLEARANCE_*` production flags are set, producing 81 indexable pages locally vs 106 in live production)
- `npm run seo:validate`: Passed (`bad pages = 0`, 81 indexable local pages)
- `npm run seo:schema`: Passed with `Errors: 0`, **9 optional enhancement kinds** (72 verbose `priceRange`, 63 Service Offer without price, 10 bare-origin `url` without trailing slash, 5 moving guide `Article`/`BlogPosting` nodes missing `image` or `datePublished`, 9 MovingCompany without `priceRange`)
- `npm test`: Passed — **143 test files, 976 tests passed, 0 failed**
- Live production crawl (`scripts/live-seo-crawl.mjs`): 115 URLs checked (all 106 sitemap URLs + 9 utility/parameter URLs); **0 non-200 responses**, **0 sitemap URLs with `noindex`**
