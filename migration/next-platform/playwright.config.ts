import { defineConfig, devices } from '@playwright/test';

const localOrigin = 'http://127.0.0.1:4616';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  reporter: 'list',
  workers: 2,
  use: { baseURL: localOrigin, javaScriptEnabled: false, serviceWorkers: 'block' },
  projects: [
    { name: 'Chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'Firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'WebKit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: 'npm run start',
    url: localOrigin,
    reuseExistingServer: false,
    env: { NEXT_TELEMETRY_DISABLED: '1' },
    timeout: 30_000,
  },
});
