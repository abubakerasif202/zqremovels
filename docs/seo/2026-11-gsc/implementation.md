# ZQ Removals — implementation (seo/gsc-2026-11)

## P0 migration: mapping complete, extra hop caused by a Vercel domain setting

**Evidence (live, 2026-11-29):**

- All 329 historical `zqremovals.au` URLs from GSC end on a 200 page on `zqremovalsadelaide.com.au` (`legacy-redirect-audit.csv` lists the 277 without query tokens). Only `zqremovals.au/#contact` lands on the homepage, which is correct because fragments never reach the server.
- 198 URLs (8,885 impressions, 25 clicks historically) take **two hops**: `301` to the same path on the new host, then `308` to the renamed route. Example: `/budget-removalists-adelaide/` → `/budget-removalists-adelaide/` (new host) → `/removalists-adelaide-prices/`.
- `https://zqremovals.au/legacy-sitemap.xml` returns `301` instead of the repo's legacy sitemap.

**Root cause:** in the Vercel API project domains for `zq` (read-only check), `zqremovals.au` and `www.zqremovals.au` have `redirect: zqremovalsadelaide.com.au`, `redirectStatusCode: 301`. Domain redirects run before `vercel.json`, so the repo's old-host rules never run. These rules are the direct path redirects with absolute destinations, the host catch-alls that skip `legacy-sitemap.xml`, and the sitemap rewrite. `migration-recovery-report.md` predicted this case.

**Fix (Vercel dashboard; applied 2026-11-29 ~04:00 UTC with the owner's approval):** Project `zq` → Settings → Domains → edit `zqremovals.au` and `www.zqremovals.au` → set them to serve the **Production** environment with no redirect. Keep both domains attached, verified and on TLS. Do not change DNS.

**Result (verified live 2026-11-29):** the Vercel API now shows `redirect: null` on both old domains. A re-run over all 329 legacy URLs gives 328 one-hop and 1 two-hop, all ending on 200, with 0 final destinations changed. The one two-hop URL is `/adelaide-moving-guides/moving-house-checklist-adelaide` with no trailing slash (1 historical impression): Vercel adds the slash, then the host rule applies. `legacy-sitemap.xml` returns 200 on both old hosts.

**Verify after the change:**

```bash
curl -sI https://zqremovals.au/budget-removalists-adelaide/ | grep -i -E '^(HTTP|location)'   # 308 -> https://zqremovalsadelaide.com.au/removalists-adelaide-prices/
curl -s https://zqremovals.au/legacy-sitemap.xml | head -5                                     # <urlset> with zqremovals.au URLs
curl -sI https://www.zqremovals.au/removalists-unley/ | grep -i -E '^(HTTP|location)'          # 308 -> new host same path
```

**Rollback:** set both domains back to "Redirect to zqremovalsadelaide.com.au (301)".

The repo change in this branch is a regression test that locks in the one-hop design: path rules come before the old-host catch-alls, use absolute canonical-host destinations and are permanent.

## P1/P2 change in this branch

| Route | Before | After | Evidence |
|---|---|---|---|
| `/removalists-hyde-park/` nearby card → Unley Park | "View Unley Park moving information" | "View Unley Park removalists" | `/removalists-unley-park/` ranks about 24 for "hyde park removalist" while the Hyde Park page ranks about 10. The site's other nearby cards already use "View {Suburb} removalists". |
| `/removalists-unley-park/` nearby card → Hyde Park | "View Hyde Park moving information" | "View Hyde Park removalists" | Same. |

Source: `site-src/data/seo-v4.mjs`. Test: `tests/gsc-2026-11-29-migration-and-suburbs.test.mjs`.

## Not changed (evidence did not justify it)

- The office page title, description and content are already strong. Local office queries rank 4.8–7.9.
- The prices page and cost guide intents are already distinct.
- The `$65` small-truck rate is an official rate in `site-src/data/business.mjs`, not an inconsistency.
- The piano page was not expanded; the service scope needs confirming first.

## Backlog

| ID | Pri | Item | Next step |
|---|---|---|---|
| ZQ-1 | Closed | Remove the Vercel domain-level redirect on both old domains | Done 2026-11-29. Verified via the Vercel API and a live 329-URL re-check. |
| ZQ-2 | P0 | Submit `https://zqremovals.au/legacy-sitemap.xml` in the legacy GSC property now that ZQ-1 is live | Owner. Keep it for 3–6 months. |
| ZQ-3 | P1 | Combined clicks about 55% below August | Re-check around 2026-12-27 (28 days after ZQ-1) against `baseline.md` |
| ZQ-4 | P2 | Prices page vs cost guide split for "removalists adelaide prices" | Monitor. Consider stronger guide → prices linking if the split persists. |
| ZQ-5 | P3 | Piano page (1,569 impr, position 52) | Confirm service scope with the owner before any content work |
