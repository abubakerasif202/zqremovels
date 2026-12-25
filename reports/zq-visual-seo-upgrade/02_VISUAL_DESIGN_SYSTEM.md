# Design system
No change to tokens or typography. `DESIGN.md` remains the source of truth (Midnight Navy + Lime, Inter, 10/16/24px radii). The brief's suggested hex values were not adopted: the approved palette already covers the same roles.

Changed:
- Phone header is one row: logo, brand name, 44px call button and Menu (73px tall). Below 375px the logo and name step down.
- Homepage hero shows the approved truck artwork, captioned "Illustrative artwork, not a photograph of a ZQ job, crew or truck." The lime accent moved from "House Clearance" to "Removalists".
- On phones, the calculator body, clearance category cards, "why ZQ" cards and later FAQ questions fold. Without JavaScript they stay open.
- The skip link now appears for keyboard focus only, so it no longer covers the logo after the consent banner is closed by touch.

Service cards already had hover, border and zoom states, and the calculator already shows truck fill and capacity. Both were left as they are.
