/**
 * Builds reviewed injection points, not a live provider binding. The store
 * must atomically persist the normalized lead and outbox by submission ID,
 * reject mismatched replays and enforce quotas across all instances.
 * Use the handler's deadlineAtMs option to bound provider I/O; a deadline or
 * transport failure does not prove that a write did not commit.
 * Delivery providers must honor the stable idempotency key across retries.
 */
export function createClearanceIntake({ store, notifyStaff, acknowledgeCustomer }) {
  if (typeof store?.admit !== 'function') throw new TypeError('An atomic admission store is required.');
  for (const send of [notifyStaff, acknowledgeCustomer]) {
    if (send !== undefined && typeof send !== 'function') throw new TypeError('Invalid notification adapter.');
  }

  return {
    async admit(lead, options) {
      const { submissionId, email } = lead;
      const notifications = [];
      if (notifyStaff) notifications.push({ kind: 'staff', reference: submissionId });
      if (acknowledgeCustomer && email) notifications.push({ kind: 'customer', reference: submissionId, to: email });
      return store.admit({ submissionId, lead, notifications }, options);
    },
    async deliver(notification, options) {
      const { kind, reference } = notification;
      // A mail key is bound to its exact body. Bump the staff version whenever that text
      // changes, or a job half-sent by the previous release can never finish.
      const idempotencyKey = reference + ':' + kind + (kind === 'staff' ? ':2' : '');
      if (kind === 'staff' && notifyStaff) {
        return notifyStaff({
          idempotencyKey, reference, subject: 'New clearance enquiry ' + reference,
          text: [
            'A clearance enquiry has been received.',
            'Reference: ' + reference,
            '',
            'Staff follow-up:',
            '1. On your authorised computer, run: zq-clearance-lookup ' + reference,
            "2. Contact the customer using their preferred contact method and arrange the assessment. This enquiry is not a confirmed booking.",
            '3. Keep the lookup output private. Do not forward it or paste it into shared tools.',
          ].join('\n'),
        }, options);
      }
      if (kind === 'customer' && acknowledgeCustomer && notification.to) {
        return acknowledgeCustomer({
          idempotencyKey, to: notification.to, subject: 'Your ZQ Property Clearance enquiry',
          text: 'Your enquiry has been received. A fixed quotation will follow assessment. This enquiry is not a confirmed booking. Reference: ' + reference,
        }, options);
      }
      throw new Error('The clearance notification is not configured.');
    },
  };
}
