import { expect, test } from '@playwright/test';

const apex = 'https://zqremovalsadelaide.com.au';
const loopback = 'http://127.0.0.1:4621';

test('production consent gates optional tags, honors changes, and leaves clearance untracked', async ({ page, context }) => {
  const tags: string[] = [];
  // No request is ever continued to the network. Use a local build and
  // synthetic Google responses, even though the browser sees canonical URLs.
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === 'GET' && url.origin === apex) {
      const response = await route.fetch({ url: loopback + url.pathname + url.search, maxRedirects: 0 });
      return route.fulfill({ response });
    }
    if (request.method() === 'GET' && url.origin === 'https://www.googletagmanager.com') {
      tags.push(url.pathname);
      return route.fulfill({ status: 200, contentType: 'text/javascript', body: '// test stub' });
    }
    return route.abort();
  });
  await page.goto('/');
  await expect(page.getByText('Local preview. No real enquiries, payments or bookings.', { exact: true })).toHaveCount(0);
  const banner = page.getByRole('region', { name: 'Privacy preferences' });
  const manage = page.getByRole('button', { name: 'Privacy choices' });
  const dataLayerConsent = () => page.evaluate(() => {
    const layer = (window as Window & { dataLayer?: [string, string, Record<string, string>][] }).dataLayer ?? [];
    const state = layer.filter((entry) => entry[0] === 'consent' && (entry[1] === 'default' || entry[1] === 'update'));
    const latest = state.at(-1);
    return latest ? { googleRecord: Object.prototype.toString.call(latest), ...latest[2] } : null;
  });
  await expect(banner).toBeVisible();
  expect(tags).toEqual([]);
  expect(await dataLayerConsent()).toMatchObject({
    googleRecord: '[object Arguments]', analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied',
  });
  await banner.getByRole('button', { name: 'Reject optional' }).click();
  await expect(banner).toBeHidden();
  await page.reload();
  await expect(manage).toBeVisible();
  expect(tags).toEqual([]);
  await manage.click();
  await banner.getByLabel('Analytics').check();
  await banner.getByRole('button', { name: 'Save preferences' }).click();
  await expect.poll(() => tags.filter((tag) => tag === '/gtm.js').length).toBe(1);
  expect(await dataLayerConsent()).toMatchObject({ analytics_storage: 'granted', ad_storage: 'denied' });
  await page.getByRole('link', { name: 'Get a House Clearance Quote', exact: true }).click();
  await expect(page).toHaveURL(/\/get-clearance-quote\/$/);
  await expect(banner).toBeHidden();
  await expect(manage).toBeHidden();
  expect(await dataLayerConsent()).toBeNull();
  expect(tags.filter((tag) => tag === '/gtm.js')).toHaveLength(1);

  await test.step('a direct visit to quote follow-up is not proof of submission', async () => {
    await page.goto('/thank-you/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Quote request follow-up');
    await expect(page.locator('main')).toContainText('If you successfully submitted a quote request');
    await expect(page.locator('main')).not.toContainText('Local preview only');
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /\bnoindex\b/);
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /after submitting a quote request/);
    await expect(manage).toBeVisible();
    const conversionEvents = await page.evaluate(() => {
      const layer = (window as Window & { dataLayer?: { event?: string }[] }).dataLayer ?? [];
      return layer.filter((entry) => entry?.event === 'zq_quote_submitted');
    });
    expect(conversionEvents).toEqual([]);
  });
});

test('production clearance pages offer real quote actions, never preview wording', async ({ page, context }) => {
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() !== 'GET' || url.origin !== apex) return route.abort();
    const response = await route.fetch({ url: loopback + url.pathname + url.search, maxRedirects: 0 });
    return route.fulfill({ response });
  });
  for (const path of ['/property-clearance-adelaide/', '/deceased-estate-clearance-adelaide/', '/rental-property-clearance-adelaide/']) {
    await page.goto(path);
    await expect(page.locator('main a[href^="/get-clearance-quote/"]').first()).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/preview (a|an|your|the)\b/i);
  }
});
