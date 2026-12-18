# Phase 14H: mobile UX and conversion testing

Date: 2026-12-19. Run: `npm run test:mobile-qa` (config `playwright.phase14.config.ts`, spec `tests/phase14-mobile-qa.spec.ts`) against the local production build served by the isolated test server. Chromium only. All external requests, including Web3Forms and `/api/quote`, are aborted, and a test asserts none was attempted. **No customer enquiry was submitted.**

Viewports: 320, 360, 390, 412, 768, 1024, 1440, 1920 px. Pages: home, `/removalists-adelaide-prices/`, `/same-day-removalists-adelaide/`, `/office-removals-adelaide/`, `/contact-us/`.

## Results: 6 of 6 passed

| Check | Scope | Result |
|---|---|---|
| No horizontal overflow | 5 pages x 8 viewports | Pass |
| Phone links are `tel:+61433819989`, at least one visible, no target smaller than 24 px in both dimensions | home x 8 viewports | Pass |
| Empty quote submit blocked by native validation; no network request to Web3Forms or `/api/quote` | contact page x 8 viewports | Pass |
| Every visible form field has a label or ARIA name; the phone field shows a focus outline or shadow | contact page at 320, 390, 1440 | Pass |
| Mobile menu opens (`aria-expanded` true), exposes its links, closes with Escape | home at 320, 390, 412 | Pass |
| Reduced motion leaves no infinitely repeating animation | home at 390 | Pass |

Screenshots of the home and contact pages at all 8 widths are in `artifacts/phase-14-mobile-qa/` (16 files, not committed). I did not visually review them; the checks above are programmatic.

## Not covered by this run (stated, not assumed)

- **Calculator and minimum-booking maths.** Covered by unit tests (`moving-minimum-charge.test.mjs`, `gst-pricing.test.mjs`: 28 passed), not by driving the calculator UI at each width.
- **Successful and failed submission paths.** Covered by the existing mocked Web3Forms suite (`tests/conversion-tracking.spec.ts`, 56 passed at 360 and 1440 px earlier in Phase 14), not repeated at all 8 widths.
- **Sticky call-to-action** overlap with the privacy button is covered by an existing spec in `mobile-seo-visual.spec.ts`; the sticky bar itself was not separately measured per width here.
- **Touch targets** were checked only for phone links, against the WCAG 2.2 AA minimum of 24 px (not the stricter 44 px guideline).
- **Colour contrast, full keyboard order, Safari and Firefox**: not run in this pass. `npm run test:readability` and `npm run test:cross-browser` exist for these and are scheduled in 14J.
- Real devices were not used.

## Defects found

None. No site changes were made for 14H, so no regression fix was needed; the new spec is the regression guard.
