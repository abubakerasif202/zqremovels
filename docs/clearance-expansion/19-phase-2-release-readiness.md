# Phase 2 release handoff — ZQ Property Clearance

**Decision:** Local commercial review candidate. Not a live service, production deployment, or authorised public PR. Branch `feat/property-clearance-market-expansion`; changes since `b9d656d`; technical snapshot `e688945`. The earlier receipt covers `b695176` only.

## Pull request draft

**Summary.** Advance the existing 14-route clearance preview without changing removalist rates, quotes, routing or tracking. Use distinct housing, estate, furniture, downsizing, garage, rental, commercial and pre-sale scopes; a unified house and estate cost guide; and a partner walkthrough that asks for the referrer's role, not client documents. All preview routes remain noindex and none appear in the sitemap.

**Changes.** Bound server admission independently of provider cancellation. Respond to uncertain outcomes with the original reference and Retry-After; keep the identical UUID and body in the form and require an atomic durable adapter for any replay. Separate outbox admission from delivery; the staff message contains the reference only. Public builds ignore old inherited preview flags except in identified Vercel Preview. Browser tests build separate output and mock the live contract without enabling it in the preview.

**Why.** A failed or timed-out network operation may already have committed; a new ID or false success could produce duplicate leads or misleading confirmations. Preview must never publish by accident. Clearance enquiries and pricing are not the moving quote funnel.

**Evidence and SEO.** The fixed-price offer, written scope, estate authority and keep list, unwanted-furniture carry-out, shed materials, and handover/agent context distinguish the routes. Pricing factors are useful without publishing unapproved tariffs. The [published evidence summary](18-commercial-activation.md) separates direct comparators, substitutes, and quotes without prices. Existing repository Search Console samples contained no matching clearance query or page rows; no demand or ranking is inferred. General rubbish, utility pages and overlapping secondary routes should not enter the first indexing wave. Drafts: [Ads](11-google-ads-strategy.md), [GBP](10-google-business-profile.md), [referrals and acknowledgement](12-lead-management.md).

**Risks.** A deployed supplier must enforce atomic reference + normalized intent uniqueness, queue inserts, quota and replay across instances. The handler supplies an absolute `deadlineAtMs` (Unix milliseconds) to the store but does not broadcast cancellation. The store must bound its own I/O and return errors through its admission promise; prove late commits and late failures on the approved adapter before enabling intake. Keep internal costs, allowances and margin out of marketing, customer messages and public Git.

**Rollback.** Disable clearance publish/intake and optional capabilities first, revert only the clearance release, rebuild, confirm the routes leave served output and sitemaps, and preserve admitted data under retention and audit policy. Do not change moving routing, prices, forms, provider keys or conversion tags. Expire the protected preview when review closes.

## Historical Windows verification and screenshots

Phase 1 baseline: 632/632 Node tests across 80 suites. Phase 2: 648/648 tests across 84 files, including the explicitly supplied private matrix, plus existing quote API smoke. TypeScript and syntax checks passed on Node 22.23.5. The normal production-style build with inherited preview flags emitted no clearance routes or preview assets; SEO validation passed for 80 existing pages (79 sitemap URLs, 65 image URLs). The readiness checker correctly exits 1 with nine blocked capabilities. Deployed behaviour and real provider delivery were not tested.

During the Windows review, public GitHub main was checked without authenticated access: 32421256200e67cb87a4d4229d90077633cb6ad0 vs cached feature base 8fb9268. The main-only change updates the Node minimum and Astro lockfile. Do not infer integration or updated dependency validation from local feature tests.

Local Chrome/Chromium, WebKit and Firefox clearance matrix: 20 passed and four intentional skips, with the all-route topology case run on 375 px and 1440 px rather than repeating it on four other projects. Hub and walkthrough checks ran on all six profiles. Every route remained noindex and apex-canonical; no preview contact collection occurred. Mock intake tested Retry-After seconds and date, duplicate clicks, network failure, and identical replay. Separate source-rendered clearance smoke covered 84 route/viewport combinations with no automated axe violations or horizontal overflow; that is not hosted deployment proof.

