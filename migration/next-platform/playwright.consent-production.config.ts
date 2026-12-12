import { defineConfig, devices } from '@playwright/test';

const loopback = 'http://127.0.0.1:4621';

export default defineConfig({
  testDir: './tests',
  testMatch: 'consent-production.fixture.ts',
  reporter: 'list',
  workers: 2,
  use: { baseURL: 'https://zqremovalsadelaide.com.au', serviceWorkers: 'block' },
  projects: [
    { name: 'Chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'Firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'WebKit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: 'npx --no-install next start --hostname 127.0.0.1 --port 4621',
    url: loopback,
    reuseExistingServer: false,
    env: {
      NEXT_TELEMETRY_DISABLED: '1',
      VERCEL: '1',
      VERCEL_ENV: 'production',
      VERCEL_TARGET_ENV: 'production',
      ZQ_VERCEL_PRODUCTION: '1',
      ZQ_PUBLIC_QUOTES: '1',
      ZQ_LEGACY_APIS_ENABLED: '1',
      ZQ_WEB3FORMS_PUBLIC_KEY: 'aaaaaaaa-2222-4333-8444-cccccccccccc',
      GA_MEASUREMENT_ID: 'G-TEST000000',
    },
    timeout: 30_000,
  },
});
