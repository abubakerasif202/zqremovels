# Consent and conversion tracking repair
Branch `fix/consent-tracking` from `origin/main` 3cf7566. Delivery: its own pull request, merge when checks pass, verify production. Runner: Node 22.23.1; Playwright one project at a time. All tracking requests are intercepted; no real enquiry or conversion is sent.

## Specs
S1. Consent choices (accept, reject, revoke) reach Google tags on the same page, without a reload. Consent defaults stay denied; the banner and consent requirements are not loosened.
S2. An accepted quote submission leaves the Ads tag time to send its conversion request before the thank-you redirect. Without optional-tracking consent the redirect is not delayed. No conversion without a Web3Forms `success: true` response; no inference from a thank-you visit.
S3. Phone and email clicks reach GA4 once each, only with analytics consent.
S4. `gbraid` and `wbraid` reach the enquiry as their own fields, under the same consent rule as `gclid`.

## Tasks
- T1 S1-S4. Inline. Implemented; evidence in L2. Commit: the `fix(tracking)` commit adding this file.
- T2 Independent verification (risk item 2: consent guard), release and production check. Done: PR #129, merge 977142b; intercepted production run: consent applied on accept and revoke, conversion request attempted 5/5.

## Log
- L1 (2026-11-30, summary; the owner's full brief is not published because this repository is public): the owner asked for the saved tracking findings to be reproduced independently and repaired, using intercepted requests only, without loosening consent, in a separate pull request.
- L2 (2026-11-30): reproduced on main with the production GA4 ID, the real CSP and public Google tag scripts, browser DNS disabled and every tracking request recorded then aborted. Before: consent stayed denied after same-page accept; no conversion-linker cookie; Ads conversion request attempted 0/5; no `phone_click`/`email_click` request. A control that kept the page open recorded the conversion request 2/2 at 162-666 ms. After: consent granted then denied on revoke; cookie stored; 5/5 with requests at 205-731 ms and redirect at about 1.8 s; both click events requested; page-view request count unchanged (4); no CSP violations. This shows requests are attempted, not that Google accounts record them.
- L3: not changed. The GTM container has no GA4 event tags: if one is added for `phone_click` or `email_click`, remove the direct gtag send. Form-start/form-view once-flags, attribution before consent, the stale pricing-CTA list and the privacy policy wording (mentions Netlify, does not name Google Analytics or Ads) are left for follow-up or owner decision.
- Engram mirror: pending (server unavailable this session).
- L4 (2026-11-30): checks on c4a9cb1: 616 node tests pass, 0 fail; `npm test`, `tsc`, SEO validation, diff check pass; Playwright Desktop 1440 and Mobile 360: 48 passed, 21 skipped each. Firefox (tracking and chat specs): only `conversion-tracking:130` fails, as on base. WebKit tracking spec: 19 passed; `:130`, `:258`, `:282` fail as on base. Over an HTTPS origin WebKit restores both accept and reject after reload, so `:258`/`:282` come from the local http test server. A combined WebKit run with the chat spec hung and was stopped; the WebKit chat spec has no result. Independent verifier: S1-S4 pass, no blockers. Advisories: a second click during the 1.5s hold sends a second enquiry and conversion (submit locking is not allowed by repository rules; baseline allowed it while awaiting the provider); with analytics-only consent the Ads tag still sends a request with advertising denied (Consent Mode behaviour, also on base when the page stayed open); Google cookies are not deleted on revoke.