Existing moving browser suite: 477 passed, 42 skipped and one failed on the complete first run (fixture rejection feedback did not arrive before its 5 s assertion). The identical isolated case passed on re-run without a code change or a longer timeout. This is a non-clean initial run, not proof of a fully clean run or a clearance-caused regression. The checked-in moving rate schedule, booking frontend, moving quote API, route registry and Vercel config were unchanged from `b9d656d`.

Windows mobile Lighthouse lab from the built local preview:

| Route | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|---:|
| Property-clearance hub | 100 | 100 | 100 | 69 | 0.99 s | 0 | 0 ms |
| Deceased-estate clearance | 100 | 100 | 100 | 69 | 0.91 s | 0 | 0 ms |
| Enquiry walkthrough | 100 | 100 | 100 | 69 | 1.26 s | 0.019 | 0 ms |

Lighthouse's SEO score reflects intentional noindex; it is not a search ranking. Raw JSON and test logs can be retained in the ignored local release folder.

| View | Before | After |
|---|---|---|
| Hub / 375 px | [Phase 1](evidence/chromium-375-hub.webp) | [Phase 2](evidence/phase-2-hub-mobile.webp) |
| Hub / 1440 px | [Phase 1](evidence/chromium-desktop-hub.webp) | [Phase 2](evidence/phase-2-hub-desktop.webp) |
| Walkthrough / 375 px | [Phase 1](evidence/chromium-375-review.webp) | [Phase 2](evidence/phase-2-walkthrough-mobile.webp) |
| Estate / 375 px | Baseline not captured | [Phase 2](evidence/phase-2-estate-mobile.webp) |
| Partnerships / 1440 px | Baseline not captured | [Phase 2](evidence/phase-2-partners-desktop.webp) |

## Local preview and production isolation

Use Node 22; `22.23.5` also meets current public main's minimum `22.23.4`. From the feature worktree:

```powershell
npm ci
node scripts/serve-clearance-preview.mjs
# Open http://127.0.0.1:3000/property-clearance-adelaide/
npx playwright test --config tests/clearance-playwright.config.ts
npm run build
npm run seo:validate
node scripts/check-clearance-readiness.mjs
```

The local build writes `node_modules/.cache/zq-clearance-preview`, not the deployment output. The Playwright config builds on port 3117 using the locked repository dependencies; install the matching browsers if not present (`npx playwright install chromium firefox webkit`). A readiness exit of 1 is expected: this revision has no live provider or approved production bindings. Use temporary test-only fixtures, never real customer data, to exercise admission.

The checked-in Vercel output stays `site-dist`. For an **authorised hosted review only**, verify the local GitHub destination `abubakerasif202/zqremovels`, expected Vercel project `zq` (repository history, not fresh authenticated metadata), branch and approved identity. Enable Deployment Protection before deployment. Scope `ZQ_CLEARANCE_MODE=preview` to Preview only; the generator requires Vercel-marked `VERCEL=1` and `VERCEL_ENV=preview`. Verify an unauthenticated visitor cannot access it and a reviewer can. Noindex is not access control. Do not use production provider credentials or real customer data in Preview.

## Production decisions and exact configuration

Every production request flag below defaults off. Use the exact value `1` only in a later approved implementation with independently reviewed binding evidence. Flags alone are not operational; there are no live provider credential names to populate until adapters and destinations are approved and bound.

