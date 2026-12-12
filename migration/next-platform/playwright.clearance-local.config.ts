import { defineConfig } from '@playwright/test';
import baseline from './playwright.config';

const database = process.env.ZQ_CLEARANCE_LOCAL_DB;
if (!/^zq_clearance_rehearsal_[0-9a-f]{12}$/.test(database ?? '')) {
  throw new Error('An explicit disposable loopback clearance database is required.');
}

export default defineConfig({
  ...baseline,
  testMatch: '**/clearance-connected.fixture.ts',
  workers: 1,
  webServer: {
    command: 'npm run start',
    url: 'http://127.0.0.1:4616',
    reuseExistingServer: false,
    env: { NEXT_TELEMETRY_DISABLED: '1', ZQ_CLEARANCE_LOCAL_DB: database! },
    timeout: 30_000,
  },
});
