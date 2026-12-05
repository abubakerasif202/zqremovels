# Phase 6: performance, conversion tracking and technical SEO completion
Objective: finish the verified Phase 6 work on top of Phase 5 (main 8fe686c). Each release is its own branch and PR: storage cleanup and redirects, conversion tracking, performance, cross-browser tests.
Delivery: ask-on-risk. Runner: `node:test` (`npm test`), `npm run seo:validate`, Playwright. Node 22.23.5. Worktree `zqremovels-worktrees/phase6`.

## Specs
- S1 Storage: "Remove misleading service claims from Salisbury's hero image alt text, logisticsLabel and affected cards." "Replace outdated internal links with genuinely relevant canonical service links, or remove the links where no suitable replacement exists." "Preserve useful informational references to storage where they do not advertise an unavailable service." "Do not create a new storage service page." "Add regression tests preventing retired service claims and inappropriate internal links."
- S2 Redirects: "Record every HTTP status, Location header, redirect hop, final response, canonical and robots directive." "Investigate the two Search Console redirect errors using current HTTP evidence." "Preserve the existing canonical removalist cost guide." "Ensure internal links point directly to their intended canonical destinations." "Do not change email DNS records or compromise HTTP-to-HTTPS security merely to eliminate one redirect hop."
- S3 Sitemap: "Compare unique canonical URLs against the previously reported 154 discovered sitemap pages and 80 indexed pages." "Do not assume the discrepancy is an error until the report dates and URL scopes have been reconciled." "Verify the production-only clearance routes separately".
- S4 Tracking: "Verify that a successful accepted moving enquiry produces exactly one intended lead event." "Verify property clearance enquiries independently." "Failed submissions do not trigger conversions." "Repeated clicks do not generate duplicate leads." "Confirmation-page refreshes do not generate duplicate conversions." "Phone clicks remain distinct from confirmed enquiries." "Consent restrictions remain respected." "Do not send fake customer enquiries to production." "Do not create duplicate analytics tags or conversion events." "Prepare an exact Google account configuration checklist".
- S5 Performance: "Identify the highest-impact causes through browser performance traces." "Implement incremental CSS separation by page type where evidence supports it." "Preserve existing visual design and responsive behaviour." "Do not indiscriminately remove unused CSS based on a single page load." "Run repeated comparable measurements before and after changes." Targets (not guarantees): mobile Lighthouse 90+, LCP < 2.5 s, TBT < 200 ms, CLS < 0.1.
- S6 Cross-browser: "Extend the existing Playwright configuration to include Firefox and WebKit." "Preserve Chromium coverage." "Keep WebKit testing distinct from testing on real iPhones or Safari devices." "Do not disable existing tests to make the build pass."
- S7 SEO experiment: "Do not rewrite homepage, pricing or contact page titles prematurely." "Prepare a Search Console comparison framework for assessing impressions, clicks, CTR, ranking position and branded versus non-branded traffic."
- S8 Delivery: "Merge only when applicable checks pass, no blocking reviews remain and existing release authorisation permits deployment." "Do not claim improved rankings, confirmed leads or real-user performance without supporting evidence."

## Tasks
- T1 S2,S3 inline: redirect table, GSC redirect errors, sitemap reconciliation. No code unless a defect is proven.
- T2 S1 inline: retired storage cleanup plus regression tests (PR 1).
- T3 S4 inline: verify the moving-quote conversion contract; clearance tracking gap; Google account checklist (PR 2 only if a repo defect is proven).
- T4 S5 inline: traces, before/after Lighthouse (3 runs each), evidence-led CSS work (PR 3).
- T5 S6 inline: Firefox and WebKit Playwright projects (PR 4).
- T6 S7 inline: GSC comparison framework (private report).
- T7 S8 inline: releases, live verification, report.

