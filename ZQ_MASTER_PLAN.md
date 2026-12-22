# ZQ Removals Adelaide — Master Plan

Branch: `feat/zq-organic-seo-clearance-expansion`
Base commit: `origin/main` (`e768ee5` — PR #215)
Worktree: `C:\Users\abuba\zqremovels-worktrees\zq-organic-seo-clearance-expansion`
Canonical production host: `https://zqremovalsadelaide.com.au`
Date initialized: 2026-12-23

## Objective

Establish ZQ Removals Adelaide as a strong organic search destination for both **furniture removals** and **house & property clearance** across Adelaide by improving existing pages, expanding clearance commercial services and guides, rescuing low-uniqueness suburb pages, resolving keyword cannibalisation, tightening technical SEO and internal linking, and verifying the complete production build without breaking existing business rules, enquiry flows, or tracking policies.

## Phase Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| Phase 1 | Isolated worktree setup, private baseline copy, GSC baseline analysis, tracking & matrix docs | In Progress |
| Phase 2 | Existing moving pages optimization, metadata improvements, generator double-FAQ cleanup | Pending |
| Phase 3 | House clearance commercial expansion (10 existing pages + 3 new services + 3 regional hubs + quote form optional authority field) | Pending |
| Phase 4 | Clearance guides hub (`/clearance-guides/`) + 8 Adelaide informational guides | Pending |
| Phase 5 | Suburb uniqueness rescue (20 boilerplate suburbs), suburb titles, suburb clearance links & internal link graph | Pending |
| Phase 6 | Production sitemap check update (91 -> 106 required paths), regression tests, sitemap content history | Pending |
| Phase 7 | Full validation (default build, live clearance build, preview build, Node tests, Playwright 11-viewport & cross-browser QA, Lighthouse, after-exports, master report) | Pending |
| Phase 8 | Push isolated branch, open draft PR (no merge to main), verify Vercel preview | Pending |

## Non-Negotiable Constraints

- Moving rates unchanged: Small truck `$71.50 per 30 minutes inc GST ($65 ex GST)`, min `$572 inc GST`; 2 movers `$82.50 / 30 min inc GST ($75 ex GST)`, min `$660 inc GST`; 3 movers `$97.90 / 30 min inc GST ($89 ex GST)`, min `$783.20 inc GST`; 3-hour minimum + 1-hour call-out fee.
- Piano moves remain individually assessed.
- Opening hours remain 24 hours, 7 days a week (`businessOpeningHours`).
- Clearance pricing rule: ONLY `$140 disposal (dump) fee, GST included` once on `/house-clearance-prices-adelaide/`; zero other `$` figures and zero moving-rate terms across all clearance pages.
- Single Web3Forms inbox key `1cad3f4a-ccaf-4011-8f65-31efed937c79` preserved with separate subjects for moving vs clearance.
- No Google Ads / GTM Ads changes, PR #162 untouched, GBP untouched, no GSC indexing requests, no live enquiries during automated tests.
- No private residential street addresses published (only `Andrews Farm SA 5114`).
- No fabricated reviews, credentials, jobs, offices, travel times, or guarantees.
- No emojis in code, comments, or documentation. No `Co-Authored-By` trailers in commits.
