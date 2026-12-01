# Phase 4 | Windows release handoff

## Recovered baseline

- Windows release branch: `release/clearance-phase4-windows`
- WSL release commit: `5fb3cb03c4d2f83d682e4523203943e327227115`
- Public patch base: `3242125`; applied index tree: `82104a32c802b4cc3c860ea0f7145b6e83c9b4be`
- Public patch SHA-256: `9f784853457d65e2f5d1336742977d20238d6ebe30259969b891223c9987d881`

The Windows clone's `origin` points to the original local checkout. Do not push to it or publish the historical Windows or WSL branches. The Phase 5 proposal is `release/clearance-commercial-preview`, reconstructed from the verified disclosure-safe patch on the recorded base. Verify current upstream main before any publication; if it has advanced, refresh and revalidate the candidate. The private costing worksheet, provider secrets and real enquiry data are not release artifacts.

## Windows verification

Run on Node 22 in the isolated checkout. The clearance browser config starts the local review server and builds into its separate output directory.

~~~powershell
npm ci --offline --no-audit --no-fund # Requires a populated local package cache
npm run build
npm run seo:validate
npm test
node node_modules/typescript/bin/tsc --noEmit --skipLibCheck
node node_modules/playwright/cli.js test --config tests/clearance-playwright.config.ts
node scripts/check-clearance-readiness.mjs # Exit 1 is expected while production gates are off
~~~

Test production-shaped output with `VERCEL=1`, `VERCEL_ENV=production` and an inherited `ZQ_CLEARANCE_MODE=preview`: clearance routes, sitemap entries and homepage navigation must stay absent. For a local simulation of the hosted mode, use `VERCEL=1`, `VERCEL_ENV=preview` and `ZQ_CLEARANCE_MODE=preview` in a clean shell and invoke `node scripts/build-site.mjs` directly to avoid the hosted review-sync prebuild hook. Expect 14 noindex clearance routes on apex canonicals, none in the sitemap, and a disabled enquiry walkthrough. Rebuild default-off output afterwards. Do not run both distribution checks against the same output concurrently.

Chromium covers native keyboard traversal at narrow widths; on Windows, Playwright WebKit skips links during sequential Tab navigation. The Windows WebKit test checks that the sticky bar does not obscure explicitly focused links. A Phase 5 negative control covered a focused link with the sticky actions on both routes and confirmed the hit test rejected it. This does not verify physical Safari keyboard navigation.

### Observed Windows results

| Check | Result |
| --- | --- |
| Build, SEO and TypeScript | Passed. SEO validated 80 pages. |
| Node and quote API smoke | Passed: 656 Node tests; the confidential worksheet test was skipped without copying the worksheet. |
| Clearance browser and visual QA | 35 passed, 13 scoped skips; Chromium at 320/375 px, tablet and desktop, plus Win WebKit and Firefox. Screenshots cover the hub, enquiry and other review pages. |
| Existing moving conversions | 52 browser cases passed at 375 px and 1440 px, using intercepted Web3Forms responses. |
| Vercel-shaped local builds | Preview had all 14 noindex routes; production had none despite the inherited preview request. Neither sitemap included those routes, and direct API GET/POST returned unavailable in both builds. |
| External proof | Not run: protected Vercel access, durable provider acceptance, inbox receipt or physical Safari keyboard traversal. |

Local logs, screenshots and the verified patch are kept in the ignored `tmp/clearance-phase4-windows/` directory. They do not belong in the deployment.

Phase 5 rechecked the three scoped browser cases (three other engine-specific cases skipped) and 31 clearance activation, pricing, route and intake contract tests. The full counts above are historical.

## Protected Preview approval and acceptance

1. Before any push or upload, obtain approval for the repository, exact candidate revision, non-production branch, Vercel project, deploying identity and authorised reviewers. The target recorded in [the deployment checklist](15-deployment-checklist.md#protected-preview-commands) is proposed, not a verified connection from this checkout. Verify it after authorisation.
2. Verify [Vercel Deployment Protection](https://vercel.com/docs/deployment-protection) covers both branch and unique deployment URLs before triggering the build. Scope `ZQ_CLEARANCE_MODE=preview` to that Preview branch only and leave clearance provider credentials and production flags unset there. Prefer deploying the exact committed Git tree; do not upload an unreviewed working directory, local evidence or cost worksheets.
3. Record the deployed revision and test a signed-out request to both URLs, then test the authorised reviewer session. The expected review experience is 14 clearance routes, apex canonicals, noindex, no sitemap inclusion, no active submit action and the phone alternative. A direct synthetic clearance POST must be unavailable without creating a record. This review does not validate a transactional inbox or authorise public indexing.

## Commercial pilot gate

The current production gate requires public pages, live enquiry intake, staff notifications and customer acknowledgements together. It cannot publish pages first with intake off. Keep production off pending isolated delivery proof and a separate owner decision: approve a bundled noindex pilot, or authorise a separately reviewed pages-only gate change. Indexing remains a separate approval. The protected Preview walkthrough is not a delivery test.

- Obtain owner sign-off using [the owner approval sheet](20-owner-approval.md). Clearance is a separately assessed written fixed-price service. Derive the quote from the private clearance job-cost model and scope; never use moving hourly tariffs, publish the worksheet or publish numerical price bands.
- In an approved non-production provider environment, send only synthetic enquiries. Verify an admitted reference maps to one durable record and the expected outbox entries. Replay the exact request after an ambiguous outcome, verify no additional entries, and verify a changed payload with the same reference conflicts. Verify staff and customer inbox receipt separately from provider acceptance and record only the minimal reference and proof, not enquiry contents.
- Confirm the approved queue owner and backup can resolve retries and manual review, and keep access, retention and rollback handling documented privately. Then obtain a separate production decision. Keep photos, analytics, paid campaigns and public pricing disabled unless separately authorised.
- If an approved pilot fails, disable intake and publication, revert to the last verified deployment, check clearance navigation and sitemap removal, preserve admitted enquiries for private reconciliation, and recheck the independently operating moving quote.
