# Phase 3: conversion reliability, remaining defects, organic growth
Delivery: separate pull requests (A conversion and defects, B keywords and metadata, C suburb content, D performance and technical), each merged when release gates pass and then verified on production. Runner: Node 22.23.1; Playwright one project at a time. Tracking and enquiry requests are intercepted or mocked.

## Specs
S1. Business rules stay as owner-approved: ex-GST rates $65 / $75 / $89 per 30 minutes, GST 10%, mandatory one-hour call-out on every job, piano case by case, packing quoted separately, illustration disclosures kept. No new business conditions.
S2. Wherever a description or structured-data text shows a package rate, it also states the call-out. Titles and names are exempt (60-character limit).
S3. Revoking consent removes the Google Analytics and Ads cookies this site set. Consent requirements are never loosened.
S4. Office and interstate enquiries do not submit or display the small-truck rate.
S5. Individually assessed pages (interstate, piano, office, commercial) carry no company-wide price range in structured data; elsewhere it states the call-out.
S6. The home crew dropdown text meets 4.5:1 contrast.
S7. The privacy policy describes only verified behaviour, drops the obsolete Netlify wording, and makes no compliance claim.
S8. Duplicate enquiries: repository rules are not bypassed. If no compliant mechanism exists, record the conflicting rule and propose a narrow amendment for owner approval.
S9. Attribution survives a multi-page enquiry journey under the existing consent rule.

## Tasks
- T1 S1-S7, S9 (release A). Inline. Implemented; evidence in L5.
- T2 S8 amendment proposal. Written in L4; waiting for owner approval.
- T3 Keywords and metadata from refreshed Search Console data (release B). Pending.
- T4 Suburb differentiation with a repeatable similarity measure (release C). Pending.
- T5 Performance and technical checks (release D). Pending.
- T6 Final report. Pending.

## Log
- L1 (2026-11-30, summary; the owner's full brief is not published because this repository is public): continue after PRs #125-#131 with the specs above, then organic search, local, suburb, performance and reporting work; merge only when gates pass.
- L2: unmerged title commits checked against main. All their titles and descriptions conflict with current rules (ex-GST prices, "call-out may apply", a grand-piano promise) and main has newer text; the cost-guide link change is already reflected in built output (no page links to the old alias). Nothing is ported; the branch is left untouched.
- L3: conversion timing, measured with intercepted requests (6 runs each). Submit 6 s after accept: the tag-manager callback fired 20-30 ms after acceptance but the Ads request started at 143-484 ms, so the callback cannot replace the hold; the 1.5 s hold stays (about 1.0 s was seen once on production). Submit in the same instant as first-visit accept: request attempted 6/6 at 237-308 ms.
- L4 (S8): `AGENTS.md` line 48 forbids "replay/duplicate-request suppression, or submit-button locking" on public quote forms, and `tests/quote-form-response.test.mjs` enforces it, so no duplicate-suppression of any kind is implemented. Proposed narrow amendment, pending owner approval: "After Web3Forms has confirmed success for a form, that form may ignore further submits until the thank-you navigation starts (at most 2 seconds). Nothing changes before the provider responds, and failed submissions stay immediately resendable." The existing two-submits-before-response test would stay valid. Duplicate Ads conversions can also be limited without code by setting the conversion action's Count to "One" (account setting, owner action; not verified).
- Engram mirror: pending (server unavailable).
- L5: release A. Failing tests first. Fixed: call-out added to three descriptions and two FAQ answers; revoking consent removes `_ga*` and `_gcl_*` cookies; small-truck choice disabled for office and interstate moves (hero and both quote forms); no company-wide price range on individually assessed pages; crew dropdown unreadable in WebKit only (the native control ignored the CSS colours); privacy page rewritten from code behaviour, with two unsupported compliance statements removed. S9 already held: attribution survives a three-page journey (Chromium test; WebKit over HTTPS). Quote links with `?move_scope=` do not pre-select anything (older gap, unchanged). Checks: 622 node tests pass; npm test, tsc, SEO validation and diff check pass; Playwright Desktop 1440 and Mobile 360: 58 passed, 21 skipped each; chat journey under its 375/390/1366 project names: 14 passed in Chromium and WebKit (it had not run in earlier releases); Firefox full suite: only conversion-tracking:130 fails; WebKit stitch 19/19, tracking 20 passed, with :130, :258, :282 and the new attribution journey failing on the local http server only (the journey passes over HTTPS).
- L6 (2026-11-30): owner, verbatim: "remove zq ai if its  problem", then "just remove it leave it". Live checks before removal (generic questions, sessions deleted, nothing submitted): pricing, call-out, piano and interstate answers were correct; packing answers invented an hourly basis and materials charge. Removed the website chat assistant: widget, /api/ai-chat, /api/ai-chat-submit, their tests, loader tags, cache rule and privacy wording. The privacy button now sits in the corner (above the sticky bar on phones). api/ai-lead.js stays: it has no website caller, needs a server secret and is off unless enabled in hosting settings. The Cloud Run agent and hosting environment variables are outside the repository and were not changed. Checks: 602 node tests pass; npm test, tsc, SEO validation, diff check pass; Playwright Desktop 1440, Mobile 360 and 320: 57 passed each.
