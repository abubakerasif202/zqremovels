import path from 'node:path';
import { defineConfig } from '@playwright/test';
import { playwrightServer } from './helpers/server';

const server = playwrightServer(path.resolve(__dirname, '..'), { defaultPort: 3117, clearanceReview: true });

export default defineConfig({
  testDir: '.',
  testMatch: 'clearance-preview.spec.ts',
  reporter: 'list',
  use: { baseURL: server.origin, contextOptions: { reducedMotion: 'reduce' } },
  projects: [
    { name: 'chromium-1280', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'chromium-1920', use: { viewport: { width: 1920, height: 1080 } } },
    { name: 'chromium-320', use: { browserName: 'chromium', viewport: { width: 320, height: 740 } } },
    { name: 'chromium-375', use: { browserName: 'chromium', viewport: { width: 375, height: 812 } } },
    { name: 'chromium-tablet', use: { browserName: 'chromium', viewport: { width: 768, height: 1024 } } },
    { name: 'chromium-desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'webkit-mobile', use: { browserName: 'webkit', viewport: { width: 390, height: 844 } } },
    { name: 'firefox-desktop', use: { browserName: 'firefox', viewport: { width: 1366, height: 768 } } },
  ],
  webServer: server.webServer,
});
