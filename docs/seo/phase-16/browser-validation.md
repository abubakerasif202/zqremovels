# Phase 16J: Browser, Visual, Readability & Lighthouse Validation

Date: 2026-12-19. Branch: `seo/phase-16-production-authority`. All checks below ran **after** the final source edit (`site-src/content/clearance/quote.html`).

## 1. Cross-Browser & Viewport Coverage

| Suite | Command | Engines / Viewports | Result |
|---|---|---|---|
| Cross-browser core flows | `npx playwright test --config=playwright.cross-browser.config.ts tests/cross-browser.spec.ts --workers=2` | Chromium, Firefox, WebKit across `320px`, `360px`, `375px`, `390px`, `430px`, `768px`, `1024px`, `1366px`, `1440px`, `1920px` | **348 passed, 12 skipped, 0 failed** (6.6m) |
| Clearance preview & interactive form | `npx playwright test -c tests/clearance-playwright.config.ts --workers=1` | Chromium (`320`, `375`, `768`, `1280`, `1440`, `1920`), WebKit (`390`), Firefox (`1366`) | **101 passed, 19 skipped, 0 failed** (2.4m) |
| Phase 14 mobile & accessibility matrix | `PHASE14_SHOTS=artifacts/phase-16-after npm run test:mobile-qa` | Chromium across Phase 14 mobile/tablet/desktop viewports | **6 passed, 0 failed** (21.5s) |
| Mobile SEO visual regression | `npm run test:visual-mobile` | `320px`–`1920px` Chromium (`144` scheduled tests) | **102 passed, 42 skipped, 0 failed** (1.7m) |
| Conversion tracking & CMP consent | `npx playwright test tests/conversion-tracking.spec.ts --project="Desktop Chrome (1440px)" --project="Mobile Chrome (360px)"` | Chromium `360px` & `1440px` | **56 passed, 0 failed** (23.8s) |

## 2. Before / After Visual Inspection Evidence

Screenshots stored locally (untracked under `artifacts/phase-16-before/` and `artifacts/phase-16-after/`):

- **320px quote package overlap (`contact-320.png`):**
  - *Before:* Left-column identity note (`Crew confirmed with your quote` / `2 movers`) overlapped `.quote-package-rate` (`Minimum $572 inc GST` / `Minimum $660 inc GST`).
  - *After (`premium-site.css` fix):* Rate column stacks cleanly on row 2 col 2 below `375px`; zero overlap on `contact-320.png`.
- **390px quote form (`contact-390.png`):** Two-column horizontal alignment (`Small truck` vs `$71.50`) preserved unchanged.
- **Homepage (`home-320.png`, `home-1440.png`):** Existing hero typography, move-brief estimator, truck/crew selection, and `$71.50 per 30 minutes inc GST` trust bar preserved with zero overflow or layout shift.
- **Clearance preview screenshots (`artifacts/phase-16-after/clearance/`):** Inspected `chromium-320-review.png`, `chromium-375-get-clearance-quote.png`, `chromium-1280-review.png`, `chromium-320-hub.png`, and `chromium-375-clearance-restricted-items.png`. Verified optional `Property type`, `Access conditions`, `Items that must remain`, `Brief description (items to remove and access notes)`, `#clearance-planner` link, photo non-upload notice, and SA government disposal links render with zero clipping or horizontal overflow.

## 3. Readability & Accessibility (`npm run test:readability`)

Executed `node scripts/readability-audit.mjs` across `97` pages (`28` redirects, `5m37s`, exit `1` due solely to pre-existing base-branch findings):

- **Indexable site routes:** **0** axe violations and **0** solid-button contrast failures across **95 / 97** pages. One pre-existing flag recorded on `/` at `320px`–`430px` (`clippedControls`: bare `<input>` element with `class: ""`, untouched by Phase 16); `0` overflowing pages overall.
- **Pre-existing `noindex` concept debt (isolated on base `a9e42b6`):**
  - `/premium-moving-concepts/premium-hero-and-trust-section/`: `4` axe findings (`2` unique rules across viewports), `18` solid-button contrast failures (`btn btn-primary` `#FFFDF8` on `#B8F229`, ratio `1.31` vs `4.5`).
  - `/premium-moving-concepts/testimonials-and-premium-footer/`: `2` axe findings, `9` solid-button contrast failures.

## 4. Lighthouse Audit Comparison

