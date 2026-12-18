# Phase 13C migration report (2026-12-18)

Method: every path in `data/migration/legacy-paths.txt` (224, the same list served by `api/legacy-sitemap.js`) was requested on `https://zqremovals.au` with manual redirect following (script output: `legacy-redirect-audit.csv`). Live production, not the repository.

## Results

| Measure | Count |
|---|---:|
| Legacy URLs tested | 224 |
| Final status 200 | 224 |
| Loops or errors | 0 |
| Temporary redirects (302/307) | 0 |
| Redirects to the homepage that are not the homepage | 0 |
| Final page `noindex` | 0 |
| Final canonical differs from final URL | 0 |
| One hop (308 only) | 70 |
| Two hops (308 domain redirect, then 301 or 308 path redirect) | 154 |

## Interpretation

- The 224 versus 154 sitemap difference is not 70 lost pages. All 224 legacy URLs resolve to live, indexable pages. The 154 figure is the primary sitemap's unique page count, and 71 of its entries are image-sitemap URLs.
- Many legacy URLs are consolidated into fewer destinations (for example several cost and pricing guides all land on `/removalists-adelaide-prices/` or the cost guide). That is expected for a consolidation and is not a defect.
- Confirmed problem: 154 legacy URLs take two hops. The first hop is the Vercel domain-level redirect to the apex homepage-path; the second is the repository path redirect. Google follows both, but a single hop is cleaner and passes consolidation signals faster.
- Confirmed problem: the legacy sitemap error (see `baseline-audit.md` section 4). Cause is the same domain-level redirect.

## Remediation (needs owner approval, external account change)

1. In Vercel project `zq`, remove the redirect setting on `zqremovals.au` and `www.zqremovals.au` so the host rules in `vercel.json:2175-2196` (already present and tested in `tests/redirect-hygiene.test.mjs`) apply.
2. Then change those host rules so each path redirect resolves in one hop to the final destination (repository change, reviewed in a follow-up commit).
3. Re-fetch `https://zqremovals.au/legacy-sitemap.xml` and expect 200 `application/xml`; resubmit it in Search Console.
4. Rollback: re-add the two domain redirects in Vercel settings.

Not changed in this commit: no redirect, domain or Search Console setting was modified.

## Update 2026-12-18 (owner-approved change applied)

The owner approved removing the domain-level redirects. Done through the Vercel REST API (`PATCH /v9/projects/prj_6vIhorJ04HTaDOn6oOSHNsezQ4Oh/domains/{domain}` with `redirect: null`) for `zqremovals.au` and `www.zqremovals.au`. Previous state for rollback: both had `redirect: "zqremovalsadelaide.com.au"`, status 308.

Verified after the change (live):
- `/legacy-sitemap.xml` on both hosts: 200 `application/xml`, 224 `<loc>` entries (was 308 then 404).
- Re-run of the 224-path audit: 223 resolve in one hop, 1 in two hops (see CSV `chain` flag); all final 200, no loops, no temporary redirects.

Remaining: resubmit `https://zqremovals.au/legacy-sitemap.xml` in Search Console (owner action, not done here); the single two-hop path needs a direct rule in `vercel.json`.
Rollback: `vercel api /v9/projects/prj_6vIhorJ04HTaDOn6oOSHNsezQ4Oh/domains/zqremovals.au -X PATCH -F redirect=zqremovalsadelaide.com.au -F redirectStatusCode=308` (same for `www.zqremovals.au`).
## Production commit and residual two-hop path (2026-12-18)
- Production (deployment dpl_2P3pJkgky43ryZUu4uAWtz8kvXb4, READY) runs main commit b0c4d71 (PR #195), identical to origin/main and to this branch's base.
- Residual: `/adelaide-moving-guides/moving-house-checklist-adelaide` (no trailing slash) still takes two hops on the legacy host: Vercel's trailing-slash normalisation (`trailingSlash: true`) redirects on the same host first, before the config rule at `vercel.json` (rule exists and is tested in `tests/migration-recovery.test.mjs`). The path exists on the new site, so the normalisation applies. A config change cannot reorder this platform step; left as 223/224 direct, 1/224 two-hop, no loss of equity.
- Search Console: legacy sitemap resubmitted 2026-12-18 11:09 UTC, errors 0, warnings 0, 224 submitted.
