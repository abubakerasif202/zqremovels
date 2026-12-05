import { defineConfig, devices } from '@playwright/test';
import base, { defaultTestMatch } from './playwright.config';
import { playwrightServer } from './tests/helpers/server';

const server = playwrightServer(__dirname, { https: true });
const viewports = [[320, 740], [360, 800], [375, 812], [390, 844], [430, 932],
  [768, 1024], [1024, 768], [1366, 768], [1440, 900], [1920, 1080]];
const engines = [
  ['Chromium', 'Desktop Chrome'],
  ['Firefox', 'Desktop Firefox'],
  ['WebKit', 'Desktop Safari'],
] as const;

export default defineConfig({
  ...base,
  testMatch: [...defaultTestMatch, 'cross-browser.spec.ts'],
  reporter: [['html', { open: 'never' }], ['list']],
  use: { ...base.use, baseURL: server.origin, ignoreHTTPSErrors: true },
  webServer: server.webServer,
  projects: engines.flatMap(([engine, device]) => viewports.map(([width, height]) => ({
    name: `${engine} (${width}px)`,
    use: {
      ...devices[device],
      viewport: { width, height },
      hasTouch: width <= 768,
      // Firefox does not support Playwright mobile emulation. The tests still
      // run touch interactions and responsive widths in that engine.
      ...(engine !== 'Firefox' && width <= 430 ? { isMobile: true } : {}),
    },
  }))),
});
