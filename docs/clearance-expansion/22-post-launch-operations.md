# 22 — Post-launch operations and Adelaide growth

ZQ Property Clearance went live on 1 December 2026. This page covers what changed at launch. It builds on the [keyword map](06-keyword-research.md), [local SEO strategy](08-local-seo-strategy.md), [Business Profile plan](10-google-business-profile.md), [Ads plan](11-google-ads-strategy.md), [lead management](12-lead-management.md) and [90-day plan](16-90-day-growth-plan.md). Where those say pages are review-only or the quote page is noindex, this page supersedes them: all ten published routes are indexed.

## Public clearance form delivery

The Web3Forms cutover uses a dedicated clearance form key and labels new submissions **Clearance assessment request - ZQ Removals**. Web3Forms acceptance triggers the on-page receipt. Check the inbox for new requests and contact customers from there. The Redis and Resend workflow below applies to legacy references and outstanding jobs. Leave the worker active while these jobs are being handled. New Web3Forms submissions do not create a Redis lead, enqueue retries, or send a Resend acknowledgement. A timeout can occur after the provider accepted the request; a manual retry can therefore deliver a duplicate. Provider acceptance does not prove inbox arrival. Verify the access key's destination in Web3Forms or with an authorised inbox test before declaring delivery verified.

## Operator enquiry access

Operators: Qasim Ali (primary) and Abubakar Asif (backup). Each has a personal token. Redis and mail credentials stay on the server. A token reads one enquiry at a time by its exact reference; it cannot list, search, change or send.

### Set up (owner, once)

1. For each operator, run `node scripts/create-clearance-operator.mjs qasim-ali <private folder>` and again for `abubakar-asif`. The folder must be outside the repository. The terminal shows only a hash entry.
2. Set the Production variable `ZQ_CLEARANCE_OPERATORS` to the two entries separated by a comma, then redeploy. Without it, every lookup is refused.
3. Give each operator `scripts/zq-clearance-lookup.ps1`, `scripts/zq-clearance-lookup.cmd` and only their own token file, using a private channel. Delete the token files after hand-over.

### Operator use (Windows)

1. Put both script files in one folder. Once, run `.\zq-clearance-lookup.cmd -SetToken` and paste your token. It is stored encrypted for your Windows account. Then delete the token file.
2. For each staff email, run `.\zq-clearance-lookup.cmd <reference>`. To run it as `zq-clearance-lookup`, add the folder to your user PATH.
3. Keep results private. Do not paste them into chat, shared documents or marketing tools. Call or email the customer; the form does not ask which they prefer.

**Status:** `pending` not sent yet · `sent` accepted by the email provider · `retrying` delivery failing · `review` automatic delivery stopped, contact the customer directly.

**Verify:** each operator looks up an approved synthetic reference. The function log then shows `"clearanceLookup":"found"` with that operator's name. Logs hold the operator, outcome and a reference hash, never enquiry data.

**Revoke or replace:** remove or replace the person's entry in `ZQ_CLEARANCE_OPERATORS` and redeploy. If a computer or token may be exposed, revoke first, then check the function log for lookups under that name.

Records expire after 30 days. Copy what the job needs into the approved job record before then.

## Daily operating check

- Staff inbox, every day including weekends: automatic retries stop 23 hours after an enquiry arrives.
- Healthchecks.io check is up. The worker log shows `"heartbeat":"ok"` once the release containing this page is deployed.
- Resend dashboard: bounces, complaints and quota. Upstash console: monthly commands. The scheduler alone uses about 357,000 commands in a 31-day month.

## Search Console

Property: `sc-domain:zqremovalsadelaide.com.au`. The connected tool is read-only, and Google's URL Inspection API cannot request indexing, so the owner does both steps in Search Console. Do not use the Indexing API: Google supports it only for job posting and livestream pages.

