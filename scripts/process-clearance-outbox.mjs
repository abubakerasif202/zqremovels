import { approvedClearanceRelease } from '../lib/clearance/activation.server.mjs';
import { runOutbox } from '../lib/clearance/outbox.server.mjs';
import { clearanceProviderSettings, createClearanceProvider } from '../lib/clearance/provider.server.mjs';

try {
  const { durableAdmission, customerMail, staffMail } = approvedClearanceRelease;
  const settings = clearanceProviderSettings(process.env);
  if (![durableAdmission, customerMail, staffMail].every(proof => proof === true) || !settings) {
    throw new Error('The clearance provider and mail destinations require a reviewed binding.');
  }
  const provider = createClearanceProvider(settings);
  const [command, reference, ...extra] = process.argv.slice(2);
  if (!command) {
    const result = await runOutbox({ provider, heartbeatUrl: (process.env.ZQ_CLEARANCE_HEARTBEAT_URL || '').trim() });
    console.log(JSON.stringify({ status: result.status, ...result.counts }));
    if (['failed', 'attention'].includes(result.status) || result.counts?.retrying) process.exitCode = 1;
  } else if (command === '--lookup' && reference && !extra.length) {
    const result = await provider.lookup(reference);
    if (result) console.log(JSON.stringify(result, null, 2));
    else {
      console.error('Enquiry reference not found.');
      process.exitCode = 1;
    }
  } else {
    console.error('Usage: node scripts/process-clearance-outbox.mjs [--lookup <reference>]');
    process.exitCode = 1;
  }
} catch {
  console.error('Clearance outbox or lookup could not complete. Check the approved binding and provider status.');
  process.exitCode = 1;
}
