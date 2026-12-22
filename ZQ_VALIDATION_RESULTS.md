# ZQ Removals Adelaide — Validation Results

Last updated: 2026-12-23
Branch: `feat/zq-organic-seo-clearance-expansion`

| Check | Mode / Scope | Status | Result / Notes |
| --- | --- | --- | --- |
| Baseline `npm ci` | Worktree setup | Passed | 430 packages installed cleanly |
| Baseline `npm run build` | Default (81 non-clearance pages) | Passed | Exit 0 |
| Baseline `npm test` | Full Node test suite | Passed | Exit 0 (all tests green) |
| Baseline live build | `VERCEL=1 VERCEL_ENV=production` + clearance flags (91 pages) | Passed | `Production sitemap verified: 91 required paths present in 91 unique URLs` |
| Post-change default build + tests | Default mode | Pending | — |
| Post-change local clearance preview | `--clearance-review` | Pending | — |
| Post-change live clearance build | Production mode (106 indexable + 3 utility) | Pending | — |
| `seo:validate` / `seo:schema` / `seo:links` | 106 indexable pages | Pending | — |
| `test:readability` | Readability audit | Pending | — |
| Playwright 11-viewport QA + axe-core | 320–1920px, key routes | Pending | — |
| Playwright cross-browser & conversion mock | Chromium/Firefox/WebKit | Pending | — |
| Lighthouse lab audit | Representative routes (lab, not field) | Pending | — |
| `git diff --check` | Clean whitespace/conflicts | Pending | — |
| Vercel preview deployment | Draft PR preview | Pending | — |
