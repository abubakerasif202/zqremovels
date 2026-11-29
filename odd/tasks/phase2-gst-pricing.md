# Phase 2 A: GST-correct pricing, $65 placements, piano assessment
Branch `seo/phase2-gst-pricing` from `origin/main` 186fc65 (verified as the production deployment). Delivery: one pull request, merge when checks pass, verify production. Runner: Node 22.23.1, `npm test` (after `npm run build`), `npm run seo:validate`, `npx tsc --noEmit`, Playwright one project at a time.

## Specs
S1. Advertised package rates exclude GST. Owner-confirmed 2026-11-30:

| Package | 30 min ex GST | Hourly ex GST | Hourly inc GST | 30 min inc GST (derived) |
|---|---|---|---|---|
| Small truck (crew confirmed when the quote is prepared) | $65 | $130 | $143 | $71.50 |
| Large truck + 2 movers | $75 | $150 | $165 | $82.50 |
| Large truck + 3 movers | $89 | $178 | $195.80 | $97.90 |

A one-hour call-out/travel charge applies where applicable (one hour of the selected rate).
S2. Wherever a visitor sees an ex-GST amount, the GST-inclusive amount is shown at least as prominently, and ex-GST amounts are labelled "ex GST". Titles and meta descriptions quote the GST-inclusive figure. Basis (guidance, not legal advice): NSW Fair Trading "Pricing standards" and Consumer Affairs Victoria "Pricing" say the single price including GST must be at least as prominent as the most prominent component; neither addresses hourly pricing.
S3. `site-src/data/business.mjs` is the only source. Amounts are held as whole ex-GST cents; GST and totals are derived; GST is never applied twice. Every surface follows it: pages, calculator, truck selector, quote forms and submitted values, chat widget, AI chat prompt, metadata, structured data, FAQs, `pricing.md`, `llms.txt`, `llms-full.txt`.
S4. Homepage calculator: show ex-GST subtotal, GST and total including GST, computed in cents. No claim that GST is already included in a rate. Replace "Blankets, straps & GST" with the existing published inclusion (blankets and straps). Do not add fees, minimums or discounts. The packing amounts in code are not owner-confirmed: do not add them to a total; say packing is quoted separately. Do not expand unverified vehicle names or hour floors.
S5. The $65 ex GST ($71.50 inc GST) small-truck starting rate may appear on all relevant pages (supersedes the 2026-11-21 placement limit), clearly labelled small truck. It must not be presented as applying to interstate, piano, large commercial or other individually assessed work. Use it naturally.
S6. Piano moves are assessed case by case. No claim that every piano can be moved; no grand-piano, lifting-equipment or fixed-price promise. Quotes depend on piano type, dimensions and approximate weight, pickup and delivery access, stairs, doorway clearances, lifts, equipment, handling complexity and availability of suitable movers. Ask for photos and details. Applies to the piano page, FAQs, structured data, quote forms and chat answers where piano is mentioned.
S7. Keep every "Illustration" label and the footer disclosure.
S8. Regression tests cover GST arithmetic, rounding and cross-surface consistency. Changed assertions are listed with reasons; safeguards for interstate, piano and commercial pages stay.

## Tasks
- T1 S1-S4, S8 pricing source, GST, calculator. Delegated writer (reason: long-session context backstop); writer hit a usage limit and the parent finished inline. Implemented; checks in L3. Commit: the `fix(pricing)` commit adding this line.
- T2 S5, S6, S7 placements and piano wording. Same writer, finished inline. Implemented; checks in L3. Same commit.
- T3 Verification, release and production check. Parent plus independent verifier (risk items 3 and 6). Pending.

## Log
- L1 (2026-11-30, summary; the owner's full brief is not published because this repository is public): the owner confirmed GST treatment, wider $65 placement, case-by-case piano assessment and continued use of labelled illustrations, and asked for release after verification. Later phases (Search Console, keywords, suburb pages, local authority, tracking, performance) are tracked separately.
- L2 (2026-11-30, summary): the owner asked to resume the interrupted release, release pricing in its own pull request first, then tracking, then organic growth, and to verify price-display rules against official government sources.
- L3 (2026-11-30): checks on the final tree, Node 22.23.1: build pass; 75 test files, 614 pass, 0 fail; `npm test`, `npx tsc --noEmit`, `git diff --check` pass; SEO validation 80 pages, 79 sitemap URLs, 0 bad. Playwright Desktop 1440 and Mobile 360: 42 passed, 21 skipped by viewport rules in each. Firefox and WebKit (temporary config; stitch, contact and conversion specs): the same specs on base 186fc65 already fail Firefox `conversion-tracking:130` and WebKit `conversion-tracking:130`, `:258`, `:282`. One extra Firefox failure (truck packages 1920px, stale mocked payload) did not reproduce in 8 repeats on this branch or 8 on base: treated as flaky. Added after review of the diff: packing selection no longer expected to change the calculator total; home form note no longer says office rates next to the small truck; crew dropdown label shortened so "inc GST" is not cut off at 320px. Pre-existing, not changed: low-contrast text in the home crew dropdown; calculator vehicle names, capacities and hour floors remain unverified.
- L4 (2026-11-30): price-display basis also checked against ACCC component-pricing guidance (via search summary; accc.gov.au refuses automated fetches), WA Consumer Protection and Queensland Fair Trading: a single total including GST and other charges forming part of the amount payable, at least as prominent as any component. ACL section wording was not retrieved. Open owner question: does the call-out/travel charge apply to every local job? It is disclosed as "where applicable" and is not added to calculator totals.
- Engram mirror: pending (server unavailable this session).
