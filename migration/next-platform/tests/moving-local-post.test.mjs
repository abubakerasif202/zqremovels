import assert from 'node:assert/strict';
import test from 'node:test';
import { createMovingLocalPost, validateMovingLead } from '../lib/moving-local-post.mjs';
import { createLocalMovingDatabase } from '../lib/moving-postgres-local.mjs';

const origin = 'http://127.0.0.1:4616';
const sample = {
  submissionId: '43215678-1234-4234-8234-123456789abc', consent: 'yes',
  scope: 'local', package: 'small', minutes: '60', propertySize: '2-bedrooms', access: 'stairs',
  pickup: 'Synthetic Origin', destination: 'Synthetic Destination', name: 'Synthetic Fixture',
  email: 'moving@example.test', phone: '0400000000', inventory: 'Fixture inventory only.',
  movingDate: '2030-02-01',
};

test('server computes the moving minimum, one call-out and GST and rejects injected pricing', () => {
  for (const [pack, minimum] of [['small', 57200], ['large2', 66000], ['large3', 78320]]) {
    const { lead } = validateMovingLead({ ...sample, package: pack });
    assert.equal(lead.estimate.requestedHours, 1);
    assert.equal(lead.estimate.billedHours, 3);
    assert.equal(lead.estimate.total.inc, minimum);
    assert.equal(lead.estimate.total.inc, lead.estimate.moving.inc + lead.estimate.callOut.inc);
    assert.equal(lead.estimate.total.gst, lead.estimate.moving.gst + lead.estimate.callOut.gst);
  }
  assert.deepEqual(validateMovingLead({ ...sample, price: 1 }), { field: 'enquiry' });
});

test('scope eligibility and short consent/contact limits are checked without discarding inventory', () => {
  for (const scope of ['office', 'interstate']) {
    assert.deepEqual(validateMovingLead({ ...sample, scope }), { field: 'package' });
    const { lead } = validateMovingLead({ ...sample, scope, package: 'large2', inventoryItem: ['sofa', 'boxes'] });
    assert.equal(lead.inventory, sample.inventory);
    assert.deepEqual(lead.inventoryItem, ['boxes', 'sofa']);
  }
  for (const [key, value] of [['consent', 'no'], ['email', 'moving@example.com'], ['movingDate', '2030-02-30'],
    ['minutes', '1441'], ['pickup', ''], ['inventoryItem', ['boxes', 'boxes']]]) {
    assert.deepEqual(validateMovingLead({ ...sample, [key]: value }), { field: key });
  }
  const noInventory = { ...sample };
  delete noInventory.inventory;
  assert.deepEqual(validateMovingLead({ ...noInventory, inventory: ' ', inventoryItem: [] }), validateMovingLead(noInventory));
});

function request({ wantJson = true, browserOrigin = origin, host = '127.0.0.1:4616', body } = {}) {
  return new Request('http://localhost:4616/api/moving-enquiry/', {
    method: 'POST',
    headers: { origin: browserOrigin, host, 'content-type': 'application/x-www-form-urlencoded',
      accept: wantJson ? 'application/json' : 'text/html' },
    body: body ?? new URLSearchParams(sample),
  });
}

test('moving endpoint is closed without an explicit disposable local DB and pins wire origin', async () => {
  assert.equal(createLocalMovingDatabase({}), null);
  assert.equal(createLocalMovingDatabase({ ZQ_MOVING_LOCAL_DB: 'postgres://example.invalid/production' }), null);
  assert.equal(createLocalMovingDatabase({ ZQ_MOVING_LOCAL_DB: 'zq_moving_rehearsal_abcdeabcde12', VERCEL: '1' }), null);
  const handler = createMovingLocalPost(() => null);
  assert.equal((await handler(request())).status, 503);
  assert.equal((await handler(request({ browserOrigin: 'http://localhost:4616' }))).status, 403);
  assert.equal((await handler(request({ host: 'localhost:4616' }))).status, 403);
});

test('native and JSON responses expose only a local receipt, with ambiguous writes reported pending', async () => {
  const handler = createMovingLocalPost(() => ({
    async admit(lead) {
      assert.deepEqual(lead.inventoryItem, ['boxes', 'sofa']);
      assert.equal(lead.estimate.total.inc, 57200);
      return 'accepted';
    },
  }));
  const body = new URLSearchParams(sample).toString() + '&inventoryItem=sofa&inventoryItem=boxes';
  const enhanced = await handler(request({ body }));
  assert.equal(enhanced.status, 201);
  assert.deepEqual(await enhanced.json(), { status: 'accepted', submissionId: sample.submissionId });
  const native = await handler(request({ body, wantJson: false }));
  assert.equal(native.status, 303);
  assert.equal(native.headers.get('location'), '/contact-us/?moveResult=accepted&submissionId=' + sample.submissionId);
  const pending = await createMovingLocalPost(() => ({ admit() { throw new Error('test error'); } }))(request());
  assert.deepEqual(await pending.json(), { status: 'pending', submissionId: sample.submissionId });
});
