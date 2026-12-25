# Performance (lab only)
Mobile Lighthouse, Playwright Chromium in WSL.

Clearance-enabled homepage (what production serves), against an untouched copy of `main`:

| | main | this branch |
| --- | --- | --- |
| Performance | 0.98 | 0.97-0.98 (3 runs) |
| LCP | 2409ms | 2329-2405ms (3 runs) |

An earlier state of this branch measured 2632ms: the phone downloaded both hero sizes. One responsive preload and recompressed artwork fixed it. CLS 0. SEO reads 0.69 on this build only because the local preview is `noindex`.

Default build (`npm run lhci`), measured before the last homepage changes: `/` 97, `/contact-us/` 99, `/removalists-adelaide/` 96; accessibility and SEO 100.

Not measured: desktop, field INP, best-practices.
