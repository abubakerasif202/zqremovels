# Performance (lab only)
`npm run lhci`, mobile, local default build, Playwright Chromium in WSL, one run per route.

| Route | Performance before | after | Accessibility | SEO |
| --- | --- | --- | --- | --- |
| / | 97 | 97 | 100 | 100 |
| /contact-us/ | 99 | 99 | 100 | 100 |
| /removalists-adelaide/ | 96 | 96 | 100 | 100 |

Differences of one point between runs are noise. The production (clearance-enabled) render, desktop scores, field INP and best-practices were not measured.
