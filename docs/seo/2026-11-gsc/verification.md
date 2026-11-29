# ZQ Removals — verification

| Check | When (UTC) | Command / method | Result |
|---|---|---|---|
| Baseline install / build | 2026-11-29 | `npm ci`, `npm run build` | PASS / PASS |
| Baseline tests | 2026-11-29 | `npm test` | PASS: 71 files, 579 passed, 0 failed |
| New anchor test fails before the fix | 2026-11-29 | `node --test tests/gsc-2026-11-29-migration-and-suburbs.test.mjs` | FAIL (expected). The migration guard passes because the design already holds. |
| Post-change build | 2026-11-29 | `npm run build` | PASS |
| Post-change tests | 2026-11-29 | `npm test` | PASS: 72 files, 581 passed, 0 failed |
| SEO validation | 2026-11-29 | `npm run seo:validate` | PASS: 80 pages, 79 sitemap URLs, 0 bad pages |
| Diff hygiene | 2026-11-29 | `git diff --check` | PASS |
| Live legacy redirect audit | 2026-11-29 | Python redirect follower over 329 GSC legacy URLs | All end on 200. 198 take 2 hops (domain-level 301). See `legacy-redirect-audit.csv`. |
| Live new-domain crawl | 2026-11-29 | 79 sitemap URLs from 4 child sitemaps | All 200, self-canonical, indexable, one H1, unique titles and descriptions |
| Vercel domain config | 2026-11-29 | Vercel API, project domains (read-only) | Old domains have a 301 domain redirect (root cause of ZQ-1) |
| Vercel domain fix | 2026-11-29 | Dashboard → Domains: both old domains set to Production with no redirect; confirmed via the Vercel API | PASS: `redirect: null` on `zqremovals.au` and `www.zqremovals.au` |
| Legacy redirect re-check | 2026-11-29 | Same follower over 329 URLs | PASS: 328 one-hop and 1 two-hop (missing trailing slash), all 200, 0 destination changes. `legacy-sitemap.xml` returns 200 on both old hosts. |
| Browser / visual tests | — | — | NOT RUN: link-text change only, no layout change |
| Production deploy | 2026-11-29 | PR #123 squash-merged as `285556f`; Vercel status success | Live: both suburb cards show the new anchors |