## Log
- L1 2026-12-06 User request: "ZQ Removals Adelaide — Phase 6: Performance, Conversion Tracking & Technical SEO Completion" (7 phases plus final deliverables; key lines quoted in S1-S8).
- L2 T1 live evidence:
  - Secondary domains: https zqremovals.au and www.zqremovals.au 308 straight to the apex canonical, keeping the path. Their http variants take 2 hops: Vercel's HTTPS upgrade (308), then the domain redirect.
  - http://www.zqremovalsadelaide.com.au also takes 2 hops; http apex takes 1.
  - /quote/, /get-a-quote/, /quote.html, /moving-checklist/, /moving-checklist.html and /adelaide-moving-guides/moving-checklist/ return 404 with noindex.
  - Cost guide: the old URL 301s to /adelaide-moving-guides/removalists-cost-adelaide/ (200, self canonical).
  - Storage planning guide: 308 to /adelaide-moving-guides/. Storage-friendly page: 308 to /interstate-removals-adelaide/. Both destinations return 200 and are self canonical. These redirects date from e8e99fb (2026-08-29).
  - GSC URL inspection reports "Redirect error" for the storage planning guide (last crawl 2026-12-02). The storage-friendly URL is "URL is unknown to Google". A trace with a Googlebot user agent today shows one clean 308 to a 200, so the error does not reproduce now.
  - Sitemap: the index has 5 children. Pages 7, services 25, suburbs 46 and guides 11 sum to 89. The images sitemap repeats 65 of those URLs, with 71 image:loc entries.
  - 154 `<url>` entries cover 89 unique URLs. All 89 return 200, are self canonical and indexable; the 7 clearance URLs among them are OK.
  - The GSC sitemap API reports submitted web 154 and image 70 (last downloaded 2026-12-04). So "154 discovered" counts entries, not pages.
- L3 T3 code map (explorer, spot-checked):
  - The moving quote fires `zq_quote_submitted` and `generate_lead` only after Web3Forms reports HTTP ok and `success:true`, with a UUIDv4. It dedupes per page session and sends nothing on failure. The thank-you page emits nothing.
  - Two submits before the provider answers become two leads. AGENTS.md allows this (owner-approved 2026-11-30 rule; only the 2 s window after success is locked).
  - Clearance pages load no consent manager or analytics, and the clearance form emits no event. `approvedClearanceRelease` says "analytics have no recorded evidence and stay blocked". This is an owner decision.
  - The Ads conversion ID and label are not in the repo; they live in GTM. GTM container GTM-WJGKPXFL is hard-coded in Layout.astro.
- L4 T2 (branch fix/retired-storage-cleanup).
  - Evidence that storage is retired is limited:
    - The storage-friendly page was folded into the interstate page (e8e99fb) and PR #152 retired the storage-planning guide.
    - No owner statement says ZQ never moves goods to or from a storage unit, and the keyword-map memory lists storage as an unverified service.
    - So this release removes only what is provably misleading. Storage wording elsewhere (Reynella, Noarlunga and Woodcroft labels, pages.json descriptions, the interstate FAQ, the contact "Storage Facility" option) is an owner question.
  - Why the existing guards missed it: the build rewrites source links to redirect sources (`consolidatedHrefMap`), so 10 built pages showed "storage-friendly/aware removals" anchors that landed on /interstate-removals-adelaide/. The built-output guards can't see that.
  - RED: the new `tests/retired-storage-service.test.mjs` failed on 6 source links, 10 built anchors and Salisbury's alt text.
  - Fix:
    - Link pools: the cheap-removalists sibling, coastal cluster and northern cluster storage links became packing-services links; the southern and office-relocation entries were removed; the storage card was dropped from house-removals.
    - Salisbury: `logisticsLabel` is now "houses, townhouses and units"; the hyperlocal property mix and the three Salisbury cards no longer say storage.
  - GREEN 3/3.
  - Differential build against main: exactly 14 pages changed. The history script also flagged 4 more pages; those are production-render noise and were not recorded. Sitemap lastmod 2026-12-05 (UTC) recorded for the 14.
  - npm test 740/0, seo:validate 80 pages, git diff --check clean.
- L5 T4 baseline: live mobile Lighthouse, 3 runs each, medians:
  - Home 89 (88/89/99), LCP 2,216 ms, TBT 230 ms, CLS 0.
  - Adelaide hub 79 (96/65/79), LCP 2,918 ms, TBT 484 ms.
  - Salisbury 94, LCP 2,253 ms, TBT 214 ms.
  - Property clearance 100, LCP 1,584 ms, TBT 0. Clearance pages load neither site.js nor consent or analytics.
  - The scores vary too much to judge on 3 runs; use traces.
