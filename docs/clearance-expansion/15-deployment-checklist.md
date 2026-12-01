# 15 — Deployment checklist

## Local review

On Node 22, use the isolated preview launcher from [the Phase 2 release handoff](19-phase-2-release-readiness.md). This replaces the Phase 1 environment-only command: a normal local or non-Vercel production build now ignores an inherited preview flag. The review server has no live provider, contact collection, uploads, booking or tracking. A hosted preview requires explicit authorisation and Vercel Deployment Protection; noindex is not access control.

## First commercial release

Start with assessed house, deceased estate and partial property clearances, furniture disposal, downsizing clearance, and garages or sheds. Approve each scope individually. Use the property clearance hub for partial clearances and the existing cost guide for pricing questions. Keep rental, commercial, general rubbish, and specialist scopes unavailable until operations approves them. The partner walkthrough can be reviewed with staff before any referral outreach.

- [ ] The owner and operations lead approve the first scopes, Adelaide service area, crew and vehicle capacity, property access and authority checks, accepted materials and facilities, insurance, and stop and referral rules. Record the approver and evidence against each scope in the [commercial activation checklist](18-commercial-activation.md#service-approvals-before-accepting-work).
- [ ] Finance signs off on actual crew, transport and facility costs, tax treatment, assessment terms, written fixed quotes and customer approval of variations. Keep the worksheet and tariffs private.
- [ ] Authorise one durable intake store and one transactional mail identity, an approved staff destination, and an owner for the private queue. Agree on access, retention and deletion, handling of failed deliveries, and who follows up on accepted requests.
- [ ] Bind and test publication, intake, staff notification and customer acknowledgement. The required request flags are `ZQ_CLEARANCE_PUBLIC_PAGES`, `ZQ_CLEARANCE_LIVE_ENQUIRIES`, `ZQ_CLEARANCE_STAFF_NOTIFICATIONS` and `ZQ_CLEARANCE_CUSTOMER_ACKNOWLEDGEMENTS`. Each flag requires reviewed binding evidence. See [flag requirements](19-phase-2-release-readiness.md#production-decisions-and-exact-configuration).
- [ ] Leave public tariffs, the estimator, photo uploads, analytics and advertising off for the pilot. A shared private queue with an assigned owner is sufficient for first response. Review indexing after the published approved routes, their canonicals, their sitemap and working intake have been verified.

## Intake binding and acceptance

Use one database transaction to admit the normalised enquiry, enforce reference and duplicate rules, and enqueue the outbox records. Unique constraints and server-side quota checks must work across instances. The same reference and payload can be replayed after an uncertain outcome without creating a second lead or mail job. A changed payload using the same reference must conflict. Bound provider I/O with `deadlineAtMs` and exercise timeout before commit, late commit and replay, and late rejection. Use the existing test adapters until a provider and destinations are authorised.

A worker can claim pending rows from the same database, send through the approved mail identity and record delivery or retry. Use the adapter's stable reference plus notification kind as the mail idempotency key. Staff mail carries the reference for private lookup. The customer acknowledgement confirms receipt and assessment follow-up. Verify delivery to approved test inboxes and rehearse bounded retry and operator recovery before enabling intake. Keep leads, destinations and credentials server-side.

## Deployment and rollback

1. Confirm the approved GitHub repository, branch, Vercel project and identity against current main. Review this disclosure-safe candidate and attach its desktop and mobile evidence.
2. For an authorised hosted review, enable Vercel Deployment Protection first. Scope `ZQ_CLEARANCE_MODE=preview` to Preview. Verify access with and without an authenticated reviewer, all 14 noindex canonicals, and preview-only intake.
3. For an authorised pilot, ship the reviewed bindings and approved route set. Run a production build with inherited preview flags, verify production route and sitemap decisions, and exercise synthetic enquiries and both proof inboxes. Smoke-test the existing moving quote flow separately. Verify the exact deployed revision and response on the apex host.
4. If clearance publishes unintentionally or admission and delivery fail, switch off clearance intake and publication, restore the last verified deployment, and verify clearance routes and sitemap entries recede. Retain accepted leads and the relevant outbox state under the approved policy. Recheck the moving quote and existing routes. Expire a protected preview when review closes.

## Phase 3 provider handoff

Use a dedicated clearance Upstash Redis REST database and a verified Resend sender. Existing moving Redis and Web3Forms settings are separate. Provide these clearance-only values in the approved production runtime and secured outbox runner. Record the approved evidence in `approvedClearanceRelease` in `lib/clearance/activation.server.mjs` in a reviewed revision.

| Setting | Supply after approval |
| --- | --- |
| `ZQ_CLEARANCE_REDIS_URL`, `ZQ_CLEARANCE_REDIS_TOKEN` | Dedicated HTTPS REST endpoint and write token. Use persistence and disable eviction. |
| `ZQ_CLEARANCE_MAIL_KEY`, `ZQ_CLEARANCE_MAIL_FROM` | Sender-scoped transactional credential and verified ZQ-domain sender. |
| `ZQ_CLEARANCE_STAFF_TO` | Approved private queue mailbox. |
| `ZQ_CLEARANCE_RETENTION_DAYS` | Approved lead retention for private records and delivery state. |

Vercel Cron calls `/api/clearance-outbox/` once a minute on the production deployment (`vercel.json`; per-minute schedules need the Pro plan). Set `CRON_SECRET` (a random value of at least 16 characters) as a Production-only secret; without it every request is refused, and until the delivery evidence is recorded the endpoint reports `inactive`. The trailing slash is required because Cron does not follow redirects. Vercel does not retry a failed invocation and may skip or repeat one: the next tick retries queued work, a 90-second Redis lock keeps runs single-flight, and job claims expire so interrupted runs recover. Retry uses the same key per reference and notification kind. Automated retry stops before the mail idempotency window expires and sends the reference to manual review.

The worker emails the staff destination when a run fails, a delivery is still failing after 10 minutes, due jobs are more than 5 minutes behind after a truncated run, a job reaches manual review, or an expired claim is recovered. A manual-review alert is repeated until the mail provider accepts it, and the run reports unhealthy while any delivery has been failing for more than 10 minutes. Those alerts travel through the same mail provider, and a run that never starts cannot send one. Before activation, set `ZQ_CLEARANCE_HEARTBEAT_URL` to an HTTPS monitor that accepts a success ping at that URL and a failure ping at `<URL>/fail`, with a 1-minute period, 5-minute grace and email to the named operator and backup. Bounces and complaints after Resend accepts a message are not monitored; check the Resend dashboard daily. Confirm the Resend sending quota covers two messages per enquiry plus alerts.

To pause delivery, disable the cron job in the Vercel dashboard; queued work is retained. Switching the public flags off does not stop the worker, so accepted enquiries are still delivered. For manual intervention, `node scripts/process-clearance-outbox.mjs` runs one locked pass from an authorised terminal with the same settings, and `node scripts/process-clearance-outbox.mjs --lookup <reference>` reads a record for the owner. Both need the provider credentials, so never give them to staff: operators use [individual operator access](22-post-launch-operations.md#operator-enquiry-access). Keep lookup output out of logs and marketing tools. Verify retry and accepted mail receipts with synthetic data and confirm receipt in the approved inboxes before enabling intake. [Vercel Cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs), [Upstash REST commands](https://upstash.com/docs/redis/features/restapi), [Resend send email](https://resend.com/docs/api-reference/emails/send-email), [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys).

With indexing on, all ten published routes are indexed: the property hub, house, estate, furniture, downsizing, garage and pricing pages, plus the enquiry, partner and restricted-item pages (owner instruction, 2026-12-01: turn on all indexing). Partial clearance has an anchored section on the hub. Review builds keep every page noindex. Publish and intake are independent of numeric price disclosure.

For approved project photography, add a consented local before/after WebP pair in `clearance-projects/` and register it in `projectPhotos` in `site-src/data/clearance-pages.mjs`. Use 960 × 720 derivatives, factual alt text and a non-identifying label. Keep consent evidence private. The current manifest is empty and the assessment illustration is labelled.

## Protected preview commands

The intended target is GitHub `abubakerasif202/zqremovels`, Vercel project `abubakerasif202s-projects/zq`, and authenticated identity `abubakerasif202`. Check the current project’s Git connection, production branch and preview protection in the Vercel dashboard before any push. A Git-connected push can create a preview. Confirm branch-specific Preview configuration, with `ZQ_CLEARANCE_MODE=preview` as a Preview build variable and no clearance provider credentials for that branch.

After explicit approval to write and deploy, run from the clean release checkout. The PR body is saved with the local evidence under `tmp/clearance-phase3/preview-pr.md`.

```bash
gh auth status
vercel whoami
vercel project inspect zq --scope abubakerasif202s-projects
git ls-remote origin refs/heads/main
vercel env add ZQ_CLEARANCE_MODE preview --git-branch feat/clearance-wsl-release \
  --value preview --project zq --scope abubakerasif202s-projects
git push --set-upstream origin HEAD:refs/heads/feat/clearance-wsl-release
gh pr create --repo abubakerasif202/zqremovels --base main --head feat/clearance-wsl-release --draft \
  --title "Prepare ZQ Property Clearance commercial launch" --body-file tmp/clearance-phase3/preview-pr.md
```

If the Git integration did not create the expected protected preview, use the authorised CLI deployment for the same reviewed revision.

```bash
vercel link --project zq --scope abubakerasif202s-projects
vercel deploy --target preview --scope abubakerasif202s-projects --build-env ZQ_CLEARANCE_MODE=preview
# Assign the returned URL to zq_preview before these checks.
curl -sS -o /dev/null -w '%{http_code}\n' "$zq_preview/property-clearance-adelaide/"
vercel curl /property-clearance-adelaide/ --deployment "$zq_preview"
vercel curl /api/clearance-enquiry --deployment "$zq_preview"
```

Confirm anonymous access is denied, the authorised reviewer gets the expected branch and noindex clearance pages, the endpoint reports unavailable, and no real contact can be collected. Record deployment ID and commit in the PR. Keep the clearance preview scoped to Preview. [Vercel protection](https://vercel.com/docs/deployment-protection), [CLI preview](https://vercel.com/docs/projects/deploy-from-cli).

For production rollback, turn off clearance publication and live intake, restore the last known approved deployment, verify removal from public navigation and the sitemap, and preserve admitted enquiries and pending mail for the authorised operator to reconcile. Pause clearance-specific marketing drafts or campaigns if applicable. Verify the moving quote and canonical routes separately.
