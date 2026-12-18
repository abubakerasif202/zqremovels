# Phase 16G: Advanced Conversion Optimisation

Date: 2026-12-19. Scope: Moving quote flow (`/`, `/contact-us/#quote-form`, `premium-site.css`) and clearance assessment flow (`/get-clearance-quote/`, `site-src/content/clearance/quote.html`, `clearance-quote.mjs`).

## 1. End-to-End Customer Journey Audit

| Area | Finding | Action |
|---|---|---|
| Homepage conversion pathways (`site-src/content/index/index.html`, `site.js`) | Dual hero calculator, truck selection, crew selection, scope radios (`local`/`interstate`/`office`), pickup/dropoff transfer via `move-draft.mjs` -> `/contact-us/#quote-form` all functional and covered by Playwright specs | Preserved unchanged |
| Mobile telephone visibility | `tel:+61433819989` visible in header/hero/sticky bar across all 8 viewports (`>= 24px` target minimum verified) | Preserved unchanged |
| `/contact-us/#quote-form` at `320px` (visual inspection of `artifacts/phase-16-before/contact-320.png`) | **Defect found:** Inside `.quote-package-option:has(.quote-package-rate)` (`grid-template-columns: auto minmax(0, 1fr) auto`), left-column `.quote-package-identity` text (`Crew confirmed with your quote` / `2 movers`) collided visually with right-column `.quote-package-rate` (`Minimum $572 inc GST` / `Minimum $660 inc GST`) at 320px width | **Fixed in `premium-site.css`:** Added `min-width: 0` to `.quote-package-identity` and stacked `.quote-package-rate` onto row 2 col 2 (`text-align: start`) under `@media (max-width: 374px)`. Preserves 375px–1920px layout unchanged |
| Public moving quote submission contract | Web3Forms direct JSON submission, native browser validation, zero `/api/quote` interception, zero rate-limit/lockout, thank-you redirect only after confirmed `success: true` | Preserved unchanged |
| Clearance assessment form (`/get-clearance-quote/`) | Had no moving destination field (good), but lacked structured optional `propertyType`, `access`, and `retain` ("Items that must remain") fields, lacked `inputmode="tel"` on phone, had no `min` date guard on `requiredDate`, did not state explicitly that photos are not uploaded on the initial form, and did not link to `/property-clearance-adelaide/#clearance-planner` | **Fixed in `site-src/content/clearance/quote.html` and `clearance-quote.mjs`** (all new personal/property fields keep `disabled data-clearance-private` in preview builds and enable in live builds via `renderClearanceShell`) |

## 2. Verification

- `node --test tests/phase16-conversion-optimisation.test.mjs tests/clearance-quote-layout.test.mjs tests/phase14-clearance-growth.test.mjs tests/clearance-launch.test.mjs`: **23 passed, 0 failed**.
- Visual & Playwright browser validation at 320px–1920px recorded in `docs/seo/phase-16/browser-validation.md`.
- All submission tests use mocked provider endpoints; zero real customer enquiries were submitted.
