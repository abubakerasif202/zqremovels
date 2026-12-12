import { expect, test as base } from '@playwright/test';

const origin = 'http://127.0.0.1:4616';
const prices = '/removalists-adelaide-prices/';

const test = base.extend<{ blockExternal: void }>({
  blockExternal: [async ({ context }, use) => {
    const unexpected: string[] = [];
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      unexpected.push(url.origin);
      return route.abort();
    });
    await use();
    expect(unexpected).toEqual([]);
  }, { auto: true }],
});

test('local-only routes and native price estimator work with scripts disabled', async ({ page, request }) => {

  const home = await page.goto('/');
  expect(home?.status()).toBe(200);
  expect(home?.headers()['x-robots-tag']).toBe('noindex, nofollow');
  expect(home?.headers()['content-security-policy']).toContain("form-action 'self'");
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Professional Removalists & House Clearance in Adelaide');
  await expect(page.getByRole('link', { name: 'Get a House Clearance Quote' })).toHaveAttribute('href', '/get-clearance-quote/');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://zqremovalsadelaide.com.au/');
  await page.getByRole('link', { name: 'View moving prices and estimate' }).click();

  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `https://zqremovalsadelaide.com.au${prices}`);
  await page.getByLabel('Moving package').selectOption('large3');
  await page.getByLabel('Estimated moving time (minutes)').fill('300');
  await page.getByRole('button', { name: 'Calculate estimate' }).click();
  await expect(page.getByRole('heading', { name: '$1,174.80 including GST' })).toBeVisible();

  await page.goto(`${prices}?package=large3&minutes=240&price=1`);
  await expect(page.getByRole('heading', { name: '$979 including GST' })).toBeVisible();
  await page.goto(`${prices}?package=small&package=large2&minutes=240`);
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('heading', { name: /including GST/ })).toHaveCount(0);

  const robots = await request.get('/robots.txt', { maxRedirects: 0 });
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain('Disallow: /');
  expect((await request.get('/book/', { maxRedirects: 0 })).status()).toBe(404);
  expect((await request.post('/api/clearance-enquiry/', { maxRedirects: 0 })).status()).toBe(404);
});

test('navigation and pricing are usable across the requested viewport widths', async ({ page, browserName }) => {
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', prices]) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${route} at ${width}px`).toBeLessThanOrEqual(width);
      const skipLink = page.getByRole('link', { name: 'Skip to content' });
      // Windows WebKit does not include plain links in its default Tab traversal.
      if (browserName === 'webkit' && process.platform === 'win32') await skipLink.focus();
      else await page.keyboard.press('Tab');
      await expect(skipLink).toBeFocused();
      await expect(skipLink).toBeInViewport();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#main$/);
    }
  }
});

test('the flagship keeps separate enquiries and transfers a native moving estimate', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Get a Moving Quote' })).toHaveAttribute('href', '/contact-us/#quote-form');
  await expect(page.getByRole('link', { name: 'Get a House Clearance Quote' })).toHaveAttribute('href', '/get-clearance-quote/');
  await expect(page.getByRole('heading', { name: 'Clear a room, a garage or a whole property' })).toBeVisible();
  const estimator = page.getByRole('form', { name: 'Estimate moving cost' });
  await estimator.getByLabel('Moving package').selectOption('large2');
  await estimator.getByLabel('Estimated moving time (minutes)').fill('60');
  await estimator.getByRole('button', { name: 'Calculate estimate' }).click();
  await expect(page).toHaveURL(/removalists-adelaide-prices\/?\?package=large2&minutes=60#estimate$/);
  await expect(page.getByRole('heading', { name: '$660 including GST' })).toBeVisible();
});

test('the flagship links every moving and clearance service', async ({ page }) => {
  await page.goto('/');
  const hrefs = [
    'house-removals-adelaide', 'apartment-removalists-adelaide', 'office-removals-adelaide', 'interstate-removals-adelaide',
    'furniture-removalists-adelaide', 'packing-services-adelaide',
    'deceased-estate-clearance-adelaide', 'downsizing-services-adelaide', 'furniture-disposal-adelaide',
    'garage-clearance-adelaide', 'rental-property-clearance-adelaide', 'commercial-clearance-adelaide',
    'rubbish-removal-adelaide', 'pre-sale-property-clearance-adelaide', 'house-clearance-prices-adelaide',
  ];
  for (const slug of hrefs) await expect(page.locator(`main a[href="/${slug}/"]`).first()).toBeVisible();
});

test('scrolling drives the decorative truck, and reduced motion parks it', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Scroll-driven timelines are verified in Chromium; others play the load animation.');
  await page.setViewportSize({ width: 1280, height: 720 });
  const truckLeftAt = async (fromTop: number) => {
    await page.locator('svg[class*="truck"]').evaluate((truck, offset) => {
      const road = truck.parentElement!;
      scrollTo({ top: road.getBoundingClientRect().top + scrollY - offset, behavior: 'instant' });
    }, fromTop);
    await page.waitForTimeout(100);
    return (await page.locator('svg[class*="truck"]').boundingBox())!.x;
  };
  await page.goto('/');
  expect(await truckLeftAt(150) - await truckLeftAt(550)).toBeGreaterThan(100);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await truckLeftAt(150)).toBeCloseTo(await truckLeftAt(550), 0);
});
