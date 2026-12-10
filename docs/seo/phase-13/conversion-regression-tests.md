# Conversion regression tests

The implementation changes CTA copy and adjacent guidance. Quote and clearance handlers, Web3Forms, email, GTM, GA4 and consent code are outside the diff. The office CTA still links to `/contact-us/#quote-form` and its click-to-call action remains visible. The six-width Chromium audit measured a 69–70px office CTA height. Automated form interactions use the repository's mocked Web3Forms and tag handlers. No live leads were submitted.

The clean desktop baseline passed 26 mocked conversion tests. A candidate run against the mutable distribution during rebuild passed 45 of 52 during an output race. The isolated production-shaped run subsequently passed all 52 mocked cases at 390px and 1440px. The separate clearance suite passed 17 cases with three viewport- or engine-specific skips.