| Environment / Source | Route | Perf | A11y | SEO | FCP (ms) | LCP (ms) | CLS | TBT (ms) |
|---|---|---|---|---|---|---|---|---|
| Phase 14 Live CDN Baseline (`a9e42b6`, mobile 3-run median) | `/` | `0.99` | — | — | `1358` | `2183` | `0.000` | `0` |
| Phase 14 Live CDN Baseline (`a9e42b6`, mobile 3-run median) | `/contact-us/` | `1.00` | — | — | `1059` | `1659` | `0.000` | `0` |
| Phase 16 Local `npm run lhci` (`serve-site.mjs`, uncompressed HTTP/1.1) | `/` (`home.json`) | `0.82` | `1.00` | `1.00` | `3006` | `3906` | `0.015` | `0` |
| Phase 16 Local `npm run lhci` (`serve-site.mjs`, uncompressed HTTP/1.1) | `/contact-us/` (`contact-us.json`) | `0.91` | `1.00` | `1.00` | `2328` | `3078` | `0.000` | `0` |
| Phase 16 Local `npm run lhci` (`serve-site.mjs`, uncompressed HTTP/1.1) | `/removalists-adelaide/` (`removalists-adelaide.json`) | `0.82` | `1.00` | `1.00` | `2929` | `3979` | `0.000` | `0` |

Note: `.lighthouserc.cjs` sets `categories:seo` (`1.00 >= 0.90`) as `error` and `categories:performance`/`largest-contentful-paint` as `warn`, so `npm run lhci` exited `0`. Verified in `scripts/serve-site.mjs` that local preview serves uncompressed static assets over HTTP/1.1 (inflating simulated slow-4G FCP/LCP by ~1.5s vs Vercel's edge Brotli/HTTP2 compression); uncompressed localhost runs are not directly comparable against live CDN production runs.

## 5. Post-Deployment Live CDN Lighthouse Comparison (Promoted `d583068` / `dpl_DNmcwmcnRLqeNM12h8My4tfm8tsU`)

Executed `node scripts/lighthouse-matrix.mjs --origin https://zqremovalsadelaide.com.au --runs 3 --out tmp/lh-phase16-live.json` using the exact same Lighthouse 13.5 configuration as `docs/seo/phase-14/lighthouse-live-baseline.json` (10 routes, mobile & desktop, 3-run medians):

| Route | Phase 14 Mobile Perf / LCP | Phase 16 Mobile Perf / LCP | Phase 16 Mobile CLS / TBT | Phase 16 Desktop Perf / LCP |
|---|---|---|---|---|
| `/` | `99` / `2183 ms` | `99` / `2183 ms` | `0.000` / `0 ms` | `100` / `506 ms` |
| `/removalists-adelaide/` | `99` / `2110 ms` | `91` / `2481 ms` (run 1: `99` / `2106 ms`, `278 KB`) | `0.000` / `271 ms` | `100` / `526 ms` |
| `/removalists-adelaide-prices/` | `99` / `2037 ms` | `99` / `2035 ms` | `0.000` / `0 ms` | `100` / `451 ms` |
| `/same-day-removalists-adelaide/` | `99` / `2109 ms` | `99` / `2118 ms` | `0.000` / `0 ms` | `100` / `523 ms` |
| `/office-removals-adelaide/` | `99` / `2034 ms` | `97` / `2131 ms` (run 3: `99` / `2030 ms`, `202 KB`) | `0.028` / `123 ms` | `100` / `431 ms` |
| `/house-removals-adelaide/` | `99` / `2108 ms` | `99` / `2109 ms` | `0.000` / `0 ms` | `100` / `471 ms` |
| `/removalists-adelaide-hills/` | `100` / `1666 ms` | `100` / `1657 ms` | `0.000` / `0 ms` | `100` / `466 ms` |
| `/contact-us/` | `100` / `1659 ms` | `100` / `1580 ms` | `0.009` / `0 ms` | `100` / `369 ms` |
| `/property-clearance-adelaide/` | `100` / `1590 ms` | `100` / `1581 ms` | `0.000` / `0 ms` | `100` / `372 ms` |
| `/house-clearance-prices-adelaide/` | `100` / `1583 ms` | `100` / `1580 ms` | `0.000` / `0 ms` | `100` / `368 ms` |

Result: Desktop scores **`100`** on all 10 routes (`LCP 368–526 ms`, `CLS 0.000`, `TBT 0–2 ms`). Page payloads match Phase 14 (`139–280 KB` mobile); `/contact-us/` mobile LCP improved (`1580 ms` vs `1659 ms`) while `/removalists-adelaide/` and `/office-removals-adelaide/` showed single-machine mobile CPU/TBT variance on individual samples (`278 KB` / `202 KB` unchanged).
