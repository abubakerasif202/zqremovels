/**
 * One bounded, single-flight outbox run with operator alerting. Used by the
 * scheduled endpoint and by the operator CLI.
 *
 * Alerts reuse the mail provider. The hourly idempotency key, paired with a
 * fixed message per key, keeps a per-minute schedule from repeating them. They
 * cannot report a mail outage or a run that never started: the heartbeat
 * monitor covers both.
 */
import { createHash, randomUUID } from 'node:crypto';

// Leaves room under the 60 second function limit for lock, backlog and alert calls.
const RUN_BUDGET_MS = 32_000;
const HEARTBEAT_TIMEOUT_MS = 4_000;
const LOOKUP = 'zq-clearance-lookup <reference>';

const ALERTS = {
  'worker-failed': ['worker run failed',
    'A scheduled run could not complete. Check Redis availability, the provider binding and the function logs.'],
  'delivery-delayed': ['notification delivery delayed',
    'At least one notification is still failing more than 10 minutes after the enquiry arrived. Check Resend status, quota and domain, then the function logs. Retries stop 23 hours after admission.'],
  'stalled-queue': ['notification queue stalled',
    'Jobs have been due for more than 5 minutes and the last run could not finish them. Check run duration and provider status.'],
  'expired-claim': ['interrupted run recovered',
    'A job claimed by an earlier run was never settled and has been claimed again. Check the function logs for timeouts or crashes.'],
};

function alertFor(code, hour) {
  const [title, text] = ALERTS[code];
  return {
    idempotencyKey: 'clearance-alert:' + code + ':' + hour,
    subject: 'ZQ clearance alert: ' + title,
    text,
  };
}

function reviewAlert(references) {
  const list = [...references].sort();
  const digest = createHash('sha256').update(list.join()).digest('hex').slice(0, 16);
  return {
    // The version changes with this alert's text, for the same reason as the staff mail key.
    idempotencyKey: 'clearance-alert:manual-review:2:' + digest,
    subject: 'ZQ clearance alert: manual review required',
    text: [
      'Automatic delivery stopped for these enquiry references:',
      ...list,
      '',
      'On your authorised computer, run: ' + LOOKUP,
      'Contact the customer directly. Reconcile mail receipts before resending anything.',
    ].join('\n'),
  };
}

export async function runOutbox({ provider, heartbeatUrl, fetchImpl = fetch, budgetMs = RUN_BUDGET_MS, now = Date.now }) {
  const hour = new Date(now()).toISOString().slice(0, 13);
  // An alert that cannot be sent still leaves the failed heartbeat behind it.
  const alert = message => provider.alertStaff(message).then(() => true, () => false);
  const ping = async healthy => {
    if (!heartbeatUrl?.startsWith('https://')) return 'not-configured';
    try {
      const url = new URL(heartbeatUrl);
      if (!healthy) url.pathname = url.pathname.replace(/\/$/, '') + '/fail';
      const response = await fetchImpl(url.href, {
        redirect: 'error', signal: AbortSignal.timeout(HEARTBEAT_TIMEOUT_MS),
      });
      return response.ok ? 'ok' : 'failed';
    } catch {
      // A missed ping is itself what the external monitor alerts on.
      return 'failed';
    }
  };

  let counts;
  let stalled = 0;
  let unresolved;
  try {
    const token = randomUUID();
    if (!await provider.acquireRunLock(token)) return { status: 'skipped' };
    try {
      counts = await provider.drain({ deadlineAtMs: Date.now() + budgetMs });
      if (counts.truncated) stalled = await provider.backlog();
    } catch (error) {
      // The lock expires by itself, so a failed release only costs a tick.
      await provider.releaseRunLock(token).catch(() => {});
      throw error;
    }
    unresolved = await provider.releaseRunLock(token);
  } catch {
    const [, heartbeat] = await Promise.all([alert(alertFor('worker-failed', hour)), ping(false)]);
    return { status: 'failed', heartbeat };
  }

  const alerts = [];
  if (unresolved.delayed) alerts.push(alertFor('delivery-delayed', hour));
  if (stalled) alerts.push(alertFor('stalled-queue', hour));
  const reviewPending = unresolved.review.length > 0;
  const attention = alerts.length > 0 || reviewPending;
  if (counts.expiredClaims) alerts.push(alertFor('expired-claim', hour));
  // A review alert stays pending in Redis until the mail provider accepts it.
  const notifyReview = async () => {
    if (reviewPending && await alert(reviewAlert(unresolved.review))) {
      await provider.clearReviewAlerts(unresolved.review).catch(() => {});
    }
  };
  const [heartbeat] = await Promise.all([ping(!attention), notifyReview(), ...alerts.map(alert)]);
  return { status: attention ? 'attention' : 'healthy', heartbeat, counts: { ...counts, delayed: unresolved.delayed } };
}
