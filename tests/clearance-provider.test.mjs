import assert from 'node:assert/strict';
import test from 'node:test';
import { clearanceProviderSettings, createClearanceProvider } from '../lib/clearance/provider.server.mjs';

const env = {
  ZQ_CLEARANCE_REDIS_URL: 'https://clearance.upstash.io',
  ZQ_CLEARANCE_REDIS_TOKEN: 'fixture-redis',
  ZQ_CLEARANCE_MAIL_KEY: 'fixture-mail',
  ZQ_CLEARANCE_MAIL_FROM: 'Clearance <clearance@example.test>',
  ZQ_CLEARANCE_STAFF_TO: 'staff@example.test',
  ZQ_CLEARANCE_RETENTION_DAYS: '30',
};
const reference = '20eaa1b2-0c41-4d38-8765-567536cd6b50';
const json = result => Response.json({ result });
const lead = { submissionId: reference, email: 'customer@example.test', notes: 'synthetic enquiry' };

test('only clearance-specific settings can configure the provider', () => {
  assert.equal(clearanceProviderSettings({ KV_REST_API_URL: env.ZQ_CLEARANCE_REDIS_URL, KV_REST_API_TOKEN: 'moving' }), null);
  assert.equal(clearanceProviderSettings({ ...env, ZQ_CLEARANCE_REDIS_URL: 'https://example.test' }), null);
  assert.equal(clearanceProviderSettings({ ...env, ZQ_CLEARANCE_RETENTION_DAYS: '1' }), null);
  assert.ok(clearanceProviderSettings(env));
});

test('sends one bounded atomic admission for the private record and notifications', async () => {
  const calls = [];
  const provider = createClearanceProvider(clearanceProviderSettings(env), async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return json('accepted');
  });
  const first = await provider.admit(lead, { deadlineAtMs: Date.now() + 500 });
  assert.deepEqual(first, { status: 'accepted', submissionId: reference });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body[0], 'EVAL');
  assert.ok(calls[0].init.signal instanceof AbortSignal);
  assert.equal(calls[0].init.redirect, 'error');
  const args = calls[0].body;
  const record = args.map(value => { try { return JSON.parse(value); } catch { return null; } }).find(value => value?.lead);
  assert.deepEqual(record.notifications, [
    { kind: 'staff', reference },
    { kind: 'customer', reference, to: lead.email },
  ]);
  await assert.rejects(provider.admit(lead, { deadlineAtMs: 0 }));
  assert.equal(calls.length, 1);
});

test('outbox only finishes after both mail receipts and uses stable keys without customer data in staff email', async () => {
  const mail = [];
  const finish = [];
  const record = { lead, createdAt: Date.now(), notifications: [
    { kind: 'staff', reference }, { kind: 'customer', reference, to: lead.email },
  ] };
  let claims = 0;
  const provider = createClearanceProvider(clearanceProviderSettings(env), async (url, init) => {
    const body = JSON.parse(init.body);
    if (new URL(url).href === 'https://api.resend.com/emails') {
      mail.push({ body, headers: init.headers });
      return Response.json({ id: 'provider-receipt' });
    }
    if (body[1].includes('ZRANGEBYSCORE')) return json(claims++ ? [] : [reference, '1001', JSON.stringify(record)]);
    finish.push(body);
    return json(1);
  });
  assert.deepEqual(await provider.drain(), { sent: 1, retrying: 0, review: 0, reviewReferences: [], delayed: 0, expiredClaims: 0, truncated: false });
  assert.deepEqual(mail.map(item => item.headers['Idempotency-Key']), [reference + ':staff', reference + ':customer']);
  assert.doesNotMatch(JSON.stringify(mail[0].body), /customer@example|synthetic enquiry/);
  assert.equal(mail[1].body.to[0], lead.email);
  assert.ok(finish[0].includes('sent'));
});

test('a retry after a partial send repeats the staff message byte for byte under the same idempotency key', async () => {
  const mail = [];
  const outcomes = [];
  const record = { lead, createdAt: Date.now(), notifications: [
    { kind: 'staff', reference }, { kind: 'customer', reference, to: lead.email },
  ] };
  let claimed = false;
  const provider = createClearanceProvider(clearanceProviderSettings(env), async (url, init) => {
    const body = JSON.parse(init.body);
    if (new URL(url).href === 'https://api.resend.com/emails') {
      mail.push({ key: init.headers['Idempotency-Key'], payload: init.body });
      // The customer send fails once, after the staff send was accepted.
      return mail.length === 2 ? new Response(null, { status: 503 }) : Response.json({ id: 'provider-receipt' });
    }
    if (body[1].includes('ZRANGEBYSCORE')) {
      if (claimed) return json([]);
      claimed = true;
      return json([reference, '1001', JSON.stringify(record)]);
    }
    outcomes.push(body.at(-1));
    return json(1);
  });
  assert.equal((await provider.drain()).retrying, 1);
  claimed = false;
  assert.equal((await provider.drain()).sent, 1);
  assert.deepEqual(outcomes, ['retrying', 'sent']);
  const staff = mail.filter(item => item.key === reference + ':staff');
  assert.equal(staff.length, 2);
  assert.equal(staff[0].payload, staff[1].payload);
  assert.ok(JSON.parse(staff[0].payload).subject.includes(reference));
  assert.ok(JSON.parse(staff[0].payload).text.includes(reference));
  assert.doesNotMatch(staff[0].payload, /customer@example|synthetic enquiry/);
});

test('an aged record goes to manual review without attempting a duplicate mail send', async () => {
  let claims = 0;
  const record = { lead, createdAt: Date.now() - 24 * 60 * 60 * 1_000 };
  const provider = createClearanceProvider(clearanceProviderSettings(env), async (url, init) => {
    assert.equal(new URL(url).origin, new URL(env.ZQ_CLEARANCE_REDIS_URL).origin);
    const body = JSON.parse(init.body);
    if (body[1].includes('ZRANGEBYSCORE')) return json(claims++ ? [] : [reference, '1001', JSON.stringify(record)]);
    assert.ok(body.includes('review'));
    return json(1);
  });
  assert.deepEqual(await provider.drain(), { sent: 0, retrying: 0, review: 1, reviewReferences: [reference], delayed: 0, expiredClaims: 0, truncated: false });
});
