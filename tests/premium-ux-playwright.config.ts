import path from 'node:path';
import { defineConfig } from '@playwright/test';

const port = Number(process.env.ZQ_UX_TEST_PORT || 3128);

export default defineConfig({
  testDir: '.',
  testMatch: 'premium-ux.spec.ts',
  timeout: 45_000,
  fullyParallel: true,
  workers: 4,
  use: { baseURL: `http://127.0.0.1:${port}`, contextOptions: { reducedMotion: 'reduce' } },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    cwd: path.resolve(__dirname, '..'),
    command: 'node scripts/serve-site.mjs --clearance-review',
    url: `http://127.0.0.1:${port}/property-clearance-adelaide/`,
    env: { PORT: String(port) },
  },
});
