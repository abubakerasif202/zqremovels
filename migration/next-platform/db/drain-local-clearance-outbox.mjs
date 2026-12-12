import { createLocalClearanceDatabase } from '../lib/clearance-postgres-local.mjs';

const adapter = createLocalClearanceDatabase();
if (!adapter) {
  console.error('No disposable clearance database explicitly configured.');
  process.exitCode = 1;
} else {
  const totals = { delivered: 0, retry: 0, failed: 0, stale: 0 };
  try {
    for (let jobs = 0; jobs < 25; jobs++) {
      const { status } = await adapter.drainOneMock();
      if (status === 'idle') break;
      totals[status]++;
    }
    console.log(JSON.stringify(totals));
  } catch {
    console.error('Local mock outbox could not be drained.');
    process.exitCode = 1;
  }
}
