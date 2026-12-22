import { expect, test, type Page } from '@playwright/test';

const WEB3FORMS = 'https://api.web3forms.com/submit';

async function setupMockedBrowser(page: Page, baseURL: string) {
  const origin = new URL(baseURL).origin;
  const submittedPayloads: Array<Record<string, unknown>> = [];
  const externalRequests: string[] = [];

  await page.route('**/*', async (route) => {
    const reqUrl = route.request().url();
    if (reqUrl === WEB3FORMS) {
      const body = route.request().postData() || '{}';
      try {
        submittedPayloads.push(JSON.parse(body));
      } catch {
        submittedPayloads.push({ raw: body });
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Mocked submission accepted' }),
      });
      return;
    }
    if (reqUrl.startsWith(origin) || reqUrl.startsWith('data:') || reqUrl.startsWith('blob:')) {
      await route.continue();
      return;
    }
    externalRequests.push(reqUrl);
    await route.abort();
  });

  return { submittedPayloads, externalRequests };
}

async function fillAndSubmitClearance(page: Page, expectedService: string, suburb: string) {
  await expect(page.locator('form[data-clearance-enquiry]')).toBeVisible();
  const serviceSelect = page.locator('form[data-clearance-enquiry] select[name="service"]');
  await expect(serviceSelect).toHaveValue(expectedService);

  // Verify validation blocks empty submission before filling.
  const submit = page.locator('[data-clearance-submit]');
  await submit.click();
  await expect(page.locator('[data-clearance-confirmation]')).toBeHidden();

  await page.selectOption('select[name="propertySize"]', '3-bedrooms');
  await page.fill('input[name="suburb"]', suburb);
  await page.selectOption('select[name="authority"]', 'owner');
  await page.fill('textarea[name="notes"]', 'Three rooms of unwanted furniture, ground floor driveway access.');
  await page.fill('input[name="name"]', 'Test Clearance User');
  await page.fill('input[name="phone"]', '0400000111');
  await page.fill('input[name="email"]', 'test-clearance@example.com');
  await page.check('input[name="consent"]');
  await submit.click();

  await expect(page.locator('[data-clearance-confirmation]')).toBeVisible();
  await expect(page.locator('[data-clearance-confirmation]')).toContainText('Clearance enquiry received');
}

async function assertNoPiiInDataLayer(page: Page) {
  const entries = await page.evaluate(() => {
    const dl = (window as unknown as { dataLayer?: unknown[] }).dataLayer || [];
    return JSON.stringify(dl);
  });
  expect(entries).not.toMatch(/test-clearance@example\.com|0400000111|Test Clearance User|test-moving@example\.com|0400000222|Test Moving User/i);
}

test('Journey 1: Homepage -> Clearance hub -> Aged care -> Assessment', async ({ page, baseURL }) => {
  const { submittedPayloads } = await setupMockedBrowser(page, baseURL!);
  await page.goto('/');
  await page.locator('main a[href="/property-clearance-adelaide/"]').first().click();
  await expect(page).toHaveURL(/\/property-clearance-adelaide\/$/);
  await page.locator('main a[href="/aged-care-clearance-adelaide/"]').first().click();
  await expect(page).toHaveURL(/\/aged-care-clearance-adelaide\/$/);
  await page.locator('main a[href="/get-clearance-quote/?service=aged-care"]').first().click();
  await expect(page).toHaveURL(/\/get-clearance-quote\/\?service=aged-care$/);

  await fillAndSubmitClearance(page, 'aged-care', 'Burnside');
  expect(submittedPayloads).toHaveLength(1);
  expect(submittedPayloads[0].subject).toBe('Clearance assessment request - ZQ Removals');
  expect(submittedPayloads[0].service).toBe('aged-care');
  expect(submittedPayloads[0].authority).toBe('owner');
  expect(submittedPayloads[0]).not.toHaveProperty('to_suburb');
  await assertNoPiiInDataLayer(page);
});

