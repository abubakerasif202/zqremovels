import { expect, test } from '@playwright/test';

test('legacy clearance alias preserves its direct permanent redirect', async ({ request }) => {
  for (const method of ['GET', 'HEAD']) {
    const response = await request.fetch('/house-clearance-adelaide/?source=fixture', { method, maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe('/property-clearance-adelaide/?source=fixture');
  }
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
