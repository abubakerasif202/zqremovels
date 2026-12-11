import { expect, test } from '@playwright/test';

test('legacy clearance alias preserves its direct permanent redirect', async ({ request }) => {
  for (const method of ['GET', 'HEAD']) {
    for (const alias of ['/house-clearance-adelaide', '/house-clearance-adelaide/', '/house-clearance-adelaide/index.html']) {
      const response = await request.fetch(alias + '?source=fixture&source=second', { method, maxRedirects: 0 });
      expect(response.status(), alias).toBe(301);
      expect(response.headers().location).toBe('/property-clearance-adelaide/?source=fixture&source=second');
    }
  }
  const unslashed = await request.get('/property-clearance-adelaide?source=fixture', { maxRedirects: 0 });
  expect(unslashed.status()).toBe(308);
  expect(unslashed.headers().location).toBe('/property-clearance-adelaide/?source=fixture');
  const canonical = await request.get('/property-clearance-adelaide/', { maxRedirects: 0 });
  expect(canonical.status()).toBe(200);
  const asset = await request.get('/robots.txt/', { maxRedirects: 0 });
  expect(asset.status()).toBe(308);
  expect(asset.headers().location).toBe('/robots.txt');
});

test('clearance walkthrough is visible without scripts and cannot submit', async ({ context, page, baseURL }) => {
  const external: string[] = [];
  await context.route('**/*', (route) => {
    const origin = new URL(route.request().url()).origin;
    if (baseURL && origin === new URL(baseURL).origin) return route.continue();
    external.push(origin);
    return route.abort();
  });
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto('/property-clearance-adelaide/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('House Clearance Adelaide');
  await page.getByRole('link', { name: 'Preview a partial clearance enquiry' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Request a clearance assessment');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  await expect(page.getByLabel('Clearance type')).toHaveValue('partial');
  await expect(page.getByLabel('Property suburb')).toBeDisabled();
  await expect(page.getByLabel('Email address')).toBeDisabled();
  await expect(page.locator('form')).toHaveCount(0);
  const layout = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    overflow: [...document.querySelectorAll('*')]
      .filter((element) => element.clientWidth > 0 && (element.getBoundingClientRect().right > 320 || element.scrollWidth > element.clientWidth))
      .map((element) => [element.tagName, element.className, element.scrollWidth, element.clientWidth, element.getBoundingClientRect().right].join(':')),
  }));
  expect(layout.width, layout.overflow.join(', ')).toBeLessThanOrEqual(320);
  await page.goto('/get-clearance-quote/?service=partial&service=full');
  await expect(page.getByLabel('Clearance type')).toHaveValue('');
  expect(external).toEqual([]);
});

test.describe('clearance with delayed scripts', () => {
  test.use({ javaScriptEnabled: true });

  test('the initial walkthrough does not shift when deferred scripts arrive', async ({ context, page, baseURL }) => {
    const external: string[] = [];
    let releaseScripts!: () => void;
    const scriptsReleased = new Promise<void>((resolve) => { releaseScripts = resolve; });
    let scriptsDelayed = 0;
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (!baseURL || url.origin !== new URL(baseURL).origin) {
        external.push(url.origin);
        await route.abort();
        return;
      }
      if (route.request().resourceType() === 'script') {
        scriptsDelayed++;
        await scriptsReleased;
      }
      await route.continue();
    });
    try {
      await page.setViewportSize({ width: 375, height: 820 });
      await page.goto('/get-clearance-quote/?service=partial', { waitUntil: 'commit' });
      const brief = page.getByRole('region', { name: 'Your clearance brief' });
      await expect(brief).toBeVisible();
      await expect(page.getByLabel('Clearance type')).toHaveValue('partial');
      await expect.poll(() => scriptsDelayed).toBeGreaterThan(0);
      const before = await brief.boundingBox();
      expect(before).not.toBeNull();
      releaseScripts();
      await page.waitForLoadState('load');
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      const after = await brief.boundingBox();
      expect(after).not.toBeNull();
      if (!before || !after) throw new Error('Clearance brief was not measurable');
      expect(Math.abs(before.y - after.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(before.height - after.height)).toBeLessThanOrEqual(1);
      expect(external).toEqual([]);
    } finally {
      releaseScripts();
    }
  });
});
