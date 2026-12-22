import { expect, test } from '@playwright/test';
import { clearanceReleasePages } from '../../../site-src/data/clearance-pages.mjs';

const specialistSources = clearanceReleasePages(true).filter(({ output, robots }) =>
  output !== 'property-clearance-adelaide/index.html' && robots === 'index,follow');

test('specialist clearance routes keep their source metadata and offline assessment links', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('Expected a loopback Playwright base URL.');
  const origin = new URL(baseURL).origin;
  const external: string[] = [];
  await page.route((url) => url.origin !== origin, (route) => {
    external.push(route.request().url());
    return route.abort();
  });
  await page.setViewportSize({ width: 320, height: 800 });
  expect(specialistSources).toHaveLength(24);
  for (const source of specialistSources) {
    const route = new URL(source.canonical).pathname;
    const heading = /<h1>(.*?)<\/h1>/u.exec('contentHtml' in source ? source.contentHtml : '')?.[1];
    if (!heading) throw new Error('Missing source H1 at ' + route);
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);
    expect(response?.headers()['x-robots-tag']).toContain('noindex');
    await expect(page).toHaveTitle(source.title);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', source.canonical);
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', source.description);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(page.getByText('Preview a clearance enquiry').first()).toBeVisible();
    await expect(page.locator('main a[href^="/get-clearance-quote/"]').first()).toHaveAttribute('href', /^\/get-clearance-quote\/(\?service=[a-z-]+)?$/);
    expect(await page.locator('main details').count()).toBeGreaterThanOrEqual(2);
    await expect(page.locator('main form')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(320);
  }
  expect((await page.goto('/unapproved-clearance-fixture/'))?.status()).toBe(404);
  expect(external).toEqual([]);
});
