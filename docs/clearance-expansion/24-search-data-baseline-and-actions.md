# 24 — Search data baseline, actions and weekly measurement

Applies to the whole site. Builds on [23 — organic growth](23-organic-growth-90-days.md). Raw exports stay outside the repository.

## Dataset

`sc-domain:zqremovalsadelaide.com.au`, web search, final data, exported 1 December 2026. Requested 1 June to 30 November; data exists for 30 August to 29 November (92 days). No failed windows, errors or daily row caps. Position is weighted by impressions; CTR is total clicks ÷ total impressions.

| Property total | Clicks | Impressions | CTR | Position |
|---|---|---|---|---|
| 92 days | 96 | 17,303 | 0.55% | 32.00 |
| 30–31 August | 6 | 93 | 6.45% | 60.23 |
| September | 16 | 3,260 | 0.49% | 41.05 |
| October | 31 | 6,970 | 0.44% | 31.48 |
| 1–29 November | 43 | 6,980 | 0.62% | 27.91 |
| **Pre-change window, 2–29 November** | **39** | **6,628** | **0.59%** | **27.96** |
| Mobile, 92 days | 60 | 6,165 | 0.97% | 24.64 |
| Desktop, 92 days | 34 | 10,943 | 0.31% | 36.01 |
| Tablet, 92 days | 2 | 195 | 1.03% | 39.32 |

Australia: 92 clicks, 16,784 impressions. 798 visible queries, 76 page URLs.

**Do not mix report grains.** Visible queries cover only 44 clicks and 14,319 impressions. The page report counts each URL separately and totals 18,985 impressions.

### Read these before acting

1. **Much suburb demand may be automated (inference).** For one device on one day, several phrasings of a suburb often have counts within one of each other, with no clicks. In 2–29 November this covered about 37–47% of impressions per suburb cluster (Hyde Park 69 of 170, Unley Park 63 of 172, Malvern 154 of 325, Medindie 48 of 111, Toorak Gardens 39 of 89). Desktop showed it most persistently. Small counts can match by chance, so this does not prove any impression is automated. A rank tracker run by ZQ or an agency would explain it; the owner should confirm.
2. **Many zero-click terms rank around positions 10–17,** where few clicks are expected, whatever the snippet says.
3. **The office head term is 98% desktop** (position 6.4 in September, 3.9 in November, no clicks). Check the real results page before rewriting its snippet. The homepage also appears near position 1 on some desktop office searches, which may be the Business Profile link; unverified.
4. **"removalists adelaide" shows no reliable decline.** It has about 23 impressions a month. November's weaker average includes days at positions 21–41 on both desktop and mobile; many mobile days stayed at 1–2. The sample is too small to act on.
5. **Several priority pages changed between 25 and 30 November** (titles, prices and suburb copy). This export barely measures the current pages.

## Query to page

| Query or cluster | Intended owner | 2–29 November | Observed | Decision |
|---|---|---|---|---|
| removalists adelaide | `/` | 1/23, 12.1 | Almost all on `/` | Hold; no homepage change |
| office removalists adelaide | `/office-removals-adelaide/` | 0/83, 3.9 | Desktop | Check results page first |
| office movers / relocation / business removals adelaide | same | 0/112 | 3.4 to 12.3 | Same |
| removalists adelaide prices | `/removalists-adelaide-prices/` | 0/85, 13.6 | Guide also appears; its share fell in November | Keep both; already cross-linked |
| what changes removalist costs | `/adelaide-moving-guides/removalists-cost-adelaide/` | — | Title already educational | No change |
| same day removalists | `/same-day-removalists-adelaide/` | 0/131, 16.8 | Page states availability is not guaranteed in advance | No change |
| Hyde Park, Medindie, Unley Park | their suburb pages | 0 clicks, 10.6–12.1 | See automation note; Unley page also appears for some Unley Park searches | Already cross-linked; no new copy |
| Malvern | `/removalists-malvern/` | 0/325, 30.1 | Highest flagged count | Monitor |
| Toorak Gardens | `/removalists-toorak-gardens/` | 0/89, 10.8 | Kensington Gardens page took much of this in October, little in November | Already links with the right anchor; monitor |
| piano movers | `/services/piano-movers-adelaide/` | page 0/589, 57.3 | Weak rankings | Deprioritised; no claim changes |
| clearance terms | ten clearance pages | no data (launched 1 December) | | Content strengthened below |

Page totals for 92 days: `/` 68/2,100; piano 1/2,138; office 1/2,097; prices 7/1,560; Malvern 0/1,191; Hyde Park 0/923; Unley Park 0/663; same day 4/623.

## Priorities

1. Find out whether a rank tracker is querying these terms. It changes how every zero-click figure is read.
2. Record Australian results for the office, prices and same-day queries, then decide on office and prices snippets.
3. Strengthen clearance content (done below) and get the pages indexed.
4. Wait 28 days after the latest changes before judging moving pages.
5. Piano last.