| Request flag | Required proof before enabling |
|---|---|
| `ZQ_CLEARANCE_PUBLIC_PAGES` | Approve service list, Adelaide coverage, assessments, ordinary material types, written scope and operational insurance/safety. Bind reviewed pages. |
| `ZQ_CLEARANCE_INDEXING` | Approved live public pages, approved canonical index list, sitemap/robots validation and live status. |
| `ZQ_CLEARANCE_PUBLIC_PRICING` | Approve private worksheet, actual crew and disposal invoices, accounting/GST and customer-facing terms. |
| `ZQ_CLEARANCE_ESTIMATOR` | Approved tariff, estimator accuracy/ranges and tested mount; independent of static tariff publication. |
| `ZQ_CLEARANCE_LIVE_ENQUIRIES` | Approved durable database/queue with canonical origin, least privilege, replay conflicts, quota, retention, audit and provider-owned I/O deadlines. |
| `ZQ_CLEARANCE_CUSTOMER_ACKNOWLEDGEMENTS` | Durable intake, approved sending identity, stable delivery keys, copy and actual approved test inbox proof. |
| `ZQ_CLEARANCE_STAFF_NOTIFICATIONS` | Durable intake, agreed staff destination and ownership/SLA, private reference lookup and actual approved test inbox proof. |
| `ZQ_CLEARANCE_PRIVATE_PHOTOS` | Durable intake, approved private media bucket, content validation/scanning, restricted retrieval, deletion/retention, access audit. No photo uploads are implemented on the live path. |
| `ZQ_CLEARANCE_ANALYTICS` | Approved, separately gated property/event sink, visitor consent, no PII, once-only accepted submission event and no double-counting moving conversions. |

Provider audit: this checkout contains moving/AI lead Web3Forms and Redis wiring, not an approved clearance store, mail identity or photo bucket. That does not prove clearance delivery or atomic admission. The checked-in defaults do not adopt those moving credentials. `createClearanceIntake` requires an explicitly injected atomic store and separately injected staff/customer delivery functions; the adapters support test contract verification only.

## Activation sequence

1. Approve launch scope, facilities, staff/handling, tax terms, customer pricing policy and restricted services. Review internal worksheet outside Git.
2. Prepare a disclosure-safe release export based on current main. The historical feature branch is not automatically pushable: earlier commits and proposal files need the same privacy scan as the final tree. Do not publish private worksheet data in Git, artifacts or Preview.
3. Authorise the exact GitHub/Vercel operations and identity. Reconfirm current main and project, check candidate, create protected Preview only if authorised, and verify anonymous denial and approved reviewer access.
4. Bind real store, queue, staff and customer providers in an approved isolated environment; run late admission, replay, rate limit, provider timeouts and rejected delivery checks. Prove actual destination/inbox delivery; no booking from acknowledgement. Keep photos, estimator, tariff and analytics off unless independently approved and verified.
5. Authorise production publication separately. Smoke moving quotes and prices, dark/visible routes, intake readiness and legitimate test receipt; confirm rollback. Index only proof-ready routes after live validation. Enable Ads/GBP only on later explicit release approval.


## WSL continuation, 1 December 2026

The linked Windows worktree remained at `814f6a5` with its six pending files. Their exact diff was recovered and verified in an isolated Linux copy. Admission gives providers the absolute `deadlineAtMs` while its own timer bounds the response. The same submission reference and Retry-After survive uncertain outcomes. The focused tests exercised cancellation callbacks, stalls, late commits and late rejections, cross-instance replay, duplicate prevention, and the default-off provider requirements.

On the preview, the mobile partner shortcut carries referral intent into the walkthrough. The walkthrough omits the duplicate sticky shortcut to its own route. The estate introduction and fixed-quote variation FAQ now guide customers through decisions before the scope changes. A source audit checked all 14 routes and 235 internal links and fragments, including apex canonicals, unique titles and descriptions, noindex, and the absence of tariffs or a live intake marker.

