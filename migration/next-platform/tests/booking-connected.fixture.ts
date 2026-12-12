import { expect, test } from '@playwright/test';

const origin = 'http://127.0.0.1:4616';

function futureAdelaideSlot(browserName: string) {
  const date = new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Adelaide', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const parts = Object.fromEntries(date.formatToParts(Date.now() + (2 + ['chromium', 'firefox', 'webkit'].indexOf(browserName)) * 24 * 60 * 60 * 1000).map(({ type, value }) => [type, value]));
  return parts.year + '-' + parts.month + '-' + parts.day + 'T10:30';
}

test('synthetic slot is held, confirmed and cancelled without leaking its reference', async ({ page, context, request, browserName }) => {
  const external: string[] = [];
  await context.route('**/*', async (route) => {
    const destination = new URL(route.request().url()).origin;
    if (destination === origin) return route.continue();
    external.push(destination);
    return route.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const localStart = futureAdelaideSlot(browserName);
  const booking = await page.goto('/book/');
  expect(booking?.status()).toBe(200);
  expect(booking?.headers()['x-robots-tag']).toContain('noindex');
  await expect(page.getByRole('heading', { name: 'Moving booking rehearsal' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByLabel('Moving package').selectOption('small');
  await page.getByLabel('Adelaide start').fill(localStart);
  await page.getByLabel('Estimated moving time (minutes)').fill('60');
  await page.getByRole('button', { name: 'Check and hold synthetic slot' }).click();
  await expect(page.getByRole('status')).toContainText('Synthetic resource held');
  await expect(page.getByText('$572 including GST')).toBeVisible();
  const conflicting = await request.post('/api/booking/', {
    maxRedirects: 0, headers: { Origin: origin },
    data: { action: 'hold', localStart, package: 'small', minutes: '60' },
  });
  try {
    expect(conflicting.status()).toBe(409);
    expect(await conflicting.json()).toMatchObject({ status: 'conflict' });
  } finally { await conflicting.dispose(); }

  await page.getByRole('button', { name: 'Confirm synthetic booking' }).click();
  await expect(page.getByRole('status')).toContainText('Synthetic booking confirmed');
  await expect(page).toHaveURL(origin + '/book/');
  expect(await page.locator('main').innerHTML()).not.toMatch(/[a-f0-9]{64}/);
  await page.getByRole('button', { name: 'Cancel synthetic booking' }).click();
  await expect(page.getByRole('status')).toHaveText('Synthetic booking cancelled.');
  await expect(page.getByRole('heading', { name: '1. Select a synthetic slot' })).toBeVisible();
  expect(external).toEqual([]);
});

test.describe('booking rehearsal without scripts', () => {
  test.use({ javaScriptEnabled: false });
  test('the JSON-only booking form cannot submit before activation', async ({ page }) => {
    await page.goto('/book/');
    await expect(page.getByText('JavaScript is required for this local rehearsal.', { exact: false })).toBeVisible();
    await expect(page.getByLabel('Adelaide start')).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Check and hold synthetic slot' })).toBeDisabled();
  });
});
