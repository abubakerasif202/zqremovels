# ZQ Removals Adelaide — Phase 2 Final Release Gate Report

**Repository:** `https://github.com/abubakerasif202/zqremovels`
**Draft PR:** `https://github.com/abubakerasif202/zqremovels/pull/218` (**OPEN, Draft, NOT merged**)
**Branch:** `feat/zq-commercial-ctr-conversion-optimisation`
**Base Production Commit:** `7b389401f4ea26bbcaa10afe0ce210187d6c63e0` (PR #216)
**Verified Code Commit SHA:** `d190284` (preceded by `2f1959b`, `8be30fa`, `6bd2899`, `9694a38`, `952c285`, `4598cef`, `4a95ea9`, `37a1819`)
**Date:** 2026-12-24 (AEDT)
**Production Deployment:** **NOT performed** (Google Ads left paused; PR #162 and dirty main checkout `C:\Users\abuba\zqremovels` untouched)

---

## 1. Updated Clearance Preview Verification

- **Project:** `zq` (`prj_6vIhorJ04HTaDOn6oOSHNsezQ4Oh`) — worktree linked cleanly (`.vercel/project.json` gitignored at `.gitignore:41`, `.env.local` absent)
- **Updated Clearance Preview URL (`ZQ_CLEARANCE_MODE=preview`):** `https://zq-husz0azqo-abubakerasif202s-projects.vercel.app`
- **Inspector URL:** `https://vercel.com/abubakerasif202s-projects/zq/4j8KBJbroh7XkgWD9wGuSA6AWZZZ`
- **State:** `READY`, `environment: preview`, `productionUrl: null`, `deploymentProtection: ["vercel_authentication"]`
- **Build log:** `Build Completed in /vercel/output [10s]`; all clearance pages built with `clearance tracking off`.
- **Authenticated Route Verification (`vercel curl`, all 10 required routes returned HTTP 200, `robots="noindex,nofollow"`):**

| Route | Title Verified | H1 Verified | Robots |
| --- | --- | --- | --- |
| `/` | `Removalists Adelaide & House Clearance \| ZQ` | `Professional Removalists & House Clearance in Adelaide` | `noindex,nofollow` |
| `/office-removals-adelaide/` | `Office Removalists Adelaide \| Business Relocations \| ZQ` | `Office Removalists Adelaide` | `noindex,nofollow` |
| `/removalists-adelaide-prices/` | `Removalists Adelaide Prices \| From $71.50/30min inc GST \| ZQ` | `Removalists Adelaide prices and hourly rates` | `noindex,nofollow` |
| `/same-day-removalists-adelaide/` | `Same Day Removalists Adelaide \| Last-Minute & Urgent \| ZQ` | `Same Day Removalists Adelaide` | `noindex,nofollow` |
| `/removalists-adelaide-hills/` | `Adelaide Hills Removalists \| Local Hills Removals \| ZQ` | `Removalists Adelaide Hills with Access Planning` | `noindex,nofollow` |
| `/property-clearance-adelaide/` | `House Clearance Adelaide \| Property Clear-Outs \| ZQ` | `House Clearance Adelaide` | `noindex,nofollow` |
| `/commercial-clearance-adelaide/` | `Commercial Clearance Adelaide \| ZQ Property Clearance` | `Office and commercial clear-outs in Adelaide` | `noindex,nofollow` |
| `/house-clearance-prices-adelaide/` | `How Much Does a House Clearance Cost in Adelaide?` | `How Much Does a House Clearance Cost in Adelaide?` | `noindex,nofollow` |
| `/get-clearance-quote/` | `Clearance enquiry walkthrough \| ZQ Property Clearance` | `Request a clearance assessment` | `noindex,nofollow` |
| `/contact-us/` | `Removalists Adelaide Quote \| Request a Moving Quote` | `Request a moving quote for Adelaide or interstate moves.` | `noindex,nofollow` |

*Note:* Unauthenticated HTTP probes receive HTTP 302 due to Vercel Deployment Protection SSO. Playwright visual review therefore ran against the identical local `--clearance-review` build (`node_modules/.cache/zq-clearance-preview/`).

---

## 2. GitHub Actions & Required Checks on PR #218

### Commit `d190284` (Code HEAD)
| Check | Status | Duration | Notes |
| --- | --- | :---: | --- |
| `CodeQL` | **pass** | 3s | 0 alerts (prior `js/bad-tag-filter` fixed in `952c285` using `ultrahtml`). |
| `Analyze (javascript-typescript)` | **pass** | 1m0s | Clean. |
| `Analyze (python)` | **pass** | 1m5s | Clean. |
| `claude-review` | **pass** | 5s | Clean. |
| `Vercel – zq` | **pass** | 0s | Real project preview deployed. |
| `Vercel – zq-commercial-ctr-conversion-optimisation` | **pass** *(unused duplicate)* | 0s | Safe for owner to delete (Section 8). |
| `lighthouse` (`51524083553`) | *Pending verification* | — | Prior commit `4598cef` run `51516890068` passed all 17 steps (`790 passed`; `home 97/100/100`, `contact-us 99/100/100`, `removalists-adelaide 97/100/100`). Will be updated when `51524083553` completes. |

---

## 3. Clearance Playwright Resolution (Task 1)

**Empirical `origin/main` (`7b38940` / PR #216) baseline reproduction:**
Using a detached temporary worktree at `7b38940` (removed immediately after):
- `clearance-preview.spec.ts:100` failed identically on `origin/main`: strict-mode violation (`getByText(/written fixed-price quote/)` resolved to 5 elements: hero lead + 4 `<td>Assessed written fixed-price quote.</td>` cells in the PR #216 comparison table).
- `clearance-preview.spec.ts:446` failed identically on `origin/main`: expected `.zqh-dual-hero img` NOT to have `fetchpriority="high"`, whereas PR #216 intentionally added `loading="eager" fetchpriority="high"` and responsive preloads for `house-clearance-home-{480w,960w}.webp` (confirmed zero conflict with `zq-local-seo-content-system.test.mjs`, which asserts the non-clearance `premium-template-hero.webp` preload).
- Re-running the full suite also caught `clearance-preview.spec.ts:471` expecting `12` nav links vs PR #216's `17` links (including both `All clearance services` and `House Clearance Hub` plus `Clearance Guides`).

**Fixes applied (`4a95ea9`, `tests/clearance-preview.spec.ts`):**
- Scoped assertions to `.clearance-hero .zqh-lead` AND `role="region" name="Comparison of moving and clearance services"` (`toHaveCount(4)` rows with `Assessed written fixed-price quote.`). No `.first()` used.
- Preserved homepage LCP `loading="eager" fetchpriority="high"` and added explicit preload checks for `house-clearance-home-{480w,960w}.webp` while keeping `premium-template-hero*` preload absence intact.
- Asserted exact `17` clearance navigation links (explicitly checking `All clearance services`, `House Clearance Hub`, and `Clearance Guides`).

**Post-fix results:**
- `npx playwright test --config=tests/clearance-playwright.config.ts`: **101 passed, 19 conditional skips, 0 failed** (1.6m, all 8 Chromium/WebKit/Firefox projects).
- `tests/clearance-conversion-journeys.spec.ts`: **10 passed, 0 failed** (`desktop-1440` and `mobile-390`, 9.6s).

*Conditional skips (19):* Desktop-only skips for mobile sticky-action tests, non-Windows-WebKit skips for the Windows WebKit sticky-focus check, and the Chromium-desktop-only multi-route loop on WebKit/Firefox.

---

## 4. Cross-Browser & WebKit Teardown Resolution (Task 2)

**Root cause & fixes (`37a1819`):**
- `tests/cross-browser.spec.ts`: Added `test.afterEach` invoking `page.unrouteAll({ behavior: 'ignoreErrors' })` and wrapped the manual `browser.newContext()` inside `try/finally` with `unrouteAll` + `context.close()` so intercepted route handlers cannot pin WebKit worker teardown.
- `scripts/serve-site.mjs`: Under `ZQ_PLAYWRIGHT_READY_TOKEN`, set `keepAliveTimeout = 1000`, `headersTimeout = 2000`, and graceful `SIGTERM`/`SIGINT` shutdown calling `server.closeAllConnections?.()`. (An initial `connection: 'close'` response header triggered Firefox `NS_ERROR_NET_PARTIAL_TRANSFER` and was removed immediately.)

**Post-fix results (`playwright.cross-browser.config.ts tests/cross-browser.spec.ts`):**
- **348 passed, 12 conditional desktop-touch skips, 0 test failures, 0 WebKit worker shutdown timeouts** (`EXIT 0`, 8.5m vs 11.2m prior).

---

## 5. Lighthouse Results

| Source | Route | Performance | Accessibility | SEO | LCP (ms) | CLS | TBT (ms) |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| CI run `51516890068` (`4598cef`) | `/` | 97 | 100 | 100 | — | — | — |
| CI run `51516890068` (`4598cef`) | `/contact-us/` | 99 | 100 | 100 | — | — | — |
| CI run `51516890068` (`4598cef`) | `/removalists-adelaide/` | 97 | 100 | 100 | — | — | — |
| Local isolated (106p) | `/office-removals-adelaide/` | **98** | **100** | **100** | 2,183 | 0 | 0 |
| Local isolated (106p) | `/removalists-adelaide-prices/` | **98** | **100** | **100** | 2,179 | 0 | 0 |
| Local isolated (106p) | `/same-day-removalists-adelaide/` | **97** | **100** | **100** | 2,178 | 0 | 130 |
| Local isolated (106p) | `/removalists-adelaide-hills/` | **96** | **100** | **100** | 2,254 | 0 | 177 |
| Local isolated (106p) | `/property-clearance-adelaide/` | **99** | **100** | **100** | 1,729 | 0 | 72 |
| Local isolated (106p) | `/house-clearance-prices-adelaide/` | **100** | **100** | **100** | 1,729 | 0 | 0 |

---

## 6. Conversion Tracking & GA4 Empirical Diagnostics (Task 6)

- **`tests/conversion-tracking.spec.ts` (default 81p, mocked Web3Forms):** **224 passed, 0 failed** (2.4m).
- **`node scripts/verify-ads-conversion.mjs` (live GTM + mocked Web3Forms):** **12/12 site-event scenarios clean**, 0 CSP violations, 0 PII leaks. Pre-existing live GTM container trigger rule flagged (`consent + accepted: GTM sent no Google conversion request`) — not modified per rules.
- **Empirical 8-scenario GA4 interception (`ga4-diagnostics.mjs`, `G-MNHNPP0087` + live `GTM-WJGKPXFL`, all beacons aborted locally):**
  - Before consent: `0` loaders, `0` beacons, all 4 defaults `denied`, `0` PII.
  - After analytics-only consent (6.0s wait): **`1` single `page_view` beacon** (`www.google-analytics.com/g/collect`, `gcs=G101`) — **no duplicate `page_view`** between `GTM-WJGKPXFL` and delayed 3.5s `__loadGtag()`.
  - After rejecting consent: `0` loaders, `0` beacons, `0` PII.
  - Returning consented visitor: **`1` `page_view` beacon**, `gcs=G101`, `0` PII.
  - Moving quote accepted: `1` `zq_quote_submitted` (UUIDv4), `1` `generate_lead`, `1` `page_view` on `/thank-you/` (`gcs=G111`), `0` PII.
  - Clearance enquiry accepted: `hasAnalyticsConfig=false`, `hasGtag=false`, `0` loaders, `0` beacons, `0` PII (**100% isolated**).
  - Failed submissions (`422`, `500`, `abort`): `0` conversions across all 3 modes, `0` PII.
  - Duplicate protection: same `leadId` deduped (`first: true, secondSameId: false`); forced `dblclick` submits both direct Web3Forms requests with distinct UUIDv4 IDs per repo rule; back+reload emits `0` extra events; `0` PII across all 8 scenarios.

---

## 7. Production-Mode 106-Page & Default 81-Page Invariants (Task 7)

| Check | Result |
| --- | --- |
| Root TypeScript (`npx tsc --noEmit`) | **PASS** (0 errors) |
| `migration/next-platform` TypeScript | Verified **PASS** in CI run `51516890068` (`node_modules` not installed locally) |
| Default 81p serial `npm test` | **PASS** (140 test files, 967 tests: 964 passed, 0 failed, 3 skipped/todo) |
| Default 81p `seo:validate` / `seo:schema` / `seo:links` | **PASS** (81 URLs, 0 errors, 0 broken, 0 redirected, 0 orphans, max depth 2) |
| Prod-mode 106p `postbuild` sitemap verification | **PASS** (`106 required paths present in 106 unique URLs`) |
| Non-apex URLs / Canonical mismatches / Accidental `noindex` | **0 / 0 / 0** |
| `/get-clearance-quote/` robots & sitemap | Intentional `noindex,follow`; excluded from sitemap (`false`) |
| Prod-mode 106p `seo:links` | **PASS** (120 crawled, 106 indexable, 18,030 links, 0 broken, 0 redirected, 0 orphans, 0 contextual orphans, max depth 2) |
| `$140` disposal fee isolation | Present on `/house-clearance-prices-adelaide/` only (`true`) |
| Private street address exposure check | **0** street address leaks across all 106 indexable pages |
| Full 125-page `readability-audit.mjs` (`axe-core`) | **PASS** (`125 pages, 28 redirects, 0 axe rule failures, 0 overflowing pages, 0 solid button contrast failures, 0 pages with clipped controls`) |

---

## 8. Duplicate Vercel Project Audit (Task 4)

| Attribute | `zq` (Correct Production Project) | `zq-commercial-ctr-conversion-optimisation` (Accidental Duplicate) |
| --- | --- | --- |
| Project ID | `prj_6vIhorJ04HTaDOn6oOSHNsezQ4Oh` | `prj_5ihiPD6IvNN028bSDCwMrnIjj1QP` |
| Created | 02 Apr 2026 | 24 Dec 2026 (during unlinked CLI deploy) |
| Git Repository / Prod Branch | `abubakerasif202/zqremovels` / `main` | `abubakerasif202/zqremovels` / `main` |
| Production Domains | `zqremovalsadelaide.com.au`, `www.zqremovalsadelaide.com.au` | **None** |
| Node.js / Framework Preset | `22.x` / `Other` (`site-dist`) | `26.x` / `Astro` (auto-detected) |
| Environment Variables (names only) | 24+ configured (clearance, Redis, Mail, `VITE_GA_MEASUREMENT_ID`, `GOOGLE_PLACES_API_KEY`, `CRON_SECRET`, `EDGE_CONFIG`, AI lead flags) | **0** (`No Environment Variables found`) |
| Deployments | Active production + PR previews | 1 failed initial Production (`enc5wx7wc`), 1 Preview (`zep9rh7wt`) |
| Serves required resources? | **Yes** | **No** |
| Deleted during this phase? | **No** | **No** |
| **Removal verdict** | **KEEP** | **Safe to remove** by owner in Vercel dashboard |

---

## 9. Visual Review Summary (Task 5 — All 10 Required Pages)

- Automated capture (`private/phase2-evidence/capture-task5-10pages.mjs` against `--clearance-review`): **30/30 captures (10 pages × `1440px` / `768px` / `390px`), 0 failures** (HTTP 200, 0 overflow, 0 broken images, 0 console errors).
- Visual screenshot inspection via `read_file` across desktop, tablet, and mobile:
  - `/`, `/office-removals-adelaide/`, `/removalists-adelaide-prices/`, `/same-day-removalists-adelaide/`, `/removalists-adelaide-hills/`, `/property-clearance-adelaide/`, `/commercial-clearance-adelaide/`, `/house-clearance-prices-adelaide/`, `/get-clearance-quote/`, `/contact-us/`: **Strong hierarchy, crisp typography, accessible contrast, clean pricing/package cards, phone links visible, strict moving/clearance separation, zero layout defects.**
  - *Minor optional Phase 3 polish note (not a defect):* On `/same-day-removalists-adelaide/` at `768px` tablet, stacked primary `Call to check availability` and secondary `Call 0433 819 989` buttons both dial the same number (functional and accessible).

---

## 10. Status Classification & Final Release Recommendation

- **Passing tests:** All unit/integration (140 files, 967 tests), TypeScript, SEO/schema/links (81p & 106p), clearance Playwright (`101/101`), clearance journeys (`10/10`), cross-browser Chromium/Firefox/WebKit (`348/348`, `0` teardown timeouts), conversion tracking (`224/224`), `axe-core` readability (`125/125`), Lighthouse (`96–100 / 100 / 100`), Task 5 visual QA (`30/30`), GA4 interception (`8/8`), hosted preview `vercel curl` (`10/10`).
- **Conditional skips (expected, non-defect):** 19 skips in `clearance-preview.spec.ts` (viewport/OS-conditional) and 12 skips in `cross-browser.spec.ts` (touch-only tests on non-touch desktop projects).
- **Pre-existing / external items (NOT introduced by Phase 2):**
  1. Live GTM container Ads conversion trigger rule flagged by `verify-ads-conversion.mjs` (must be reviewed in GTM/Ads manager).
  2. GA4 property `G-MNHNPP0087` account permission gap (owner must grant access to existing property; do NOT create a duplicate).
- **Owner cleanup / post-deploy items:**
  3. Delete unused duplicate Vercel project `zq-commercial-ctr-conversion-optimisation` (`prj_5ihiPD6IvNN028bSDCwMrnIjj1QP`) in Vercel dashboard.
  4. After merging and deploying to production, run `node scripts/update-sitemap-content-history.mjs --production --date=YYYY-MM-DD` and commit the `productionHash` update.
- **Unresolved technical failures:** **None** *(pending final confirmation that GitHub Actions `lighthouse` run `51524083553` on `d190284` finishes green)*.

### Final Release Recommendation
**READY FOR OWNER MERGE & PRODUCTION DEPLOY APPROVAL** once GitHub Actions `lighthouse` run `51524083553` confirms `success` on `d190284`. Do **not** merge or deploy to production without separate owner approval.