1. **Sitemaps:** resubmit `https://zqremovalsadelaide.com.au/sitemap.xml`.
2. **URL inspection → Request indexing**, in this order (Search Console limits daily requests):
   1. `/property-clearance-adelaide/`
   2. `/house-clearance-adelaide/`
   3. `/deceased-estate-clearance-adelaide/`
   4. `/house-clearance-prices-adelaide/`
   5. `/furniture-disposal-adelaide/`
   6. `/downsizing-services-adelaide/`
   7. `/garage-clearance-adelaide/`
   8. `/get-clearance-quote/`
   9. `/clearance-partnerships/`
   10. `/clearance-restricted-items/`

**Baseline, 1 December 2026:** all ten were "URL is unknown to Google". The sitemap was last downloaded on 30 November, before launch. Re-inspect after 3 and 14 days and record indexed state, Google-selected canonical and last crawl. Only report a page as indexed when Search Console says so.

**Live checks, 1 December 2026:** each route returned 200 to a Googlebot user agent (not Google's own crawl), had no `X-Robots-Tag`, was `index,follow` with a self canonical, appeared in the sitemap, and had parseable JSON-LD on the apex host. One H1 and no horizontal overflow at 320 and 375 px. 68 internal links checked from the home and clearance pages all returned 200. Google retired the Mobile Usability report, so use these checks and Lighthouse.

The 90-day campaign, baseline, Business Profile copy, partner templates and enquiry log are in [23 — organic growth](23-organic-growth-90-days.md).

## Query to page

| Priority query | Page | First improvement once data exists |
|---|---|---|
| property clearance Adelaide | `/property-clearance-adelaide/` | Real scope examples |
| house clearance Adelaide | `/house-clearance-adelaide/` | Consented before and after project |
| deceased estate clearance Adelaide | `/deceased-estate-clearance-adelaide/` | Executor handover checklist |
| house clearance prices Adelaide | `/house-clearance-prices-adelaide/` | More detail on cost drivers; no tariffs |
| furniture disposal Adelaide | `/furniture-disposal-adelaide/` | Accepted item examples confirmed by operations |
| senior downsizing Adelaide | `/downsizing-services-adelaide/` | Family planning guide |
| garage clearance Adelaide | `/garage-clearance-adelaide/` | Restricted item examples |

Review matched 28-day Search Console windows at 30, 60 and 90 days. Add no new or suburb pages without the evidence the keyword map requires.

## Google Business Profile

Add the clearance services to the **existing** ZQ Removals Adelaide profile. Do not create a second listing. Use the descriptions in the [Business Profile plan](10-google-business-profile.md); the six launch services are approved. Keep the business name and primary category. Link to `/property-clearance-adelaide/` with the plan's UTM pattern. Do not claim free assessments, response times, recycling rates or insurance terms that have not been separately approved for publication.

## Referral partnerships

First 30 days, in order: estate and probate solicitors, real estate agents and property managers, retirement villages, then professional organisers and auction houses. Send each to `/clearance-partnerships/` and use the templates in [lead management](12-lead-management.md). Record who may be contacted and the source of that permission, follow Australian spam rules, offer no paid referrals without written approval, and name no partner publicly without consent.

## Project photography

Needed per project: one matched before and after pair from the same position, landscape, exported as 960 × 720 WebP. Required: written permission to publish; no people, faces, documents, screens, medication, valuables, family photos, house numbers, street signs or number plates; location metadata removed; factual alt text; no suburb if it could identify the household; real ZQ jobs only, never stock, staged or generated images. Keep consent records private. Register approved pairs in `projectPhotos` in `site-src/data/clearance-pages.mjs`.

## Advertising

Nothing is active and no spend is approved. Use the [Ads plan](11-google-ads-strategy.md): start with House and Estate in a separate clearance campaign. Before asking for budget approval: confirmed conversion measurement for clearance enquiries (clearance analytics is currently off), approved suburbs, private cost-per-job thresholds, and someone to answer enquiries during ad hours.

## Pricing

Every job gets an assessed, written fixed price before work starts. Never use removalist hourly rates. The cost matrix and margins stay private and out of this repository, ads and profiles.
