import { createHash } from 'node:crypto';
import legacyEnquiry from '../../../api/clearance-enquiry.js';
import { createClearanceIntake } from '../../../lib/clearance/intake-adapters.server.mjs';

const fixtureOrigin = 'http://127.0.0.1:4616';

/**
 * In-process rehearsal only. No API route, environment lookup, storage service,
 * or delivery callback is exposed. Keeps only digests and notification counts.
 */
export function createLocalClearanceIntake() {
  const committed = new Map();
  const disabledDelivery = () => {
    throw new Error('Delivery is not available in the local clearance fixture.');
  };
  const intake = createClearanceIntake({
    notifyStaff: disabledDelivery,
    acknowledgeCustomer: disabledDelivery,
    store: {
      admit({ submissionId, lead, notifications }, { deadlineAtMs }) {
        if (Date.now() >= deadlineAtMs) return { submissionId, status: 'pending' };

        // The legacy handler yields a normalized lead with deterministic key
        // and item order. Match the canonical provider fingerprint exactly.
        const digest = createHash('sha256').update(JSON.stringify(lead)).digest('hex');
        const prior = committed.get(submissionId);
        if (prior) return { submissionId, status: prior.digest === digest ? 'duplicate' : 'conflict' };

        // Test double: no await between claim and commit. This is not a
        // distributed store, quota implementation, or durable outbox.
        committed.set(submissionId, { digest, notifications: notifications.length });
        return { submissionId, status: 'accepted' };
      },
    },
  });
  return {
    handle: legacyEnquiry.createHandler({ origin: fixtureOrigin, admit: intake.admit, requireCompact: true }),
    counts() {
      return {
        enquiries: committed.size,
        notifications: [...committed.values()].reduce((sum, row) => sum + row.notifications, 0),
      };
    },
  };
}
