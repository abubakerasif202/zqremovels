# Performance comparison

A local Chromium comparison used 10 routes at 360, 390, 430, 768, 1024 and 1440px for each revision. Both snapshots returned 60 of 60 HTTP 200 responses, with zero document overflows, local request errors or uncaught page errors. Third-party traffic was blocked. The widest pricing example remained in its keyboard-focusable scroll region, with 5px of horizontal scroll at 360px. It fit from 390px in the first comparison.

The first snapshot comparison measured overall median LCP of 560ms before and 548ms after, with maximum observed CLS of 0.106 and 0.030. These single unthrottled local observations are sensitive to run order and load. Binding and serving differences limit comparability with live field data. INP was unavailable.

The source diff adds no client script, stylesheet, fonts, imagery or dependencies. The browser comparison produced desktop and mobile screenshots of office, pricing and contact, including the existing consent interface. The pricing lead was shortened after the initial screenshots and checked separately.

On the final pricing copy, the quote CTA moved from y=897px to y=762px at 390px with the consent interface visible. At 360px it moved from y=936px to y=801px. The 12 pricing checks returned HTTP 200 with zero document overflow.

Lighthouse reported SEO and accessibility of 1.00 for the homepage, contact and Adelaide overview on both builds. Both runs reported performance warnings. The candidate used production-shaped clearance output, while the pre-change Lighthouse run used default local output, and the runs shared CPU with other browser checks. Treat differences as inconclusive.

A second run used the same production-shaped flags on both revisions. Each Lighthouse command passed its SEO gate. Performance warnings remained on both revisions.

| Route | Baseline LCP | Candidate LCP | Baseline CLS | Candidate CLS |
| --- | ---: | ---: | ---: | ---: |
| Homepage | 3.93s | 3.78s | 0.046 | 0.046 |
| Contact | 2.79s | 2.80s | 0 | 0 |
| Adelaide overview | 4.15s | 4.28s | 0 | 0 |

The production-shaped outputs had byte-identical main JS, analytics, consent and shared CSS. These local samples do not establish field performance changes.
