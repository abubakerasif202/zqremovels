# Accessibility
- Lighthouse accessibility 100 on the three routes in file 11.
- Browser suites (axe, contrast, keyboard) pass in Chromium and Firefox.
- `npm run test:readability`: 97 pages, 0 axe failures, 0 overflowing pages, 0 button contrast failures, 1 page with a clipped control. That control is the "Large Truck" radio in the homepage's sideways-scrolling truck row; the same happens on the live site.

Not done: WebKit/Safari (system library missing), screen reader testing.
