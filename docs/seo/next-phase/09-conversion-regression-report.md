# 09 — Conversion & Analytics Regression Report

- **Measurement implementation (`verified_v3`):** Completely untouched. Zero edits to GA4 (`G-887EXC1LVD`), GTM (`GTM-N5B9KRS4`), consent defaults, cache versioning (`PR #221`), CSP headers (`vercel.json`), or Google Ads (`684-819-0382`, kept paused).
- **Quote forms & lead routing:** Completely untouched. Public quote forms still submit directly to Web3Forms with native validation and verified `zq_quote_submitted` firing only after confirmed `success: true`.
- **Pricing consistency:** Preserved `site-src/data/business.mjs` single source of truth (`$65 ex / $71.50 inc`, `$75 ex / $82.50 inc`, `$89 ex / $97.90 inc` per 30 min; 3-hour min + 1-hour call-out fee). Verified by `tests/gst-pricing.test.mjs`.
- **Production enquiries submitted during testing:** **0** (no live form submissions performed).
- **Accessibility fix applied:** Corrected mismatched `aria-labelledby="office-inventory-heading"` → `aria-labelledby="office-asset-heading"` on `/office-removals-adelaide/`.
- **Browser tests (Playwright, Chromium viewports 320px–1920px):** Executed `tests/conversion-tracking.spec.ts`, `tests/phase3-measurement.spec.ts`, and `tests/mobile-seo-visual.spec.ts` — **414 passed, 0 failed, 58 skipped** (6.8m). Firefox/WebKit cross-browser runs were not executed in this turn.
