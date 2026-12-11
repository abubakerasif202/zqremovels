import { expect, test, type Page } from '@playwright/test';

const submitPath = '/_zq-test/web3forms/';
const unexpected = new WeakMap<Page, string[]>();

async function fillClearance(page: Page, email = 'clearance@example.test') {
  await page.goto('/get-clearance-quote/?service=partial&intent=partner');
  await expect(page.getByLabel('Clearance type')).toHaveValue('partial');
  await page.getByLabel('Referrer role').selectOption('agent');
  await page.getByLabel('Approximate property size').selectOption('item-or-room');
  await page.getByLabel('Property suburb').fill('Norwood');
  await page.getByLabel('Brief description').fill('Synthetic fixture: one chair.');
  await page.getByLabel('Full name').fill('Synthetic Fixture');
  await page.getByLabel('Phone number').fill('0400000000');
  await page.getByLabel('Email address').fill(email);
  await expect(page.locator('form')).toHaveAttribute('action', submitPath);
  await expect(page.getByRole('checkbox', { name: /I agree/ })).toHaveAttribute('required', '');
  await page.getByRole('checkbox', { name: /I agree/ }).check();
}

test.describe('Release A clearance provider contract', () => {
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

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('switches service in the same quote entry without JavaScript', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 820 });
      await page.goto('/contact-us/#quote-form');
      const service = page.getByRole('navigation', { name: 'Choose an enquiry service' });
      await expect(service.locator('[aria-current=true]')).toHaveText('Moving');
      await expect(page.locator('form[method=post]')).toHaveCount(1);
      await expect(page.getByLabel('Clearance type')).toHaveCount(0);
      await service.getByRole('link', { name: 'House clearance', exact: true }).click();
      await expect(page).toHaveURL(/\/contact-us\/\?quote=clearance#quote-form$/);
      await expect(service.locator('[aria-current=true]')).toHaveText('House clearance');
      await expect(page.locator('form[method=post]')).toHaveCount(1);
      await expect(page.locator('form input[name=enquiry_type]')).toHaveValue('clearance');
      await expect(page.getByLabel('Clearance type')).toBeVisible();
      await expect(page.getByLabel('Pickup suburb')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await service.getByRole('link', { name: 'Moving', exact: true }).click();
      await expect(page.getByLabel('Pickup suburb')).toBeVisible();
      await expect(page.getByLabel('Clearance type')).toHaveCount(0);
    });

    test('posts the native clearance fields and provider confirmation redirect', async ({ page }) => {
      await fillClearance(page);
      const posted = page.waitForResponse(response => new URL(response.url()).pathname === submitPath && response.request().method() === 'POST');
      await page.getByRole('button', { name: 'Request an assessment' }).click();
      const response = await posted;
      const payload = new URLSearchParams(response.request().postData() ?? '');
      expect(response.status()).toBe(303);
      expect(response.headers().location).toBe('/thank-you/');
      await expect(page).toHaveURL(/\/thank-you\/$/);
      expect(payload.get('subject')).toBe('Clearance assessment request - ZQ Removals');
      expect(payload.get('redirect')).toBe('/thank-you/');
      expect(payload.get('partnerRole')).toBe('agent');
      expect(payload.get('consent')).toBe('yes');
    });
  });

  test.describe('enhanced flow', () => {
    test.use({ javaScriptEnabled: true });

    test('never confirms an unaccepted request and permits retry', async ({ page }) => {
      let requests = 0;
      await page.route('**' + submitPath, async route => {
        const payload = route.request().postDataJSON();
        expect(payload).toMatchObject({ subject: 'Clearance assessment request - ZQ Removals', service: 'partial', replyto: 'clearance@example.test', consent: 'yes' });
        expect(payload).not.toHaveProperty('redirect');
        const success = ++requests === 2;
        await route.fulfill({ status: 200, json: { success } });
      });
      await fillClearance(page);
      const submit = page.getByRole('button', { name: 'Request an assessment' });
      await submit.click();
      await expect(page.getByRole('status')).toContainText('could not confirm');
      await expect(page.getByRole('heading', { name: 'Clearance enquiry received' })).toHaveCount(0);
      await expect(page.getByLabel('Email address')).toHaveValue('clearance@example.test');
      await submit.click();
      await expect(page.getByRole('heading', { name: 'Clearance enquiry received' })).toBeVisible();
      expect(requests).toBe(2);
    });

    test('distinct simultaneous enquiries are allowed', async ({ context, page }) => {
      const second = await context.newPage();
      const accepted = new Set<string>();
      await context.route('**' + submitPath, async route => {
        accepted.add(route.request().postDataJSON().email);
        await route.fulfill({ status: 200, json: { success: true } });
      });
      await Promise.all([fillClearance(page), fillClearance(second, 'second@example.test')]);
      await Promise.all([page, second].map(p => p.getByRole('button', { name: 'Request an assessment' }).click()));
      for (const p of [page, second]) await expect(p.getByRole('heading', { name: 'Clearance enquiry received' })).toBeVisible();
      expect([...accepted].sort()).toEqual(['clearance@example.test', 'second@example.test']);
    });
  });
});
