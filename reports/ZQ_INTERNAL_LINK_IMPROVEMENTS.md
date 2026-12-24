# ZQ Removals Adelaide — Phase 2 Internal Link Improvements

**Build audited:** Production-mode 106-page build (`site-dist/`)
**Tool:** `node scripts/internal-link-graph.mjs --dir site-dist`
**Date:** 2026-12-24

## Crawl Summary (Default 81-Page vs Production-Mode 106-Page)

| Metric | Default Build (81p) | Production-Mode Build (106p) |
|---|---|---|
| Pages crawled (HTTP 200 HTML) | 92 | 120 |
| Indexable pages | 81 | 106 |
| Internal link instances | 10,172 | 18,030 |
| Navigation/chrome links (header, nav, footer, aside, breadcrumbs) | 7,767 (76%) | 15,075 (84%) |
| Contextual links (inside `<main>`) | 2,405 (24%) | 2,955 (16%) |
| Broken internal link instances | 0 | 0 |
| Internal links through a redirect | 0 | 0 |
| Indexable orphans (all links) | 0 | 0 |
| Indexable contextual orphans (`<main>` only) | 0 | 0 |
| Canonical mismatches | 0 | 0 |
| Crawl depth 0 | 1 | 1 |
| Crawl depth 1 | 55 | 72 |
| Crawl depth 2 | 25 | 33 |
| Maximum crawl depth | **2** | **2** |

## Post-Change Metrics — 9 Priority Commercial Destinations (106-Page Build)

| Destination URL | Depth | Incoming (All) | Contextual Incoming (`<main>`) | Unique Referrers (All) | Unique Contextual Referrers | Outgoing (All) | Outgoing Contextual | Top Contextual Anchor | Top Anchor Share | Orphan |
|---|---|---|---|---|---|---|---|---|---|---|
| `/office-removals-adelaide/` | 1 | 459 | 87 | 119 | 46 | 175 | 39 | `office removals` | 0.52 | No |
| `/removalists-adelaide-prices/` | 1 | 470 | 107 | 119 | 68 | 176 | 50 | `view moving rates` | 0.21 | No |
| `/same-day-removalists-adelaide/` | 1 | 137 | 16 | 119 | 16 | 152 | 30 | `same-day local removalists` | 0.25 | No |
| `/removalists-adelaide-hills/` | 1 | 250 | 11 | 119 | 9 | 156 | 30 | `adelaide hills removalists` | 0.36 | No |
| `/removalists-munno-para/` | 2 | 12 | 11 | 10 | 9 | 143 | 18 | `munno para` | 0.27 | No |
| `/removalists-elizabeth/` | 2 | 14 | 13 | 11 | 10 | 141 | 17 | `elizabeth` | 0.31 | No |
| `/removalists-salisbury/` | 1 | 179 | 55 | 119 | 44 | 145 | 22 | `salisbury` | 0.67 | No |
| `/property-clearance-adelaide/` | 1 | 1,022 | 42 | 118 | 31 | 156 | 40 | `compare all property clearance options` | 0.26 | No |
| `/house-clearance-prices-adelaide/` | 1 | 398 | 44 | 118 | 28 | 137 | 15 | `what affects adelaide clearance cost` | 0.25 | No |

*Observation:* Note the healthy separation between chrome links and `<main>` contextual links. Every target has strong unique contextual referrers with varied natural anchors (0.21–0.67 top share). `/removalists-salisbury/` sits slightly above 0.60 (`0.67` for `salisbury`) due to concise suburb-card labels, which is normal for hub cards; no exact-match spam anchors were introduced.

## Contextual Links Added or Updated in Phase 2

All links below live inside `<main>` content (not header/footer chrome) and resolve directly to HTTP 200 canonical apex URLs with trailing slashes.

