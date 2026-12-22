# ZQ Removals Adelaide — Master Plan

Branch: `feat/zq-organic-seo-clearance-expansion`
Base commit: `origin/main` (`e768ee5` — PR #215)
Worktree: `C:\Users\abuba\zqremovels-worktrees\zq-organic-seo-clearance-expansion`
Canonical production host: `https://zqremovalsadelaide.com.au`
Last updated: 2026-12-22 (UTC) / 2026-12-23 (AEDT)

## Phase Roadmap

| Phase | Scope | Status | Commit |
| --- | --- | --- | --- |
| Phase 1 | Isolated worktree setup, private baseline copy, GSC baseline analysis, tracking & matrix docs | Done | `ea44fa5` |
| Phase 2 | Existing moving pages optimization, metadata improvements, generator double-FAQ cleanup | Done | `20d0bbc` |
| Phase 3 | House clearance commercial expansion (10 existing pages + 3 new services + 3 regional hubs + quote form optional authority field) | Done | `67f5d36` |
| Phase 4 | Clearance guides hub (`/clearance-guides/`) + 8 Adelaide informational guides | Done | `bc019bb` |
| Phase 5 | Suburb uniqueness rescue (20 boilerplate suburbs), 28 suburb titles, 42-suburb clearance links & internal link graph | Done | `cc629cb` |
| Phase 6 | Production sitemap check update (91 -> 106), regression tests, sitemap content history | Done | `777bcbf` |
| Phase 7 | Initial validation, a11y contrast fix, after-exports, master report, draft PR #216 | Done | `9f704b8`, `6f83869`, `55dfb06` |
| Phase 8 | Final Validation & Release Readiness: CI/CodeQL/Next.js migration fixes, CSS split & gzip perf (median 97-100), full 125-page WCAG 2.2 AA readability (0 failures), 3-engine cross-browser (348/0/12), 15/15 mocked journeys, default 81-page CI parity (958/0/3, 790/0/42, 6/0, lhci 0), visual review fixes, final reports & PR #216 CI verification | Done | See `git log` / `ZQ_SESSION_HANDOFF.md` |

## Non-Negotiable Constraints (All Preserved & Tested)

- Moving rates unchanged: Small truck `$71.50/30min inc GST ($65 ex)` min `$572`; 2 movers `$82.50/30min inc GST ($75 ex)` min `$660`; 3 movers `$97.90/30min inc GST ($89 ex)` min `$783.20`; 3h min + 1h call-out.
- Piano moves remain individually assessed; opening hours remain 24/7.
- Clearance pricing rule: ONLY `$140 disposal (dump) fee, GST included` once on `/house-clearance-prices-adelaide/`.
- Single Web3Forms inbox key preserved with separate moving vs clearance subjects.
- Zero Google Ads / GTM Ads changes, PR #162 on hold, GBP untouched, zero live enquiries sent, zero private street addresses published.
- Production merge remains pending explicit owner approval.