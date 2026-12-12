import { expect, test, type Page } from '@playwright/test';

const submitPath = '/_zq-test/web3forms/';
const unexpected = new WeakMap<Page, string[]>();

async function fillMoving(page: Page, withEstimate = true, email = 'moving@example.test') {
  const estimate = withEstimate ? '?package=large2&minutes=120&inventoryItem=boxes' : '';
  await page.goto('/contact-us/' + estimate + '#quote-form');
  await expect(page.locator('#quote-form')).toHaveAttribute('action', submitPath);
  await page.getByLabel('Primary service').selectOption('house-removal');
  await page.getByLabel('Property style').selectOption('house');
  await page.locator('#quote-form select[name="packing_required"]').selectOption('no-packing-needed');
  await page.getByLabel('Pickup suburb').fill('Norwood');
  await page.getByLabel('Delivery suburb').fill('Adelaide');
  await page.getByLabel('Approximate move volume').selectOption('2-bedroom');
  await page.getByLabel('Pickup access').selectOption('stairs');
  await page.getByLabel('Delivery access').selectOption('ground-level');
  await page.getByLabel('Full name').fill('Synthetic Fixture');
  await page.getByLabel('Phone number').fill('0400000000');
  await page.getByLabel('Email address').fill(email);
  await expect(page.getByRole('checkbox', { name: /I agree/ })).toHaveAttribute('required', '');
  await page.getByRole('checkbox', { name: /I agree/ }).check();
}

test.beforeEach(async ({ context, page, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== '127.0.0.1') throw new Error('A loopback fixture is required.');
  const origin = new URL(baseURL).origin;
  const external: string[] = [];
  unexpected.set(page, external);
  await context.route('**/*', route => {
    const target = new URL(route.request().url()).origin;
    if (target === origin) return route.continue();
    external.push(target);
    return route.abort();
  });
});

test.afterEach(async ({ page }) => { expect(unexpected.get(page)).toEqual([]); });

test.describe('native moving quote', () => {
  test.use({ javaScriptEnabled: false });

  test('submits the original moving fields plus estimate transfer and follows provider confirmation', async ({ page }) => {
    await fillMoving(page);
    const [response] = await Promise.all([
      page.waitForResponse((response) => new URL(response.url()).pathname === submitPath
        && response.request().method() === 'POST'),
      page.getByRole('button', { name: 'Request a moving quote' }).click(),
    ]);
    expect(response.status()).toBe(303);
    await expect(page).toHaveURL(/\/thank-you\/$/);
    const payload = new URLSearchParams(response.request().postData() ?? '');
    expect(Object.fromEntries(payload)).toMatchObject({
      subject: 'Quote request - ZQ Removals', redirect: '/thank-you/', pickup_suburb: 'Norwood',
      dropoff_suburb: 'Adelaide', move_scope: 'house-removal', pickup_access: 'stairs',
      inventoryItem: 'boxes', package: 'large2', minutes: '120', consent: 'yes',
    });
  });
});

test.describe('enhanced moving quote', () => {
  test.use({ javaScriptEnabled: true });

  test('does not confirm a malformed success response, then confirms the accepted retry', async ({ page }) => {
    let requests = 0;
    await page.route('**' + submitPath, async route => {
      const payload = route.request().postDataJSON();
      expect(payload).toMatchObject({ subject: 'Quote request - ZQ Removals', email: 'moving@example.test', consent: 'yes', package: '', minutes: '' });
      expect(payload).not.toHaveProperty('redirect');
      await route.fulfill({ status: 200, json: ++requests === 2 ? { success: true } : {} });
    });
    await fillMoving(page, false);
    await expect(page.locator('#quote-form')).toHaveAttribute('data-enhanced', 'true');
    const submit = page.getByRole('button', { name: 'Request a moving quote' });
    await submit.click();
    await expect(page.locator('#quote-form [role=status]')).toContainText('could not confirm receipt');
    await expect(page.getByLabel('Email address')).toHaveValue('moving@example.test');
    await submit.click();
    await expect(page).toHaveURL(/\/thank-you\/$/);
    expect(requests).toBe(2);
  });
});
