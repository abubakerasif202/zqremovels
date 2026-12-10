# Conversion regression tests

The implementation changes CTA copy and adjacent guidance. Quote and clearance handlers, Web3Forms, email, GTM, GA4 and consent code are outside the diff. The office CTA still links to `/contact-us/#quote-form` and its click-to-call action remains visible. The six-width Chromium audit measured a 69–70px office CTA height. Automated form interactions use the repository's mocked Web3Forms and tag handlers. No live leads were submitted.

The clean desktop baseline passed 26 mocked conversion tests. A candidate run against the mutable distribution during rebuild passed 45 of 52 and needs to be superseded by the isolated browser snapshot. See the final validation record for the isolated result.