test('Journey 2: Guide -> Furniture disposal -> Assessment', async ({ page, baseURL }) => {
  const { submittedPayloads } = await setupMockedBrowser(page, baseURL!);
  await page.goto('/clearance-guides/how-house-clearance-works-adelaide/');
  await page.locator('main a[href="/furniture-disposal-adelaide/"]').first().click();
  await expect(page).toHaveURL(/\/furniture-disposal-adelaide\/$/);
  await page.locator('main a[href="/get-clearance-quote/?service=furniture"]').first().click();
  await expect(page).toHaveURL(/\/get-clearance-quote\/\?service=furniture$/);

  await fillAndSubmitClearance(page, 'furniture', 'Norwood');
  expect(submittedPayloads).toHaveLength(1);
  expect(submittedPayloads[0].subject).toBe('Clearance assessment request - ZQ Removals');
  expect(submittedPayloads[0].service).toBe('furniture');
  await assertNoPiiInDataLayer(page);
});

test('Journey 3: Suburb -> Garage clearance -> Assessment', async ({ page, baseURL }) => {
  const { submittedPayloads } = await setupMockedBrowser(page, baseURL!);
  await page.goto('/removalists-elizabeth/');
  await page.locator('main a[href="/garage-clearance-adelaide/"]').first().click();
  await expect(page).toHaveURL(/\/garage-clearance-adelaide\/$/);
  await page.locator('main a[href="/get-clearance-quote/?service=garage-shed"]').first().click();
  await expect(page).toHaveURL(/\/get-clearance-quote\/\?service=garage-shed$/);

  await fillAndSubmitClearance(page, 'garage-shed', 'Elizabeth');
  expect(submittedPayloads).toHaveLength(1);
  expect(submittedPayloads[0].subject).toBe('Clearance assessment request - ZQ Removals');
  expect(submittedPayloads[0].service).toBe('garage-shed');
  await assertNoPiiInDataLayer(page);
});

test('Journey 4: Commercial clearance -> Assessment', async ({ page, baseURL }) => {
  const { submittedPayloads } = await setupMockedBrowser(page, baseURL!);
  await page.goto('/commercial-clearance-adelaide/');
  await page.locator('main a[href="/get-clearance-quote/?service=commercial"]').first().click();
  await expect(page).toHaveURL(/\/get-clearance-quote\/\?service=commercial$/);

  await fillAndSubmitClearance(page, 'commercial', 'Adelaide CBD');
  expect(submittedPayloads).toHaveLength(1);
  expect(submittedPayloads[0].subject).toBe('Clearance assessment request - ZQ Removals');
  expect(submittedPayloads[0].service).toBe('commercial');
  await assertNoPiiInDataLayer(page);
});

test('Journey 5: Office moving service -> Moving quote (isolated from clearance)', async ({ page, baseURL }) => {
  const { submittedPayloads } = await setupMockedBrowser(page, baseURL!);
  await page.goto('/office-removals-adelaide/');
  await page.locator('main a[href="/contact-us/#quote-form"]').first().click();
  await expect(page).toHaveURL(/\/contact-us\/#quote-form$/);

  const form = page.locator('#quote-form');
  await expect(form).toBeVisible();

  // Validation blocks incomplete submit.
  await form.locator('button[type="submit"]').click();
  expect(submittedPayloads).toHaveLength(0);

  await form.locator('select[name="move_scope"]').selectOption('office-relocation');
  await form.locator('input[type="radio"][required]:enabled').first().check();
  await form.locator('select[name="property_type"]').selectOption('office');
  await form.locator('select[name="move_size"]').selectOption('office-suite');
  await form.locator('select[name="packing_required"]').selectOption('no-packing-needed');
  await form.locator('input[name="pickup_suburb"]').fill('Norwood');
  await form.locator('input[name="dropoff_suburb"]').fill('Adelaide CBD');
  await form.locator('select[name="pickup_access"]').selectOption('loading-zone');
  await form.locator('select[name="dropoff_access"]').selectOption('lift');
  await form.locator('input[name="name"]').fill('Test Moving User');
  await form.locator('input[name="email"]').fill('test-moving@example.com');
  await form.locator('input[name="phone"]').fill('0400000222');
  await form.locator('button[type="submit"]').click();

  await expect.poll(() => submittedPayloads.length, { timeout: 8000 }).toBe(1);
  expect(String(submittedPayloads[0].subject || '')).toMatch(/Quote request - ZQ Removals/i);
  expect(String(submittedPayloads[0].subject || '')).not.toMatch(/Clearance/i);
  await page.waitForURL('**/thank-you/');
  await assertNoPiiInDataLayer(page);
});
