# SEO audit follow-ups
Branch: `fix/seo-audit-followups`, fast-forwarded to `origin/main` 7bb0a50 on 2026-11-29. Delivery (supersedes the earlier local-only note, see L2): commit, push, PR, merge when rules permit, verify production. Strategy: single-pr with work-unit commits.
Test runner: Node 22 (nvm 22.23.1), `npm test`, `npm run build`, `npm run seo:validate`, Playwright.

## Specs
S1. “Published pricing is inconsistent.” Align genuinely full-price summaries with the approved $65/$75/$89 tiers while preserving scoped prices, quote terms and tracking.
S2. “Overlays compete with quote and call buttons.” Keep CTA and submit controls clear without altering consent choices or behaviour.
S3. “Five service and location pages reuse two old promotional images.” Replace unsafe imagery with approved local material or remove it, use truthful alt text, and omit recurring footer artwork from the image sitemap.
S4. “Suburb pages are too similar to justify expansion.” Differentiate the flagged pages using verified operational details, fix the house-prep service link, and do not invent case studies or add suburb URLs.
S5. “Mobile loading needs work.” Reduce below-fold truck-selector artwork transfer, preserve its approved illustration and validate mobile layout and lab measurements.
S6. “Clean up serviceType on the company entity and align the cost guide’s structured headline with its visible headline.” Keep service details on Service and preserve valid canonical data. Correct sitemap classification where useful. Do not change production redirects or account settings from a local fix request.
S7. "Use one authoritative pricing source." Approved: Small truck $65 / $130, Large truck + 2 movers $75 / $150, Large truck + 3 movers $89 / $178. "Small-truck crew requirements must be confirmed with the quote." "A one-hour call-out/travel charge applies where applicable." Includes the quote form. "Do not invent minimum hours, GST arrangements, crew requirements or other charges." "Add automated regression tests that prevent pricing drift."
S8. Phase 3 viewports 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440, 1920: "No horizontal overflow. No overlapping CTAs. No clipped form inputs. No obstructed submission buttons." "Do not send real test enquiries to customers or production business systems."
S9. Phases 5, 10, 12: technical SEO crawl, structured data and AI-search files, consent-preserving conversion tracking. "Do not change DNS, email records or Vercel domain bindings without separate authorisation."
S10. Phases 6-9: suburb content, keyword-to-page strategy from real GSC data, competitor research. "Do not fabricate business information, testimonials, completed moves or service capabilities."
S11. Phases 11, 13-15: median Lighthouse, quality gates, GitHub and production release, `docs/seo/ZQ-SEO-FINAL-IMPLEMENTATION-REPORT.md`, `reports/seo/`. "Do not disable, weaken or delete failing tests simply to achieve a passing result." "Do not bypass branch protection, security checks or required reviews."

## Tasks
- T1 S1/S6 — inline — done (node tests, SEO validation).
- T2 S2 — inline completion — layout probe and Playwright done.
- T3 S3/S5 — done; verifier rated S5 partial.
- T4 S4 — done for the six flagged suburbs only.
- T5 S7 — inline — done (pricing-drift.test.mjs).
- T6 S8 — pending: partial probe at 360/390/768/1440 only.
- T7 S9/S10 — delegated research (GSC, competitors, live crawl; named reason: parallel independent units, requested in L2), inline fixes — research done; remaining items listed below.
- T8 S11 — pending: Playwright, Lighthouse, push, PR, deploy, final report.

## Log
- L1: “fix all”
- Read-only audit scope and its evidence are retained in the conversation. Dirty original checkout is untouched; 8ca2d8f includes the locally available Phase 2 changes and is descended from cached origin/main. Deployed SHA is not assumed.
- L2 (2026-11-29): the owner asked to finish and release this repair (recovery, pricing, mobile UI, images, technical and local SEO, research, tests, GitHub release and final report). The full text is not published because this repository is public; the requirements it adds are quoted in S7-S11.

