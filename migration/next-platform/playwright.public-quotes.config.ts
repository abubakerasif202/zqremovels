import { defineConfig } from '@playwright/test';
import baseline from './playwright.config';

export default defineConfig({
  ...baseline,
  testMatch: '**/*-public.fixture.ts',
  webServer: {
    ...baseline.webServer,
    command: 'npm run start',
    url: 'http://127.0.0.1:4616',
    reuseExistingServer: false,
    env: {
      NEXT_TELEMETRY_DISABLED: '1',
      ZQ_PUBLIC_QUOTE_MOCK: '1',
      ZQ_MOVING_LOCAL_DB: '',
      ZQ_CLEARANCE_LOCAL_DB: '',
    },
  },
});