## Changes in this release

| Page | Change | Words | Body links |
|---|---|---|---|
| `/house-clearance-adelaide/` | "Full house clearance or partial?" with garage scope; link to garage page | 302 → 363 | 7 → 8 |
| `/deceased-estate-clearance-adelaide/` | "Deceased estate furniture removal": four lists, approvals, no valuation or resale promise; link to furniture disposal | 328 → 416 | 7 → 8 |
| `/garage-clearance-adelaide/` | "Planning a garage clearance in Adelaide"; link to house clearance | 258 → 337 | 5 → 6 |
| `/clearance-restricted-items/` | Exclusions, disclosure list, unsafe finds, kept belongings, links and assessment button | 70 → 209 | 0 → 3 |

**Before and after metadata:** compared all 132 pages of a live-mode build. Only these four pages' main content changed. Title, description, canonical, robots, H1, structured data, forms, prices and sitemap URLs are identical on every page.

**Owner approval needed before deployment** for the restricted-items wording, which adapts the [operating checklist](13-operational-checklist.md) draft. It states that nothing marked to keep is removed without written agreement, lists excluded items, and refers suspected asbestos to a licensed specialist.

**Deliberately unchanged:** homepage, prices and guide (already cross-linked), suburb pages (already cross-linked), same-day, piano, rates, routes, booking, enquiry system and tracking.

## Office page

It already covers planning, inventory, downtime, IT equipment, files, building access, a quote checklist, staged moves and cost. No content was added. Before using any of these in a new snippet, confirm they are true: after-hours or weekend moves (already mentioned on the page), IT disconnection and reconnection, insurance cover for commercial moves (already mentioned), staged moves. "Commercial removals Adelaide" had no visible impressions.

## Mobile audit

Live pages at 360 px with writes and third parties blocked: `/`, contact, office, prices, same day, Hyde Park, clearance enquiry.

- No sideways scrolling, layout shift or script errors seen.
- On first load the consent banner fills much of the screen and no phone link was visible on the six moving pages. After scrolling, the sampled homepage, prices and same-day pages showed a 46 px call button at the bottom. Changing the banner affects privacy and ad consent: a separate decision.
- The office "Request office quote" text link is 23 px high in a spaced link group; WCAG 2.2 allows spaced targets under 24 px. Not changed (shared styling).
- Two homepage fields use text under 16 px, which can make iPhones zoom on focus. Candidate for a separate, tested homepage change.
- Moving quote forms were tested with delivery mocked earlier on 1 December: success redirected, failure stayed resendable.

## Conversion measurement

Moving quotes already send `zq_quote_submitted` after provider acceptance and consent. Clearance analytics stay off: switching them on needs an approved consent-gated destination, a payload with no personal data (never the reference), a security-policy review and its own approval. Until then, use the [private enquiry-to-profit log](23-organic-growth-90-days.md#enquiry-to-profit-log).

## Weekly report

1. Export with the owner's exporter: `python gsc_export.py --types web --property sc-domain:zqremovalsadelaide.com.au --start YYYY-MM-DD --end YYYY-MM-DD --client <client file>`. Final data lags a few days.
2. `node scripts/gsc-weekly-report.mjs "<export>/<property folder>/web" <from> <to>`
3. Add enquiry, quote, accepted, completed, revenue and gross profit counts from the private log.

Compare equal 28-day windows that contain only days after a change, with the 2–29 November window as the pre-change reference. Note school holidays, public holidays and the December to January season; with one quarter of data there is no year-on-year comparison. Report observed figures; label any target as a target.

| Change date | Change |
|---|---|
| 25–30 November 2026 | Homepage title, pricing disclosure, schema and suburb copy (the export holds little or no data after these) |
| 1 December 2026 | Clearance launch with ten indexed pages; clearance menu on moving pages |
| Deployment date of this release | Four clearance pages strengthened |

The first clean 28-day window for these four pages starts the day after deployment.

## December targets (planning targets, not forecasts)

Index the ten clearance pages (check about 4 and 15 December); first organic clearance enquiries in the private log; explain the suburb and desktop patterns; a recorded office results-page review; a working weekly report. No numeric click or ranking target is set while automated traffic is unexplained.

## Business Profile and reviews

Use the service descriptions and posts in [23](23-organic-growth-90-days.md#google-business-profile), photo rules in [22](22-post-launch-operations.md#project-photography) and the uniform, unincentivised review request in the [Business Profile plan](10-google-business-profile.md) after each completed job. Nothing is published without approval.

## Australian results review (to run)

For `office removalists adelaide`, `office movers adelaide`, `office relocation adelaide`, `removalists adelaide prices` and `same day removalists`, on mobile and desktop, from an Adelaide location: ads shown; map pack and whether ZQ is in it; ZQ organic position seen, displayed title and snippet; top three competitor titles and offers; other result features. One search is a snapshot, not a rank.