- 2026-11-29 evidence (Node 22.23.1). Baseline origin/main 7bb0a50: 581 pass, 0 fail. Inherited WIP after fast-forward: 579 pass, 8 fail (2 unfinished specs, 6 regressions). After fixes: `npm test` exit 0; 74 files, 594 pass, 0 fail; `npm run build` pass; `npm run seo:validate` 80 pages, 79 URLs, 0 bad; `git diff --check` pass.
- Image sitemap 79 to 65 entries: recurring footer artwork is excluded on purpose (S3).
- Consent notice: inherited in-flow version measured CLS 0.136-0.325 with JavaScript delayed 1.2s; parse-time reveal measures 0.000 on 12 route/viewport pairs (360, 390, 768, 1440; Chromium).
- $65 conflict: the 2026-11-21 owner allowlist still governs page copy. Shared copy on scoped pages is labelled large-truck. Quote forms now show all three packages (L2), the only widening of the allowlist test.
- Assertion changes: llms.txt heading (removed internal SEO wording), cost-guide breadcrumb (follows H1, S6), Toorak Gardens title ("From $75" was inaccurate), unfinished test selector (p.lede).
- Suburb meta descriptions keep their pinned wording (crew-tied prices, recent snippet tests); only Unley Park's "from $75" changed.
- Blocked: full Playwright run was stopped by the harness on 2026-11-29 for low system memory. No result. Do not restart without the user's request. No push, PR, merge or deploy until it passes.
- Open owner questions: homepage calculator "inc. GST" and "Blankets, straps & GST" claims are unverified (pre-existing, unchanged). Whether $65 should appear on every page.
- Not done: Lighthouse medians, Firefox/WebKit and the remaining viewports, broader suburb rewrites, conversion-tracking audit, extra legacy-host redirect hop (trailing slash is added before the host change; cause and repo fixability not yet investigated), final report in docs/seo.
- Delivery: slices are local commits on this branch; the branch exceeds 400 authored lines and L2 asks for one pull request.
- Schema note: per-suburb `areaServed` was removed from `MovingCompany` because one `@id` must describe one entity on every page; suburb detail remains on the `Service` node and the `WebPage` `about` node.
- Release checks 2026-11-29: production CSP `script-src` allows 'unsafe-inline' with no hash or nonce, so the parse-time reveal script is permitted. LCP effect of the in-flow notice is unmeasured; compare mobile Lighthouse without a consent cookie against the `_baseline-main` worktree before release.
- Review: `gentle-ai review assess --base-ref 7bb0a50 --committed-only` returned medium, review_due false (under_budget). Risk: items 2 (consent reveal) and 3 (shared company JSON-LD); one independent verifier is due after the browser gates.
- Engram mirror topic: `odd/seo-audit-followups/tasks`.
- 2026-11-30: user replied "Yes" to rerunning browser tests and Lighthouse. Playwright Chromium 8 projects: 357 pass, 147 configured skips, 0 fail. Found and fixed: header drawn over the notice; chat button covering quote/call buttons (hiding it broke chat availability, so it lifts instead). Chromium/Firefox/WebKit first visit: 132 page-width pairs, 0 problems. Lighthouse medians in reports/seo/2026-11-29. Independent verifier: no blockers; S2, S4 and S5 partial. S4 remains largely unresolved (Grange/West Beach similarity 0.58 to 0.55).
- 2026-11-29 (UTC) release: published from branch release/seo-audit-followups (same tree as fix/seo-audit-followups, recommitted so the full brief stays out of public history). Commits: e6608a0 (T2), 6361c32 (T3), 4259e49 (T1, T4, T5), 4721685 (report), baeadcb (CI fixes). Merged as 6cf4eb2; production smoke 0 problems.
- 2026-11-29 (UTC): Phase 4 gap closed. recon.md records media/ scenes as AI-generated; added visible Illustration labels and a footer disclosure (full-seo-followups test). A build-time TDZ error and a muted label colour were found and fixed before release. gentle-ai assess before this change: medium, review_due false (under_budget).
