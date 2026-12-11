import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createLocalMovingDatabase } from '../lib/moving-postgres-local.mjs';
import { validateMovingLead } from '../lib/moving-local-post.mjs';

const database = createLocalMovingDatabase();
if (!database) throw new Error('Explicit moving fixture database required.');
const sample = {
  submissionId: randomUUID(), consent: 'yes', scope: 'interstate', package: 'large2',
  minutes: '120', pickup: 'Synthetic Origin', destination: 'Synthetic Destination', propertySize: 'studio',
  access: 'lift', inventoryItem: ['boxes', 'sofa'], name: 'Synthetic Fixture',
  email: 'moving@example.test', phone: '0400000000',
};
const { lead } = validateMovingLead(sample);
const { lead: separate } = validateMovingLead({ ...sample, submissionId: randomUUID() });
const outcomes = await Promise.all([database.admit(lead), database.admit(lead), database.admit(separate)]);
assert.deepEqual(outcomes.sort(), ['accepted', 'accepted', 'duplicate']);
assert.equal(await database.admit({ ...lead, inventory: 'Different fixture content' }), 'conflict');
assert.equal(await database.hasAccepted(lead.submissionId), true);
assert.equal(await database.hasAccepted(separate.submissionId), true);
assert.equal(await database.hasAccepted(randomUUID()), false);
const original = new Set([lead.submissionId, separate.submissionId]);
const jobs = [];
for (let attempts = 0; attempts < 30; attempts++) {
  const job = await database.drainOneMock();
  if (job.status === 'idle') break;
  if (original.has(job.submissionId)) jobs.push(job);
}
assert.equal(jobs.length, 4);
assert.equal(new Set(jobs.map(({ idempotencyKey }) => idempotencyKey)).size, 4);
for (const id of original) {
  assert.deepEqual(jobs.filter(({ submissionId }) => submissionId === id).map(({ kind }) => kind).sort(),
    ['customer-acknowledgement', 'staff-notification']);
}
console.log('Moving fixture: concurrent admission, replay/conflict, durable boolean receipts and paired mock deliveries passed.');
