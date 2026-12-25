# Visual, motion and conversion gap-closing (2026-12-25)
Branch feat/visual-seo-upgrade from origin/main 7d5f362 (= live). WSL worktree. Delivery: local commits only; no push, merge or deploy. Runner: `npm test`, Playwright specs.

## Specs
- S1 Mobile header: "Recognisable ZQ logo and wordmark / Telephone action where space allows / Menu button"; "Avoid squeezing multiple competing clearance actions into the mobile header."; "Target header height: 64-76px."; "Ensure the logo is readable at 360px width."
- S2 Sticky bar: "Call Now" + "Get Free Quote" / "Clearance Quote" / "Interstate Quote"; "Show contextually after the primary hero actions have scrolled out of view."; hide when the quote form or keyboard is in view; no overlap with consent controls.
- S3 Homepage: keep both quote journeys prominent; "Do not allow the clearance service to visually obscure the core removalist offering."; section order per brief 6.3; "Target a reduction of approximately 15-25% where practical"; "Do not remove valuable indexed content blindly."
- S4 Motion, only where missing: transform/opacity, once per section, reduced-motion and no-JS keep all content; H1 and LCP never delayed.
- S5 Quote forms and pricing presentation: "Preserve the existing working quote form backend and submission contracts." Rates unchanged.
- S6 SEO: verify redirects, canonicals, sitemap, schema, links; change only evidenced defects; no new URLs.
- S7 Deliverables under reports/zq-visual-seo-upgrade/ (19 files named in the brief); unknown metrics left blank.

## Constraints (override the brief)
- AGENTS.md: no submit locking, duplicate suppression, honeypot or /api/quote interception on moving forms (conflicts with brief's "Duplicate submission prevention").
- Office page content, metadata and links frozen until 2027-01-20 (owner decision); #218 changed it 2026-12-24, reported, not touched again.
- Tracking mode, container IDs, Web3Forms keys, env vars unchanged. No advance fixed moving price. $140 disposal fee only on /house-clearance-prices-adelaide/.
- Titles rewritten by #216/#218 are kept unless a defect is shown.

## Tasks
- T1 S1,S2 mobile header and sticky bar (inline) - done, 77f9e17, ba467e2, 279f20e
- T2 S3 homepage hierarchy and height (inline) - done, 8cf4a02, b920888, d94b9f9, cc331f8; height 11.9% shorter, target 15-25% not met
- T3 S4 motion gaps (inline) - done, five-step journey b471966
- T4 S5 forms and pricing presentation (inline) - done, form order 26aceed, phone steps d94b9f9
- T5 S6 SEO verification and deltas (inline) - verified, no defect; WebKit not run
- T6 S7 reports and before/after screenshots (inline) - done

## Log
- L1 2026-12-25 request: pasted brief "ZQ REMOVALS ADELAIDE - PREMIUM VISUAL UPGRADE, ANIMATION SYSTEM, TECHNICAL SEO, LOCAL SEO AND CONVERSION OPTIMISATION", ending "Begin by inspecting the existing project, recording the baseline, creating the implementation checklist and then completing the actual work." (quoted in S1-S7; full text held in the session).
- L2 baseline: build and npm test pass at 7d5f362. Live 390px homepage 13,221px; header shows House Clearance + Clearance Quote buttons, no wordmark, no phone.
- L3 2026-12-25: default Playwright 934 passed; WebKit not runnable; reports in reports/zq-visual-seo-upgrade/. Resume note: push/deploy awaits owner.
L4 2026-12-25: Second pass after review. Commits: sticky bar on clearance pages; b920888 (truck hero, phone folds, order); 26aceed (quote form order; two deep-link tests now expect move details first, as the brief asks); b471966 (five-step journey). Evidence in reports/zq-visual-seo-upgrade/17_TEST_RESULTS.md. Height reached 9.5%, below the 15-25% target. Nothing pushed.
L5 2026-12-25: Advisor review. Fixed: storage crash in phone folds, skip link over logo, journey layout shift, hero double download. Added: phone quote steps, FAQ and why folds, brief section order. A first order change silently removed the service areas (build regex); caught by tests and fixed. Status: T1 done; T2 done, height target not met; T3 done; T4 done (phone steps); T5 verified except WebKit; T6 done.
