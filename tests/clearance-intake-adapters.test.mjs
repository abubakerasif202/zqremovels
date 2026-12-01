import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { createClearanceIntake } from '../lib/clearance/intake-adapters.server.mjs';

const submissionId = '20eaa1b2-0c41-4d38-8765-567536cd6b50';
const lead = { submissionId, email: 'customer@example.test', name: 'Private Name', notes: 'Private Access Notes' };

test('admission hands one atomic record and notification plan to an explicit durable store, not a mail adapter', async () => {
  const stored = [];
  const delivery = [];
  const store = { async admit(record, options) {
    if (stored.length) return { status: 'duplicate', submissionId };
    stored.push({ record, options });
    return { status: 'accepted', submissionId };
  } };
  const adapter = createClearanceIntake({
    store, notifyStaff: async message => delivery.push(message),
    acknowledgeCustomer: async message => delivery.push(message),
  });
  const signal = new AbortController().signal;
  const options = { deadlineAtMs: Date.now() + 5000 };
  assert.deepEqual(await adapter.admit(lead, options), { status: 'accepted', submissionId });
  assert.deepEqual(await adapter.admit(lead, options), { status: 'duplicate', submissionId });
  assert.equal(stored.length, 1);
  assert.equal(stored[0].options, options);
  assert.equal(stored[0].record.lead, lead);
  const notifications = stored[0].record.notifications;
  assert.deepEqual(notifications.map(({ kind, reference }) => [kind, reference]), [
    ['staff', submissionId], ['customer', submissionId],
  ]);
  assert.deepEqual(delivery, []);
  await Promise.all(notifications.map(record => adapter.deliver(record, { signal })));
  assert.equal(delivery[0].idempotencyKey, submissionId + ':staff:2');
  // Mail keys are bound to their exact body: change this digest and the key version together.
  assert.equal(createHash('sha256').update(delivery[0].text.replaceAll(submissionId, '<ref>')).digest('hex').slice(0, 16), 'd4738e0c992d84a7');
  assert.doesNotMatch(JSON.stringify(delivery[0]), /Private|customer@example/);
  assert.equal(delivery[0].subject, 'New clearance enquiry ' + submissionId);
  assert.ok(delivery[0].text.includes('Reference: ' + submissionId));
  assert.ok(delivery[0].text.includes('zq-clearance-lookup ' + submissionId));
  assert.doesNotMatch(delivery[0].text, /process-clearance-outbox/);
  assert.match(delivery[0].text, /preferred contact method.+not a confirmed booking/s);
  assert.equal(delivery[1].to, lead.email);
  assert.match(delivery[1].text, /has been received.+fixed quotation will follow assessment.+not a confirmed booking/s);
  assert.doesNotMatch(JSON.stringify(delivery[1]), /Private/);
});

test('unbound notifications stay off, missing customer email skips email, and dispatch failures are retryable with the same key', async () => {
  const stored = [];
  const store = { async admit(record) { stored.push(record); return { status: 'accepted', submissionId }; } };
  const disabled = createClearanceIntake({ store });
  await disabled.admit(lead);
  assert.deepEqual(stored[0].notifications, []);
  await assert.rejects(disabled.deliver({ kind: 'staff', reference: submissionId }), /not configured/i);
  assert.throws(() => createClearanceIntake({}), /atomic admission store/i);
  const deliveries = [];
  const enabled = createClearanceIntake({ store, acknowledgeCustomer: async ({ idempotencyKey }) => {
    deliveries.push(idempotencyKey);
    if (deliveries.length === 1) throw new Error('Temporary delivery failure');
  } });
  await enabled.admit({ submissionId });
  assert.deepEqual(stored[1].notifications, []);
  await enabled.admit(lead);
  const [notification] = stored[2].notifications;
  await assert.rejects(enabled.deliver(notification), /temporary delivery failure/i);
  await enabled.deliver(notification);
  assert.deepEqual(deliveries, [submissionId + ':customer', submissionId + ':customer']);
});
