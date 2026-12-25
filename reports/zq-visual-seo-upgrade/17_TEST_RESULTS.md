# Test results (WSL, Node 22.23.5)
- Build: passed (default and `--clearance-review`).
- `npm test`: passed.
- `seo:validate` (81 pages), `seo:schema`, `seo:links`: passed.
- Default Playwright config, 3 shards: 934 passed, 66 skipped.
- Clearance config: 88 passed, 15 failed (all webkit-mobile), 17 skipped.
- Premium UX config: 30 passed, 30 failed (all webkit).
- WebKit failures: browser cannot launch, `libwebpdemux.so.2` missing. Treat as NOT RUN.
- Lighthouse: see file 11.
- Not run: cross-browser config, mobile QA config, readability audit, TypeScript check.

Found and fixed during testing: the first sticky-bar change swallowed the tap on a button when leaving a text field (budget planner and area finder). Two existing test expectations were updated for the new behaviour, one for the new section order and header.
