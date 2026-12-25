# Test results (WSL, Node 22.23.5)
- Build: passed (default and `--clearance-review`).
- `npm test`, `seo:validate`, `seo:schema`, `seo:links`, `npx tsc --noEmit`: passed.
- Default Playwright config, 3 shards: 958 passed, 66 skipped, 0 failed.
- Clearance config, Chromium and Firefox projects: 42 passed, 6 skipped.
- Premium UX config, Chromium: 30 passed.
- `cross-browser.spec.ts`, Chromium and Firefox at 320, 390, 768, 1366, 1920: 116 passed, 4 skipped.
- Readability audit: one finding, also present on the live site (file 12).
- NOT RUN: every WebKit project (`libwebpdemux.so.2` missing), mobile QA config.

The last small change after the full shard run was to the journey's reduced-motion CSS; unit tests, the sticky/mobile visual specs and cross-browser ran after it.
