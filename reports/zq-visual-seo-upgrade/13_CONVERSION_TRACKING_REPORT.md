# Conversion tracking
No tracking, consent, container, key or environment change. The new header call link is a normal `tel:` link. `tests/conversion-tracking.spec.ts` passes with mocked Web3Forms; no live enquiry was sent.

The live consent banner shows the verified-mode wording, which suggests `ZQ_MEASUREMENT_MODE=verified_v3` is enabled. The Vercel variable itself was not read; confirm in GA4 DebugView.

Form requests in the brief that conflict with repository rules: submit locking and duplicate prevention are forbidden by AGENTS.md (owner decision), so they were not added.
