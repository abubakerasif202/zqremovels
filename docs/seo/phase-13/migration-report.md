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
