import { expect, test, type Page } from '@playwright/test';
import { createLocalClearanceDatabase } from '../lib/clearance-postgres-local.mjs';

async function fillFixture(page: Page, service: string) {
  await page.setViewportSize({ width: 375, height: 820 });
  await page.goto('/get-clearance-quote/?service=' + service);
  await expect(page.getByLabel('Clearance type')).toHaveValue(service);
  await page.getByLabel('Approximate property size').selectOption('item-or-room');
  await page.getByLabel('Property suburb').fill('Norwood');
  await page.getByLabel('Brief description').fill('Synthetic fixture: one chair.');
  await page.getByLabel('Full name').fill('Synthetic Fixture');
  await page.getByLabel('Phone number').fill('0400000000');
  await page.getByLabel('Email address').fill('intake@example.test');
  await page.getByRole('checkbox').check();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const key = await page.locator('form input[name=submissionId]').getAttribute('value');
  if (!key) throw new Error('Expected a per-request submission reference.');
  return key;
}

const blocked = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page, context, baseURL }) => {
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

async function assertPersisted(key: string) {
  const database = createLocalClearanceDatabase();
  if (!database) throw new Error('Expected the isolated clearance fixture adapter.');
  expect(await database.hasAccepted(key)).toBe(true);
  const deliveries = [];
  for (let attempt = 0; attempt < 25 && deliveries.length < 2; attempt++) {
    const result = await database.drainOneMock();
    if (result.status === 'idle') break;
    if (result.submissionId === key) deliveries.push(result);
  }
  expect(deliveries.map(({ kind }) => kind).sort()).toEqual(['customer-acknowledgement', 'staff-notification']);
  expect(deliveries.map(({ status }) => status)).toEqual(['delivered', 'delivered']);
  expect(new Set(deliveries.map(({ idempotencyKey }) => idempotencyKey)).size).toBe(2);
}

async function submitAndInspect(page: Page) {
  const submission = page.waitForResponse((response) => response.url().endsWith('/api/clearance-intake/') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Submit synthetic enquiry' }).click();
  const response = await submission;
  expect((await response.request().allHeaders()).origin).toBe('http://127.0.0.1:4616');
  return response;
}

test('native no-JavaScript clearance submission shows a verified local receipt', async ({ page }) => {
  const key = await fillFixture(page, 'partial');
  const response = await submitAndInspect(page);
  expect(response.status()).toBe(303);
  await expect(page).toHaveURL(/result=accepted/);
  await expect(page.getByRole('status')).toContainText('Synthetic enquiry saved');
  await assertPersisted(key);
});

test.describe('enhanced clearance', () => {
  test.use({ javaScriptEnabled: true });
  test('enhanced submission confirms a durable result without navigation', async ({ page }) => {
    const key = await fillFixture(page, 'full');
    // Wait for the actual enhanced-submit binding, not a sleep or a fake receipt.
    await expect(page.locator('form[data-enhanced]')).toHaveAttribute('data-enhanced', 'true');
    const response = await submitAndInspect(page);
    expect(await response.json()).toMatchObject({ status: 'accepted' });
    await expect(page.getByRole('status')).toContainText('Synthetic enquiry saved');
    await expect(page).toHaveURL(/service=full$/);
    await assertPersisted(key);
  });
});
