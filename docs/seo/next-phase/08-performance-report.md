# 08 — Performance & Core Web Vitals Report

- **GSC field data (CrUX):** Insufficient real-user field data reported in GSC (must not be treated as a passing field score).
- **Live & local static architecture preserved:**
  - Pre-built static HTML via Astro `7.4.13`, Tailwind v4, LightningCSS, esbuild transpilation.
  - Homepage hero uses responsive `480w`/`860w` WebP with `fetchpriority="high"` and `loading="eager"` (verified by `tests/seo-v4-domination.test.mjs`).
  - SHA-256 cache-versioned assets and measurement scripts (`PR #221`) preserved untouched.
  - Zero new client-side JavaScript or third-party scripts introduced by this phase.
- **CSS & bundle outputs (`npm run build`):**
  - `premium-home.min.css`: 182,222 bytes
  - `premium-contact.min.css`: 155,566 bytes
  - `premium-site.min.css`: 201,031 bytes
  - `premium-adelaide-hub.min.css`: 166,227 bytes
- **Lighthouse lab audit:** Not re-run in this branch because no CSS, JS, image, or font loading code was modified. Run `npm run lhci` on the preview deployment after merge approval if desired.
