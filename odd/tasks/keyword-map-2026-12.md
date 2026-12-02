Objective: apply the owner's Adelaide removalists keyword map to existing pages and run a deep on-page SEO pass, verified facts only.
Branch: seo/keyword-map-2026-12 (from origin/main 4cfa4b2). Delivery: single PR, ask-on-risk. Runner: node --test after npm run build.

## Specs

- S1. "perform deep seo on this site also apply these keywords" — apply the keyword map to the existing page that owns each intent (one primary keyword per page), at generator level.
- S2. No new pages for services, areas or reviews the site does not already verify (reviews, storage, NDIS, pool table, fridge/single item, spa, international, regional SA, western suburbs hub). These become owner questions.
- S3. Competitor brand terms, Reddit terms and negatives (asbestos, tree, jobs, free) are not targeted on the site; negatives are handed to Google Ads.
- S4. Pricing rules hold: assessed pages (piano, office, interstate, commercial) carry no package rate; any description with a rate states the call-out; titles stay within 60 characters, descriptions within 160.
- S5. The 32 measured suburb pages (re-measure due 2026-12-28) and the homepage title are not changed.
- S6. Every changed title, H1 and description is pinned by a regression test; all other built titles and descriptions are unchanged against the pre-change baseline.

## Tasks

- [x] T1 (S1, S6) assign primary keywords in scripts/keyword-audit.mjs and add tests/keyword-map-2026-12.test.mjs (RED first: 12 of 13 failed on the baseline build). Route: inline. Commit: feat(seo) keyword map commit.
- [x] T2 (S1, S4, S5) metadata, H1 and copy changes on owning pages: piano, Perth, Canberra, Adelaide Hills, office, cheap, northern and southern hubs, contact/quote, same-day, prices FAQ wording. Route: inline. Commit: same.
- [x] T3 (S6) build, focused tests, npm test (722 pass), seo:validate (80 pages), git diff --check, full title/description/H1 diff against baseline (only the 11 owning pages changed). Route: inline.
- [x] T4 (S2, S3) private keyword report and owner questions, outside the public repo. Route: inline. Review assess on 29d4afc: medium, review_due false (under_budget).

## Log

- L1 (2026-12-03) user request, verbatim apart from the redacted local path: perform deep seo on this site also apply these keywords "<Downloads>\Adelaide Removalists Keyword Map.xlsx"
- L2 (2026-12-03) evidence: the map has 180 keywords and an empty volume column, so its priorities are the author's estimates. Search Console (90 days, query x page) decides order. Suggested URLs in the map do not exist; each keyword was mapped to the live page that owns its intent. /small-removalists-adelaide/ and /removalists-north-adelaide/ are deliberate redirects and stay redirects. Interstate route profiles state pickup is from Adelaide, so reverse-direction wording is not added. Unmerged commits on seo/serp-ctr-titles use superseded prices and "call-out may apply" and are not carried over.
- L3 (2026-12-03) decisions and evidence: the piano title stays "Piano Movers Adelaide | Assessed Case by Case | ZQ" because tests/migration-recovery.test.mjs pins it as the 2026-11-30 owner decision; "piano removalists" goes in the description only. The prices page already had hourly-rate and cost FAQs, so only its H1 and the cost question wording changed (still one FAQPage). Existing pins in gsc-striking-distance, semrush-cannibalization-fixes and seo-phase2-quality were kept or updated deliberately. Sitemap lastmod recorded as 2026-12-02 (the update script rejects dates ahead of UTC) for the 11 changed pages. The homepage content hash was already stale on origin/main before this change, so its history entry was left as it was; it needs its own review.
