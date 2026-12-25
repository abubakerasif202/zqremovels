# Test results (WSL, Node 22.23.5)
- Build: passed (default and `--clearance-review`).
- `npm test`, `seo:validate`, `seo:schema`, `seo:links`, `npx tsc --noEmit`: passed.
- Default Playwright config, 3 shards: 982 passed, 66 skipped, 0 failed.
- Clearance config, `chromium-320`, `chromium-375`, `chromium-tablet`, `chromium-desktop`, `firefox-desktop`: 69 passed, 11 skipped.
- Premium UX config, Chromium: 30 passed.
- `cross-browser.spec.ts`, Chromium and Firefox at 320, 390, 768, 1366, 1920: 116 passed, 4 skipped.
- Readability audit: passed.
- NOT RUN: every WebKit project (`libwebpdemux.so.2` missing), mobile QA config, clearance `chromium-1280`/`chromium-1920`.
- Flaky, also on `main`: "the enquiry form is laid out before its script runs" (the page body shifts 16px; it fails when the shift registers twice).

After the full runs, three small edits (hero preload, image compression, replay button CSS) were checked with the targeted specs, unit tests and Lighthouse only.
