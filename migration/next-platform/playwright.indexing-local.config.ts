import { defineConfig } from '@playwright/test';
import base from './playwright.config';

const baseURL = 'http://127.0.0.1:4620';

export default defineConfig({
  ...base,
  metadata: { localIndexingFixture: true },
  testMatch: '**/public-route-parity.spec.ts',
  use: { ...base.use, baseURL },
  webServer: {
    command: 'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4620',
    url: baseURL,
    reuseExistingServer: false,
    env: { NEXT_TELEMETRY_DISABLED: '1', ZQ_LOCAL_INDEXING_FIXTURE: '1' },
    timeout: 30_000,
  },
});