### Moving Pages (`scripts/build-site.mjs`, `site-src/content/**`, `site-src/data/seo-v4.mjs`)
| Source Page | Target URL(s) | Anchor Text / Context |
|---|---|---|
| `/office-removals-adelaide/` | `/removalists-salisbury/`, `/removalists-mawson-lakes/`, `/removalists-elizabeth/`, `/removalists-adelaide-cbd/` | Northern & CBD commercial corridor coverage |
| `/office-removals-adelaide/` | Clearance cross-link (gated `<!-- zq:clearance-enabled -->`) | Separately agreed commercial clearance option |
| `/removalists-adelaide-prices/` | `/removalists-northern-adelaide/`, `/removalists-salisbury/`, `/removalists-elizabeth/`, `/removalists-munno-para/`, `/removalists-gawler/`, `/removalists-adelaide-hills/` | Access notes across Adelaide suburbs and corridors |
| `/adelaide-moving-guides/removalists-cost-adelaide/` | `/removalists-adelaide-prices/` | Top callout distinguishing cost guide from live rate sheet |
| `/removalists-adelaide-hills/` | `/removalists-mount-barker/`, `/removalists-mitcham/`, `/removalists-burnside/`, `/removalists-southern-adelaide/`, `/furniture-removalists-adelaide/` | Replaced 3 redirected legacy links (`/removalists-bridgewater/`, `/removalists-blackwood/`, `/removalists-belair/`) |
| `/removalists-adelaide-hills/` | `/property-clearance-adelaide-hills/` (gated `<!-- zq:clearance-enabled -->`) | Separately agreed Hills clearance enquiry |
| `/removalists-northern-adelaide/` | `/office-removals-adelaide/`, `/removalists-adelaide-prices/` | Sibling `<p>` below short-notice enquiry (preserves `phase-14-service-links.test.mjs`) |
| `/removalists-elizabeth/` | `/removalists-adelaide-prices/` | GST-inclusive truck and crew rates (intentionally omits `/office-removals-adelaide/` to preserve the `<10` commercial-suburb allowlist guardrail in `top-page-targeting.test.mjs`) |
| `/removalists-salisbury/` | `/office-removals-adelaide/`, `/removalists-adelaide-prices/`, `/same-day-removalists-adelaide/` | Commercial & office, rates, and short-notice enquiry |
| `/removalists-munno-para/` | `/removalists-adelaide-prices/`, `/same-day-removalists-adelaide/`, `/removalists-elizabeth/`, `/removalists-salisbury/` | Northern corridor moving rate & urgent availability context |
| `/removalists-gawler/` | `/removalists-adelaide-prices/`, `/removalists-munno-para/`, `/removalists-northern-adelaide/` | Main North Road corridor & rate transparency |
| `/removalists-mount-barker/` | `/removalists-adelaide-hills/`, `/removalists-adelaide-prices/` | Deeper Hills access planning & rates |
| `/removalists-adelaide-cbd/` | `/same-day-removalists-adelaide/` | Short-notice CBD unit/desk shift availability check |
| `/adelaide-moving-guides/best-time-to-book-removalists-adelaide/` | `/same-day-removalists-adelaide/`, `/office-removals-adelaide/` | Urgent & business-hours scheduling links |
| `/adelaide-moving-guides/prepare-house-move-adelaide/` | `/removalists-adelaide-hills/` | Steep-terrain driveway & access checklist |

### Clearance Pages (`site-src/data/clearance-pages.mjs`, `site-src/data/clearance-guides.mjs`, `site-src/content/clearance/quote.html`)
| Source Page(s) | Target URL(s) | Anchor Text / Context |
|---|---|---|
| `/rubbish-removal-adelaide/` | `/white-goods-removal-adelaide/`, `/clearance-guides/what-can-and-cannot-be-cleared-adelaide/` | Disconnected fridges/washers & accepted/restricted items guide |
| All 8 clearance guides | `/property-clearance-adelaide/`, `/house-clearance-prices-adelaide/` | Added under `Matching clearance services` |
| `/get-clearance-quote/` | `/` | Moving enquiry separation link (strictly avoids `/contact-us/#quote-form` inside clearance pages) |

## Guardrail Verification
- **Zero broken or redirected internal links** across both 81-page and 106-page builds.
- **Commercial office allowlist preserved:** `/office-removals-adelaide/` is linked from 9 commercial suburb pages (`<10` ceiling enforced by `tests/top-page-targeting.test.mjs`).
- **Clearance isolation preserved:** All clearance cross-links on moving pages stay wrapped in `<!-- zq:clearance-enabled -->` markers; default 81-page build emits zero clearance URLs.
- **Zero sitewide keyword link blocks added.**