GitHub `main` was verified at `32421256200e67cb87a4d4229d90077633cb6ad0`. The feature was six commits ahead and one behind that base. The main-only commit upgrades Astro to 7.4.13 and raises the Node 22 minimum to 22.23.4. The merge-tree simulation found no conflicts. The prepared patch uses that main revision and its exact dependency files. Apply the patch to a fresh checkout of main to exclude the original branch history. The patch omits the historical internal pricing module, its literal test data and local task ledgers. The current matrix and archived planning history stay local. The moving route registry, prices, booking code, redirects and Vercel configuration have no source diff from main.

The available native WSL distro was Ubuntu 26.04.1 with Bash and Linux Node 22.23.5. The requested Ubuntu 24.04 environment could not be entered from this session. Registry DNS was unavailable and the exact Linux esbuild and Lightning CSS packages were missing from the install. A locked offline installation with lifecycle scripts disabled allowed source checks but left the native build incomplete. Playwright 1.60 rejected browser installation on Ubuntu 26.04 and the sandbox blocked a native Chromium startup and a loopback socket probe.

| Check | WSL result |
|---|---|
| Focused clearance Node tests, with the ignored matrix supplied | 30 passed, 0 failed, 0 skipped |
| Quote API smoke | Passed |
| Complete Node file sweep, one invocation per file | 29 of 84 files passed, 55 failed. 188 cases passed, 316 failed, 0 skipped. Failures include unavailable native modules, missing generated output and denied subprocesses. This run does not establish a clean full-suite baseline. |
| TypeScript, changed JavaScript syntax and Git whitespace checks | Passed |
| Production-style build with inherited preview flags | Failed before output on missing native Lightning CSS |
| SEO validator | Blocked by missing generated output |
| Clearance and removalist Playwright | Discovered 24 and 520 cases respectively. Both stopped at web-server setup, with zero test bodies run. |
| Readability, Lighthouse and current screenshots | Blocked by build and browser setup. The screenshots above are historical. |
| Readiness checker | Expected exit 1. All nine capabilities off and blocked. |

Candidate `814f6a5` was declined for native review. No review receipt, local release commit, push, hosted preview or deployment resulted from this continuation. The next technical milestone is a clean run on Ubuntu 24.04 with the locked Linux dependencies and browsers, followed by current desktop and mobile screenshot review. The next commercial milestone is written operations and finance approval per service, then an approved durable provider trial with actual destination evidence. Production approval is separate. Keep publication, pricing, indexing, intake, photos and advertising disabled in the meantime.

## Final WSL release candidate

The Linux checkout matched the disclosure-safe export tree `a85e638fd057bad4eb76cf6f91f7405e520247e6` before the final fixes. The candidate is based directly on GitHub main `32421256200e67cb87a4d4229d90077633cb6ad0`. The declined review of `814f6a5` remains part of the historical record.

The native WSL distribution reports Ubuntu 26.04 even though its registered name includes 24.04. Node 22.23.5 installed the locked Linux packages, including esbuild and Lightning CSS. The production build with inherited preview flags excluded all clearance pages and assets. Compared with current main, the only difference across 247 production output files was a generation timestamp in the route coverage report. The full Node suite passed 649 tests, including all 30 focused clearance tests and the private 16-scope worksheet check. The worksheet stays outside Git and both build outputs. The matching Playwright Ubuntu 24.04 image supplies the libraries for WebKit.

The final preview reduces excess navigation height at 320 px and keeps keyboard-focused links visible above the mobile quick-action bar. Browser assertions now exercise the partner referral's specific intent and the walkthrough controls. The hub keeps its labelled assessment illustration. The published offer, once approved, should use assessed fixed quotes with written scope and confirmation of variations.

For the first release, prioritise individual approvals for house, estate, partial property, furniture, downsizing and garage or shed clearances. Use the property hub for partial clearances and one cost guide for pricing questions. Rental, commercial and pre-sale pages have separate customer intents and stay in preview pending their own scope decisions. See the [launch approvals, intake binding and rollback checklist](15-deployment-checklist.md). The preview remains a local review candidate with no active production capabilities.
