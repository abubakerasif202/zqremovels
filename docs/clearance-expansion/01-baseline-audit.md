# 01 — Baseline audit

Baseline: cached `origin/main` at `8fb9268` on 30 November 2026, in a new sibling Git worktree. The original checkout (`4f5a09e`) had unrelated dirty files and was 90 behind / 3 ahead of the cached main reference. It was not switched, copied or cleaned. This is a local reference, not live deployment proof.

| Area | Observed source and implications |
|---|---|
| Runtime/build | `package.json` requires Node 22; `scripts/build-site.mjs` invokes Astro and post-processes output into `site-dist`. Lockfile: Astro 7.3.5, Tailwind 4.3.0, TypeScript 6.0.3 and Playwright 1.60.0. |
| Routes/assets | `site-src/pages.json`, generated page profiles and `src/pages/[...slug].astro` are active. The Astro header/footer own active link and CTA markup. Tailwind v4 is CSS-first; `tailwind.config.mjs` is compatibility config. |
| SEO | The generator owns canonical, sitemap, robots, JSON-LD, rewrites and post-processing. Apex canonical is `https://zqremovalsadelaide.com.au/`. The build produced 122 Astro pages, not all indexable. |
| Removals | `site-src/data/business.mjs` and `pricing-math.mjs` own existing rates. Booking uses the separately supplied scheduling configuration. The public moving quote goes directly to Web3Forms; provider acceptance, consent and moving analytics remain unchanged. |
| Lead API | `api/ai-lead.js` is a server integration, not a browser form. No approved durable private intake, photo store or customer-acknowledgement integration for clearances was found in the inspected sources. |
| Analytics | `src/layouts/Layout.astro`, `consent-manager.mjs`, `analytics.mjs` and `site.js` own consent and moving conversion routing. A clearance form must not trigger moving conversions or send entered data to analytics. |
| Config/privacy | `vercel.json` owns headers/CSP, redirects and rewrites. Inspected environment names in source only; no secret values or production settings read. |
| Tests | Node test runner and quote smoke tests; existing Playwright config enumerates Chromium viewports. Browser engine coverage beyond Chromium requires dedicated projects. |

## Baseline checks

- `npm ci` passed on Node 22.23.1. npm reported two moderate and one high dependency advisory and a blocked esbuild postinstall warning; the actual build used the installed binary successfully. No dependency upgrades are part of this feature.
- `npm run build` passed. `node_modules/.bin/tsc --noEmit --pretty false` passed.
- No standalone lint script is declared in the base package. See the testing report for suite, browser and SEO outcomes.

## Release risks

Cross-division attribution, accidentally indexing unconfirmed service pages, unapproved tariff exposure, and receiving personal information without a verified private workflow are separate release blockers. The default production build must not advertise or accept this new division until owner sign-off.
