# Performance (lab only)
`npm run lhci`, mobile, local default build, Playwright Chromium in WSL, one run per route.

| Route | Performance before | after | Accessibility | SEO |
| --- | --- | --- | --- | --- |
| / | 97 | 97 | 100 | 100 |
| /contact-us/ | 99 | 99 | 100 | 100 |
| /removalists-adelaide/ | 96 | 97 | 100 | 100 |

The one-point difference is run-to-run noise. The production (clearance-enabled) render, desktop scores, field INP and best-practices were not measured.
