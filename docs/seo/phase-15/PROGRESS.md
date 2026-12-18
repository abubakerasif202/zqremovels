# Codex takeover, 19 December 2026

Based on PR #198 at 33c1c76. Keep this branch separate until the base PR is resolved. If #198 is squash merged, port only the Phase 15 changes onto updated main.

## PR #198 verification

- CodeQL, Lighthouse CI and Claude Code Review passed on 33c1c76. Vercel preview returned 200 for the homepage, moving prices and sitemap. The clearance hub and pricing returned 404 on that preview. Standard preview builds omit clearance unless configured for hosted review. Live hub, clearance pricing and clearance quote returned 200. Recheck on the production candidate before promotion.
- Local Node 22.23.4 suite on the parent reported 878 passes, 3 skips and zero failures across TAP summaries. Skips covered private pricing data, Windows PowerShell and indexed clearance output. Local standard build validated 81 indexable pages for structured data. The release generator tests cover the pricing publisher. The protected preview cannot verify it.
- Calculator and viewport checks on isolated parent build passed in Chromium, Firefox and WebKit, 13 per browser including reruns with the intended 120-second viewport timeout. All submissions mocked.
- Compared the five premium concept routes against a9e42b6. Both runs reported four axe rule failures and 27 solid button contrast failures on the same two pages. The comparison was scoped to those five routes. Accessibility debt remains.

## Changes and checks

- Elizabeth links to garage clearance and Munno Para to rental clearance when available. Existing homepage, guide, office, house, furniture and Salisbury coverage retained. No change to pricing, activation, tracking or enquiry handling.
- Both generated suburb links were visible, unique within main, and led to a 200 response in the local clearance review build at 320, 390 and 1440 pixels across all three engines. No horizontal overflow detected.
- New gating test failed before the fix. 52 focused tests passed after the change. Standard build, SEO validation (82 pages), clearance review build and diff checks passed.
- See search-follow-up.md for 15 additional searches. No ranking gains inferred.

## Still open

Keep #162 on hold pending verification of Google Ads conversion settings. No clearance analytics flag changes. Recheck the current Google Business Profile before proposing edits. No production promotion or external listing changes. Keep the Phase 13 monitoring dates of 25 December, 1 January and 15 January.
