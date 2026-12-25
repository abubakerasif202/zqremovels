# Baseline (2026-12-25)
Base: `origin/main` 7d5f362, the latest Vercel production build (`dpl_EX785RvNEmHmXhiGermhQqbbzPez`).

Most of the brief had already shipped in PRs #179-#221: navy/lime tokens, dual removals and clearance hero, truck artwork and scroll animation, ticker, scroll reveals, reduced-motion handling, volume calculator, pricing comparison, sticky mobile bar, 106-page clearance expansion, metadata rewrites, consent-gated measurement.

Gaps found:
- Live phone header showed two clearance buttons, hid the brand name and had no call action.
- Clearance was the primary hero button and its detail block sat above the core removal services.
- Sticky bar appeared at a fixed scroll depth, not after the hero buttons left the screen.

Live measurements at 390px: home 13,221px tall, header 73px, no horizontal overflow.

Search Console figures supplied in the brief (25 Nov to 22 Dec 2026), not re-verified here: 79 clicks, 17,845 impressions, 0.4% CTR, average position 34. This period predates almost all of PRs #215-#221.
