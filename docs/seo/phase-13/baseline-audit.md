# Phase 13A baseline audit (2026-12-18)

## 1. Architecture (confirmed)

- Static generator: `scripts/build-site.mjs` reads `site-src/pages.json` (2,114 lines) and `site-src/content/`, writes `site-dist/`. Deployed on Vercel project `zq` (`prj_6vIhorJ04HTaDOn6oOSHNsezQ4Oh`), output directory `site-dist`, `trailingSlash: true`, `cleanUrls: false` (`vercel.json:1-5`).
- Serverless handlers in `api/` (quote, AI chat, legacy sitemap). Node 22.
- Redirects: about 405 `source` entries in `vercel.json`, plus domain-level redirects in Vercel settings.
- Tests: node:test files in `tests/` including `redirect-hygiene`, `sitemap-lastmod`, `search-console-fixes`, `serp-ctr-titles`.
- The task brief mentions Next.js; the live site is not Next.js. The Next.js platform is on `feat/phase-16-nextjs-platform-migration` and was deliberately not promoted.

## 2. Production versus repository

- Production responds 200 on `/` and `/sitemap.xml` from Vercel `syd1`.
- Not yet compared by commit: the deployed commit has not been matched to `origin/main` b0c4d71. TODO.

## 3. Search Console evidence (fetched 2026-12-18, 90 days to 2026-12-16)

Query `removalists adelaide`, query-to-page:

| Page | Impressions | Clicks | Position |
|---|---:|---:|---:|
| `/` | 88 | 4 | 10.3 |
| `/removalists-adelaide-prices/` | 4 | 0 | 4.0 |
| `/removalists-adelaide/` | 4 | 0 | 83.8 |
| `/cheap-removalists-adelaide/` | 1 | 0 | 94 |
| `/removalists-andrews-farm/` | 1 | 0 | 1.0 |

Finding: Google shows `/` for this query almost exclusively. `/removalists-adelaide/` has 4 impressions, so it is not competing for this query. Cannibalisation is not confirmed for it.
The supplied baseline (position 9.00 to 20.52) does not match the 90-day figure here (10.3); the window and aggregation differ, so treat the supplied figure as a historical observation.

Cannibalisation report (last 3 months, 18 queries found, 100+ impressions) shows real splits elsewhere:

- `removalists adelaide prices`: `/removalists-adelaide-prices/` 215 impressions at 13.0 versus the cost guide `/adelaide-moving-guides/removalists-cost-adelaide/` 121 at 15.4.
- `cheap removalists adelaide`: cheap page 118 at 14.1, prices page 49 at 39.2.
- Unley Park queries: `/removalists-unley-park/` (about 9.5) with `/removalists-unley/` (about 26) taking 27-32% of impressions.
- `house clearance`: three clearance pages split 104 impressions, all at positions 63-82.
- Salisbury and office queries: `/removalists-salisbury/`, `/removalists-northern-adelaide/`, `/office-removals-adelaide/` and `/` split impressions, positions 19-98.
- Brand query `zq removals`: 28 clicks, 27 on `/`, healthy.

## 4. Legacy sitemap error (root cause confirmed)

Search Console: `https://zqremovals.au/legacy-sitemap.xml` has 224 submitted URLs, 1 error, last read 2026-12-04.

Evidence:
- `curl -I https://zqremovals.au/legacy-sitemap.xml` returns 308 to `https://zqremovalsadelaide.com.au/legacy-sitemap.xml`, which returns 404 (HTML).
- The repository handles this correctly: `vercel.json:2176-2228` exclude `legacy-sitemap.xml` from the host redirect and rewrite it to `api/legacy-sitemap.js`, which returns XML only for the legacy hosts (`api/legacy-sitemap.js:11-14`).
- Vercel project domain settings show `zqremovals.au` and `www.zqremovals.au` configured as 308 redirects to the primary domain (updated 2026-12-07). Domain-level redirects run before `vercel.json`, so the handler is never reached.

Conclusion: the error is a Vercel dashboard-layer configuration problem, not a code bug. Fixing it is an external account change and needs owner approval. Options: (a) remove the domain-level redirects for the two legacy hostnames so `vercel.json` rules apply (path redirects keep working), then re-read the sitemap in Search Console; or (b) delete the legacy sitemap submission and accept that Google follows redirects without it. Option (a) changes how every legacy URL is redirected, so verify the 224 paths first.

## 5. Not yet done

- Per-URL legacy redirect audit (224 paths).
- Commit comparison between production and `origin/main`.
- Everything in phases 13E to 13O.
