import { expect, test, type Page } from '@playwright/test';
import { createLocalMovingDatabase } from '../lib/moving-postgres-local.mjs';

const blocked = new WeakMap<Page, string[]>();
test.beforeEach(async ({ context, page, baseURL }) => {
  const external: string[] = [];
  blocked.set(page, external);
  await context.route('**/*', (route) => {
    const actual = new URL(route.request().url()).origin;
    if (baseURL && actual === new URL(baseURL).origin) return route.continue();
    external.push(actual);
    return route.abort();
  });
});
test.afterEach(async ({ page }) => { expect(blocked.get(page)).toEqual([]); });

async function startFromEstimate(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/removalists-adelaide-prices/?package=small&minutes=90&inventoryItem=boxes');
  await page.getByRole('link', { name: 'Continue to moving quote' }).click();
  await expect(page.getByLabel('Truck package')).toHaveValue('small');
  await expect(page.getByLabel('Estimated moving time (minutes)')).toHaveValue('90');
  await expect(page.getByRole('checkbox', { name: 'Boxes', exact: true })).toBeChecked();
  await expect(page.getByRole('heading', { name: '$572 including GST' })).toBeVisible();
}

async function fill(page: Page) {
  await page.getByLabel('Pickup address').fill('12 Synthetic Street, Adelaide SA 5000');
  await page.getByLabel('Delivery address').fill('34 Fixture Lane, Norwood SA 5067');
  await page.getByLabel('Approximate property size').selectOption('1-bedroom');
  await page.getByLabel('Stairs and lift access').selectOption('stairs');
  await page.getByLabel('Full name').fill('Moving Fixture');
  await page.getByLabel('Phone number').fill('0400000000');
  await page.getByLabel('Email address').fill('moving@example.test');
  await page.getByRole('checkbox', { name: /I consent/ }).check();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const key = await page.locator('form input[name=submissionId]').getAttribute('value');
  if (!key) throw new Error('Expected a per-request submission reference.');
  return key;
}

async function assertPersisted(key: string) {
  const database = createLocalMovingDatabase();
  if (!database) throw new Error('Expected the isolated moving fixture adapter.');
  expect(await database.hasAccepted(key)).toBe(true);
  const delivered = new Set<string>();
  for (let attempt = 0; attempt < 25 && delivered.size < 2; attempt++) {
    const result = await database.drainOneMock();
    if (result.status === 'idle') break;
    if (result.submissionId === key && result.status === 'delivered' && result.kind) delivered.add(result.kind);
  }
  expect([...delivered].sort()).toEqual(['customer-acknowledgement', 'staff-notification']);
}

test('native moving quote transfers price inputs and saves a durable synthetic enquiry', async ({ page }) => {
  await startFromEstimate(page);
  const key = await fill(page);
  const submitted = page.waitForResponse((r) => r.url().endsWith('/api/moving-enquiry/') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Submit synthetic moving enquiry' }).click();
  const response = await submitted;
  expect(response.status()).toBe(303);
  expect((await response.request().allHeaders()).origin).toBe('http://127.0.0.1:4616');
  await expect(page.getByRole('status')).toContainText('Synthetic moving enquiry saved.');
  await assertPersisted(key);
});

test.describe('enhanced moving quote', () => {
  test.use({ javaScriptEnabled: true });
  test('changing to an ineligible scope clears small truck but keeps inventory and submits a verified estimate', async ({ page }) => {
    await startFromEstimate(page);
    await expect(page.locator('form[data-enhanced=true]')).toBeVisible();
    await page.getByLabel('Inventory details (optional)').fill('Two synthetic boxes and one desk');
    await page.getByLabel('Move type').selectOption('office');
    await expect(page.locator('select[name=package] option[value=small]')).toHaveCount(0);
    await expect(page.getByLabel('Truck package')).toHaveValue('');
    await expect(page.getByLabel('Inventory details (optional)')).toHaveValue('Two synthetic boxes and one desk');
    await expect(page.getByRole('checkbox', { name: 'Boxes', exact: true })).toBeChecked();
    await page.getByLabel('Truck package').selectOption('large2');
    await expect(page.getByRole('heading', { name: '$660 including GST' })).toBeVisible();

    const key = await fill(page);
    const submitted = page.waitForResponse((r) => r.url().endsWith('/api/moving-enquiry/') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Submit synthetic moving enquiry' }).click();
    const response = await submitted;
    expect(response.status()).toBe(201);
    const posted = new URLSearchParams(response.request().postData() ?? '');
    expect(posted.get('scope')).toBe('office');
    expect(posted.get('package')).toBe('large2');
    expect(posted.getAll('inventoryItem')).toEqual(['boxes']);
    expect(posted.get('inventory')).toBe('Two synthetic boxes and one desk');
    await expect(page.getByRole('status')).toContainText('Synthetic moving enquiry saved.');
    await assertPersisted(key);
  });
});
