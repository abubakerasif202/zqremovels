# 07 — Service page architecture

The existing removals homepage remains the entrance for moves. The clearance hub is a separate division entrance at `/property-clearance-adelaide/`, with a link back to removals. The local review build does not insert links into existing moving navigation.

| Review-only route | Job to be done |
|---|---|
| `/property-clearance-adelaide/` | Select a type of clearance and understand scope, retention and the fixed-quote process. |
| `/house-clearance-adelaide/` | Establish which rooms and items are included in full or partial residential work. |
| `/deceased-estate-clearance-adelaide/` | Identify who can instruct work and protect keepsakes, records and disputed items. |
| `/downsizing-services-adelaide/` | Set a keep list and distinguish optional clearance from the move, including retirement living constraints. |
| `/furniture-disposal-adelaide/` | Separate inside carry-out from kerbside schemes and identify larger or restricted items. |
| `/garage-clearance-adelaide/` | Cover sheds and garages together, with unknown containers and safety exclusions. |
| `/rental-property-clearance-adelaide/` | Verify authority and handover boundaries. |
| `/commercial-clearance-adelaide/` | Cover office inventory, access, asset rights and separate IT/records workflows. |
| `/rubbish-removal-adelaide/` | Distinguish volume from waste classification and destination. |
| `/pre-sale-property-clearance-adelaide/` | Scope what stays for staging and plan around agent access. |
| `/house-clearance-prices-adelaide/` | Explain cost drivers without publishing planning prices. |
| `/clearance-restricted-items/` | Explain exclusions and assessment-only items. |
| `/clearance-partnerships/` | Explain how approved partners can prepare a referral brief. No partner intake. |
| `/get-clearance-quote/` | Six-step non-submitting assessment walkthrough in the current preview. |

The generator integrates these routes through an isolated registry with apex canonicals and NOINDEX. No preview page enters a sitemap or structured service advertising. Keep office/warehouse and general rubbish scopes distinct; do not promote hazardous waste, hoarding, commercial waste or subcontracted cleaning until authority and delivery are confirmed. If demand evidence cannot justify separate rental/pre-sale URLs after review, consolidate into the house page before public indexation. No suburb page was made.

Future activation requires explicit scope approval, indexability and Service/Breadcrumb/WebPage markup verification, a public navigation placement, proved intake and local review of service coverage. Do not infer clearance coverage from the current removals service-area registry. Use company assets or consented job photos rather than labelling illustrations as evidence.
