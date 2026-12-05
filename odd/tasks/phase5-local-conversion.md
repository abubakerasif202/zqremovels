# Phase 5: advanced SEO, local search and conversion recovery
Objective: verify the 5 December 2026 audit against the repository and production, and fix confirmed defects only. Branch: `seo/phase5-local-conversion` (worktree `zqremovels-worktrees/phase5-seo`), separate PRs per release.
Delivery: ask-on-risk, one PR per release. Runner: `node:test` (`npm test`), `npm run seo:validate`, Playwright (`npm run test:visual-mobile`). Node 22.23.5.

## Specs
- S1 Classify every audit item as "Confirmed current defect", "Already resolved", "Partially implemented", "Requires owner confirmation", "Requires external account access" or "Unsupported or incorrect recommendation".
- S2 Domain and redirects: "Implement missing permanent redirects only when a relevant destination exists." "Avoid blanket homepage redirects, redirect loops, unnecessary redirect chains and soft 404s." Preserve `/adelaide-moving-guides/how-much-do-removalists-cost-adelaide/` → `/adelaide-moving-guides/removalists-cost-adelaide/`.
- S3 Pricing: "Locate or extend the existing single source of truth." "Do not change the underlying business rates." "Confirm that displayed package selections match the actual submitted package and rate." The call-out charge applies to every job (owner-confirmed 2026-11-30, PR #130); this phrasing stays.
- S4 Identity and reviews: "Centralise the rating, count, source and verification date rather than maintaining multiple hardcoded values." "Do not display fabricated, unverified or incorrectly attributed reviews." No public street address.
- S5 On-page: each page has "A distinct primary search intent", "Unique and descriptive title", and so on. "Avoid unnecessarily long titles, keyword stuffing, unsupported claims and dynamic review counts that become stale in metadata." Titles changed by PR #149 (live 2026-12-03) stay frozen until measurement (~2026-12-31); this is a decision, see L2.
- S6 Northern Adelaide: "Inspect and improve the existing hub and suburb pages before considering new ones." "Do not create duplicates." "Verify factual local references." "Avoid doorway pages and bulk AI-generated city-swap content."
- S7 Structured data: "Do not add fabricated geocoordinates, opening hours, ratings, offers or public addresses." "Validate generated JSON-LD syntax and entity references."
- S8 Mobile, forms and CWV: "Fix verified issues including horizontal overflow, overlapping floating elements, obscured inputs, unexpected layout shifts and broken tap targets." "Do not send fake customer enquiries to production." "Do not claim that real-user Core Web Vitals have passed based solely on Lighthouse laboratory results."
- S9 GBP plan and GSC indexing plan are reports for owner action. "Do not automatically change GBP settings from the website repository." They are kept private (repo is public).
- S10 Tests: "Run all existing project tests, SEO validators and production build commands." "Run `git diff --check`." "Do not disable failing tests to obtain a successful result."
- S11 Delivery: "Merge and deploy only if the repository's existing authorisation and release rules allow it, required checks pass and no blocking reviews remain." "Never bypass branch protection."

## Tasks
- T1 S1,S2,S4,S5,S7 inline: audit classification and evidence (redirect table, titles, reviews, schema).
- T2 S3 inline: remove duplicated rate literals (`seo-v4.mjs` meta descriptions → `movingRates`; delete unused `src/components/QuoteForm.astro`). Prove the built HTML is byte-identical.
- T3 S6 inline: Northern Adelaide hub and suburb-page enrichment with sourced facts, similarity measured.
- T4 S8 inline: mobile, forms and CWV checks; fix only verified defects.
- T5 S9 inline: private GBP action plan and GSC indexing plan in `zqremovels-worktrees/phase2-research/`.
- T6 S10,S11 inline: full validation, PRs, preview, deploy decision, report.

## Log
- L1 2026-12-05 User request: "ZQ Removals Adelaide — Phase 5: Advanced SEO, Local Search & Conversion Recovery" (full brief in the session; 13 phases). Key lines quoted in S1-S11.
- L2 Baseline at origin/main 9524956: build PASS, seo:validate 80 pages / 0 bad / 79 sitemap URLs. Domains: every zqremovals.au variant 308s to the apex host, keeping the path; http variants of zqremovals.au and www.zqremovalsadelaide.com.au take 2 hops (Vercel domain layer, external). Cost-guide migration 301→200 PASS. /moving-checklist/, /quote/ and /get-a-quote/ are 404 with no repo or GSC evidence that they ever existed: no redirect. Live review count is 113 (Vercel prebuild refreshes it from the Places API); repo JSON 109 is the local fallback. Hours 07:00-19:00 daily match the owner-confirmed GBP. Unmerged commits 73d6b51 and 12f3c6a (seo/serp-ctr-titles) put pre-GST "$75/30 min" prices into titles: obsolete, not applied. Title freeze: pricing and contact are in PR #149's measurement set; the audit's suggested home, pricing and contact titles are deferred.
