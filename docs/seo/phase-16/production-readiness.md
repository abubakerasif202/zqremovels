# Phase 16B: Clearance Release Safety & Production Readiness

Date: 2026-12-19. Branch: `seo/phase-16-production-authority` (integrated from Phase 14 `33c1c76` + Phase 15 `787ff8a` over `origin/main` `a9e42b6`).

## 1. Release Gate Audit (`lib/clearance/activation.server.mjs`)

`clearanceBuildMode(env, { localReview, evidence })` enforces strict separation between normal builds, Vercel Previews, local review builds, and production:

- **Default / local build without `--clearance-review`**: returns `off` (clearance routes omitted).
- **Vercel Preview (`VERCEL=1`, `VERCEL_ENV=preview`)**: returns `off` unless `ZQ_CLEARANCE_MODE=preview` is explicitly set (`hosted-review`, forced `noindex,nofollow`). Ordinary Vercel previews therefore return `404` for clearance URLs by design — this is expected safeguard behavior, not a production defect.
- **Local clearance review (`node scripts/build-site.mjs --clearance-review`)**: writes to `node_modules/.cache/zq-clearance-preview`, renders all 13 clearance routes as `noindex,nofollow`, disables contact submission fields, and strips Web3Forms provider config.
- **Vercel Production (`VERCEL=1`, `VERCEL_ENV=production`)**: enables `live` only when `clearanceReadiness(env, approvedClearanceRelease).ready === true`, requiring all four mandatory capabilities (`publicPages`, `liveEnquiries`, `customerAcknowledgements`, `staffNotifications`) to have both env flags `= '1'` and `approvedClearanceRelease` evidence `=== true`, AND ensuring no unapproved capability (`publicPricing`, `estimator`, `privatePhotos`, `analytics`) is requested (`ready` drops to `false` if any blocked flag is requested).

Current `approvedClearanceRelease` state (preserved unchanged):
- `serviceScope: true`
- `publicRelease: true`
- `indexableRoutes: true`
- `durableAdmission: true` (Upstash atomic admission, replay/conflict guard, 30-day TTL)
- `customerMail: true` (Resend customer acknowledgement)
- `staffMail: true` (Resend staff notification with deduplicated enquiry reference)
- Unapproved / blocked capabilities (must remain `false`/unset): `publicPricing`, `estimator`, `privatePhotos`, `analytics`.

## 2. Live Production vs Integrated Candidate Verification

Verified read-only against `https://zqremovalsadelaide.com.au/` on 2026-12-19:

| Route | Live Status | Robots | Canonical Host | Live Schema Gap | Integrated Candidate (`seo/phase-16-production-authority`) |
|---|---|---|---|---|---|
| `/property-clearance-adelaide/` | 200 | `index,follow` | Apex match | Provider present | Service + provider (`#movingcompany`) + BreadcrumbList |
| `/house-clearance-prices-adelaide/` | 200 | `index,follow` | Apex match | Missing `publisher` on `WebPage` (Phase 13 live) | Fixed (Phase 14 `db32231`): `WebPage.publisher` -> `#movingcompany` |
| `/deceased-estate-clearance-adelaide/` | 200 | `index,follow` | Apex match | Provider present | Service + provider + contextual cross-links boosted |
| `/garage-clearance-adelaide/` | 200 | `index,follow` | Apex match | Provider present | Service + provider + Elizabeth contextual link (Phase 15) |
| `/rental-property-clearance-adelaide/` | 200 | `index,follow` | Apex match | Provider present | Service + provider + Munno Para contextual link (Phase 15) |
| `/commercial-clearance-adelaide/` | 200 | `index,follow` | Apex match | Provider present | Service + provider + contextual cross-links boosted |
| `/pre-sale-property-clearance-adelaide/` | 200 | `index,follow` | Apex match | Provider present | Service + provider + contextual cross-links boosted |
| `/furniture-disposal-adelaide/` | 200 | `index,follow` | Apex match | Provider present | Service + provider |
| `/downsizing-services-adelaide/` | 200 | `index,follow` | Apex match | Provider present | Service + provider |
| `/rubbish-removal-adelaide/` | 200 | `index,follow` | Apex match | Provider present | Service + provider |
| `/get-clearance-quote/` | 200 | `noindex,follow` | Apex match | None (expected) | Direct Web3Forms assessment intake (no analytics) |
| `/clearance-partnerships/` | 200 | `noindex,follow` | Apex match | None (expected) | Partner referral intake pathway (`?intent=partner`) |
| `/clearance-restricted-items/` | 200 | `noindex,follow` | Apex match | None (expected) | Hazards & restricted items guidance |

Verified redirects (live 2026-12-19):
- `https://zqremovalsadelaide.com.au/house-clearance-adelaide/` -> `301` -> `https://zqremovalsadelaide.com.au/property-clearance-adelaide/`
- `https://zqremovals.au/contact-us/` -> `308` -> `https://zqremovalsadelaide.com.au/contact-us/`

## 3. Verification Checks After Final Edit

- `node scripts/check-clearance-readiness.mjs`: Clean env exits `1` with all 9 capabilities `BLOCKED` (fails closed).
- `node scripts/build-site.mjs --clearance-review`: Succeeds (`138 page(s)` built in `node_modules/.cache/zq-clearance-preview`), all clearance pages `noindex,nofollow` with tracking off.
- `npm test` (including `tests/clearance-activation.test.mjs`, `tests/clearance-launch.test.mjs`, `tests/clearance-enquiry.test.mjs`, `tests/clearance-outbox.test.mjs`, `tests/clearance-provider.test.mjs`, `tests/clearance-analytics.test.mjs`, `tests/clearance-quote-layout.test.mjs`, `tests/phase14-clearance-growth.test.mjs`, `tests/phase15-suburb-clearance.test.mjs`, `tests/phase16-clearance-authority.test.mjs`, `tests/phase16-conversion-optimisation.test.mjs`): `quote API smoke checks passed` + **915 tests: 913 passed, 2 skipped, 0 failed**.
- `npx playwright test -c tests/clearance-playwright.config.ts --workers=1`: **101 passed, 19 skipped, 0 failed** across all 8 browser/viewport projects (`chromium-1280`, `chromium-1920`, `chromium-320`, `chromium-375`, `chromium-tablet`, `chromium-desktop`, `webkit-mobile`, `firefox-desktop`).
