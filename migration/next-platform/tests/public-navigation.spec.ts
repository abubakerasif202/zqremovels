import { expect, test } from '@playwright/test';

test('public navigation groups work with native keyboard and no scripts', async ({ context, page, baseURL }) => {
  if (!baseURL) throw new Error('Expected a loopback Playwright base URL.');
  const origin = new URL(baseURL).origin;
  const external: string[] = [];
  await context.route('**/*', async (route) => {
    const requestOrigin = new URL(route.request().url()).origin;
    if (requestOrigin === origin) return route.continue();
    external.push(requestOrigin);
    return route.abort();
  });

  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 860 });
    await page.goto('/');
    if (width < 1100) {
      const mobile = page.locator('.mobile-navigation > summary');
      await expect(mobile).toBeVisible();
      await mobile.focus();
      await page.keyboard.press('Enter');
    }
    const menu = page.getByRole('navigation', { name: 'Main navigation' });
    const group = menu.locator('details').filter({ hasText: 'Moving services' });
    const toggle = group.locator('summary');
    const movingLink = menu.getByRole('link', { name: 'House removals' });
    await expect(movingLink).toBeHidden();
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(movingLink).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const [arrival] = await Promise.all([
      page.waitForResponse((response) => response.url() === origin + '/house-removals-adelaide/' && response.request().isNavigationRequest()),
      movingLink.click(),
    ]);
    expect(arrival.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  expect(external).toEqual([]);
});
