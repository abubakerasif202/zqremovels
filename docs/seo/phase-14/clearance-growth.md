# Phase 14E: clearance service growth

Date: 2026-12-19. Scope: the clearance cluster generated from `site-src/data/clearance-pages.mjs`. Evidence is from the local clearance preview build (`node scripts/build-site.mjs --clearance-review`, which reproduces the live clearance link numbers) and from generator-level tests. Live production was not changed.

## Architecture (10 indexable pages, 3 utility pages)

| Page | Purpose | Pathway |
|---|---|---|
| `/property-clearance-adelaide/` | Hub: full or partial house clearance, how a quote is scoped (the old `/house-clearance-adelaide/` 301s here, intentionally) | quote form, phone |
| `/house-clearance-prices-adelaide/` | Cost drivers and the one published figure, the $140 GST-inclusive disposal fee | quote form |
| `/deceased-estate-clearance-adelaide/` | Executors and families; keep, move, donate or dispose planning | quote form, partnerships |
| `/downsizing-services-adelaide/` | Keep-list and handover planning for a smaller home | quote form |
| `/furniture-disposal-adelaide/` | Single items or small groups | quote form |
| `/garage-clearance-adelaide/` | Garage and shed, hazards disclosed first | quote form |
| `/rental-property-clearance-adelaide/` | Handover with the authorised party | quote form |
| `/commercial-clearance-adelaide/` | Office clear-outs, dock and lift access | quote form |
| `/rubbish-removal-adelaide/` | Household rubbish and junk | quote form |
| `/pre-sale-property-clearance-adelaide/` | Clearance around photography and inspections | quote form |
| `/get-clearance-quote/`, `/clearance-restricted-items/`, `/clearance-partnerships/` | Utility, not for the sitemap | n/a |

Each indexable page keeps its own title, description and canonical; a test asserts uniqueness.

## What changed

1. **Business reference in the pricing guide schema.** The guide's `WebPage` node had no business reference, which was the only validator error found on the live site in 14B. It now carries `publisher` set to the site-wide MovingCompany `@id`. `Service` pages keep `provider`; both now come from one `businessReference()` helper. No nodes were added or removed: existing tests pin the node arrays (`Service|WebPage` plus `BreadcrumbList`).
2. **Contextual links between clearance pages.** Cross-links were added in the generator's `related` lists and in two body paragraphs:
   - estate to pre-sale (body paragraph, because an existing test pins the estate page's related cards)
   - downsizing to estate and pre-sale
   - furniture disposal, rubbish removal to commercial
   - pre-sale to estate
   - pricing guide to pre-sale, rental and commercial

| Page | Contextual referrers before | after |
|---|---|---|
| `/deceased-estate-clearance-adelaide/` | 4 | 6 |
| `/commercial-clearance-adelaide/` | 3 | 6 |
| `/pre-sale-property-clearance-adelaide/` | 3 | 6 |
| `/rental-property-clearance-adelaide/` | 5 | 6 |
| every other clearance page | unchanged | unchanged |

Source: `internal-link-graph-clearance-before.csv` and `internal-link-graph-clearance-after.csv`. No page lost links, and no page became an orphan.

## Reviewed and left unchanged

- **Pricing consistency.** The $140 fee appears once, on the pricing guide, as "$140 disposal (dump) fee, GST included". The new test fails if any other clearance page publishes a dollar amount, or if the guide's wording changes. No contradictory clearance price was found.
- **Quote form.** Fields: partner role, service, property size, suburb, preferred date, notes, name, phone, email, consent. There is no moving destination field, so clearance customers are not forced to enter one. The live shell posts to Web3Forms and never to `/api/quote`. The test reads the form source; no enquiry was submitted.
- **Breadcrumbs.** Sub-pages start at "House clearance", not Home. This matches the visible crumb and is pinned by `clearance-launch.test.mjs`. It is a validator enhancement, not an error, so it was left alone.
- **Hub `Service` name.** The hub's schema name is "House Clearance Adelaide", which is correct since that URL absorbed the redirected house page.

## Not done, and why

- **Homepage, main navigation, guides and suburb pages.** Linking to clearance from the moving pages edits indexed moving content and its sitemap production history. 14C decided not to touch healthy moving pages without owner approval. Recommended next step if approved: one contextual link each from `/removalists-adelaide/`, `/house-removals-adelaide/` and the office relocation guide.
- **Clearance analytics.** Blocked on owner evidence (`consentedAnalytics`). Turning it on, or adding tags to the clearance layout, would switch the live clearance pages off. Draft PR #165 prepares this; it is not merged.
- **Real job photos.** The gallery renders only owner-approved photo pairs; none exist. Competitors show 20 to 60 images. Needs owner-supplied material.
- **Photo-based quoting.** Not offered (capability gated). Nothing on the site claims it.
- **Live verification.** All 13 clearance routes (10 indexable, 3 utility) returned 200 on 2026-12-19. The new links and schema reach production only after deploy, so live numbers are not yet measured.

## Tests

`tests/phase14-clearance-growth.test.mjs` (8 tests, all passing): uniqueness, business reference on every indexable page, validator check on the guide, link floors, no links to the redirected URL, single $140 amount, enquiry pathway on every page with valid service presets, form has no destination field. On the previous generator 3 of the 8 fail (business reference, validator, link floors); on the new one all 8 pass.

Related suites run together: 131 tests, 129 passed, 2 skipped, 0 failed (clearance suites, link graph, structured data).
