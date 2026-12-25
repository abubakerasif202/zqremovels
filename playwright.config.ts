import { defineConfig } from '@playwright/test';
import { playwrightServer } from './tests/helpers/server';

const server = playwrightServer(__dirname);
export const defaultTestMatch = ['mobile-seo-visual.spec.ts', 'contact-page-visual.spec.ts', 'conversion-tracking.spec.ts', 'phase3-measurement.spec.ts', 'phase3b-privacy-csp.spec.ts', 'phase3c-returning-visitor-cache.spec.ts', 'stitch-functional.spec.ts', 'quote-overlay-layout.spec.ts', 'phase-17a-journey.spec.ts', 'phase-17c-checklist.spec.ts', 'phase18-resources.spec.ts', 'sticky-cta.spec.ts'];

export default defineConfig({
  testDir: './tests',
  testMatch: defaultTestMatch,
  timeout: 30 * 1000,
  expect: {
    timeout: 5000,
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    actionTimeout: 0,
    trace: 'on-first-retry',
    baseURL: server.origin,
  },
  projects: [
    { name: 'Mobile Chrome (320px)', use: { viewport: { width: 320, height: 740 } } },
    { name: 'Mobile Chrome (360px)', use: { viewport: { width: 360, height: 800 } } },
    { name: 'Desktop Chrome (1440px)', use: { viewport: { width: 1440, height: 900 } } },
    {
      name: 'Mobile Chrome (375px)',
      use: {
        viewport: { width: 375, height: 812 },
      },
    },
    {
      name: 'Mobile Chrome (390px)',
      use: {
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: 'Tablet Chrome (768px)',
      use: {
        viewport: { width: 768, height: 1024 },
      },
    },
    {
      name: 'Desktop Chrome (1366px)',
      use: {
        viewport: { width: 1366, height: 768 },
      },
    },
    {
      name: 'Desktop Chrome (1920px)',
      use: {
        viewport: { width: 1920, height: 1080 },
      },
    },
  ],
  webServer: server.webServer,
});
