import { defineConfig } from '@playwright/test';
import { playwrightServer } from './tests/helpers/server';

// Phase 14H: one project; the spec itself iterates the eight required viewport widths.
const server = playwrightServer(__dirname, { defaultPort: 3014 });

export default defineConfig({
  testDir: './tests',
  testMatch: ['phase14-mobile-qa.spec.ts'],
  timeout: 120 * 1000,
  expect: { timeout: 5000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { actionTimeout: 0, baseURL: server.origin },
  projects: [{ name: 'phase14-viewport-matrix' }],
  webServer: server.webServer,
});
