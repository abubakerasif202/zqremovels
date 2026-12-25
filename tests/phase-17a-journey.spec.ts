import { test, expect, type Page } from '@playwright/test';
import { externalRequests } from './helpers/server';
import axe from 'axe-core';
import { showQuoteSteps } from './helpers/quote-steps';

// The calculator folds on phones; open it the way a visitor would.
async function openCalculator(page: import('@playwright/test').Page) {
  const fold = page.locator('#calculator [data-phone-fold] > summary');
  if (await fold.isVisible() && await page.locator('#calculator [data-phone-fold]').getAttribute('open') === null) await fold.click();
}


const PROVIDER = 'https://api.web3forms.com/submit';
const form = (page: Page) => page.locator('form#quote-form');
const radio = (page: Page, key: string) => form(page).locator(`input[name="crew_package"][data-package="${key}"]`);

test.beforeEach(async ({ page, baseURL }) => {
  // Only local assets and explicitly mocked endpoints may receive requests.
  await page.route(externalRequests(baseURL), route => route.abort());
});

async function fillContact(page: Page) {
  const values: Record<string, string> = { name: 'QA Fixture', phone: '0400000000', email: 'qa@example.com', pickup_suburb: 'Glenelg', dropoff_suburb: 'Unley' };
  for (const [name, value] of Object.entries(values)) {
    const control = form(page).locator(`[name="${name}"]`);
    if (!(await control.inputValue())) await control.fill(value);
  }
  const selects: Record<string, string> = { move_scope: 'house-removal', property_type: 'house', move_size: '3-bedroom', packing_required: 'not-sure', pickup_access: 'not-sure', dropoff_access: 'not-sure' };
  for (const [name, value] of Object.entries(selects)) {
    const control = form(page).locator(`[name="${name}"]`);
    if (!(await control.inputValue())) await control.selectOption(value);
  }
}

async function attachPreset(page: Page, preset: string) {
  await page.goto('/');
  await showQuoteSteps(page);
  await openCalculator(page);
  await page.locator(`[data-calc-preset="${preset}"]`).click();
  await page.locator('.calc-attach-btn').click();
  await page.waitForURL('**/contact-us/#quote-form');
  await showQuoteSteps(page);
}

test('choices made before the script runs are kept', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/site.js*', async route => { await held; await route.continue(); });
  try {
    await page.goto('/', { waitUntil: 'commit' });
    await showQuoteSteps(page);
    await page.locator('label:has(#scope-interstate)').click();
    await page.locator('#heroPickup').fill('Norwood');
  } finally {
    release();
  }
  await page.waitForFunction(() => 'transferHeroToQuote' in window);
  await expect(page.locator('#scope-interstate')).toBeChecked();
  await expect(page.locator('#heroPickup')).toHaveValue('Norwood');
});

test('a fresh session has empty suburbs, no size, no truck and no inventory', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await expect(page.locator('#heroPickup')).toHaveValue('');
  await expect(page.locator('#heroDropoff')).toHaveValue('');
  await expect(page.locator('#heroPickup')).toHaveAttribute('placeholder', /e\.g\./);
  await expect(page.locator('.hero-size-btn.is-active')).toHaveCount(0);
  await expect(page.locator('[name="hero_truck"]:checked')).toHaveCount(0);
  await expect(page.locator('[name="hero_scope"]:checked')).toHaveCount(0);
  await expect(page.locator('#calcTotalM3')).toHaveText('0.0');
  expect(await page.evaluate(() => sessionStorage.getItem('zq-move-draft-v1'))).toBeNull();

  await page.goto('/contact-us/#quote-form');
  await showQuoteSteps(page);
  for (const name of ['pickup_suburb', 'dropoff_suburb', 'move_scope', 'move_size']) await expect(form(page).locator(`[name="${name}"]`)).toHaveValue('');
  await expect(form(page).locator('[name="crew_package"]:checked')).toHaveCount(0);
  await expect(form(page).locator('[name="message"]')).toHaveValue('');
});

test('stored example data from the previous calculator is discarded', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('zq-calculator-v1', JSON.stringify({ quantities: { bed_king: 1 }, preset: '3bed', access: 'easy', packing: 'self' })));
  await page.goto('/');
  await showQuoteSteps(page);
  await expect(page.locator('#calcTotalM3')).toHaveText('0.0');
  expect(await page.evaluate(() => sessionStorage.getItem('zq-calculator-v1'))).toBeNull();
});

test('the estimate transfer asks for route and scope, then carries only what was entered', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await page.locator('.hero-transfer-btn').click();
  await expect(page.locator('#heroEstError')).toContainText('move scope, pickup suburb, drop-off destination');
  await expect(page).toHaveURL(/\/$/);
  await page.locator('label:has(#scope-interstate)').click();
  await page.locator('#heroPickup').fill('Norwood');
  await page.locator('#heroDropoff').fill('Melbourne');
  await page.locator('.hero-transfer-btn').click();
  await page.waitForURL('**/contact-us/#quote-form');
  await showQuoteSteps(page);
  await expect(form(page).locator('[name="pickup_suburb"]')).toHaveValue('Norwood');
  await expect(form(page).locator('[name="dropoff_suburb"]')).toHaveValue('Melbourne');
  await expect(form(page).locator('[name="move_scope"]')).toHaveValue('interstate-removal');
  await expect(form(page).locator('[name="move_size"]')).toHaveValue('');
  await expect(form(page).locator('[name="crew_package"]:checked')).toHaveCount(0);

  await page.goBack();
  await showQuoteSteps(page);
  await expect(page.locator('#heroPickup')).toHaveValue('Norwood');
  await expect(page.locator('#scope-interstate')).toBeChecked();
});

test('31.4 m3 against a two-mover selection is flagged, never changed silently, and recorded', async ({ page }) => {
  let payload: Record<string, string> = {};
  await page.route(PROVIDER, async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ json: { success: false, message: 'Fixture rejected' } });
  });
  await page.goto('/');
  await showQuoteSteps(page);
  await page.locator('#truck-selection label.truck-card-large').click();
  await openCalculator(page);
  await page.locator('[data-calc-preset="3bed"]').click();
  await expect(page.locator('#calcTotalM3')).toHaveText('31.4');
  await page.locator('.calc-attach-btn').click();
  await page.waitForURL('**/contact-us/#quote-form');
  await showQuoteSteps(page);

  await expect(radio(page, 'large2')).toBeChecked();
  const warning = form(page).locator('.quote-review');
  await expect(warning).toContainText('suggest a large truck (3 movers)');
  await expect(warning).toContainText('not a guarantee');
  await expect(radio(page, 'large2')).toBeChecked();

  await fillContact(page);
  await form(page).locator('button[type="submit"]').click();
  await expect(form(page).locator('[data-form-feedback]')).toContainText('Confirm your truck and crew selection');
  await expect(warning.getByRole('button', { name: 'Use the suggestion' })).toBeFocused();
  expect(payload).toEqual({});

  await warning.getByRole('button', { name: 'Keep my selection' }).click();
  await expect(radio(page, 'large2')).toBeChecked();
  await form(page).locator('button[type="submit"]').click();
  await expect(form(page).locator('[data-form-feedback]')).toContainText('Fixture rejected');
  expect(payload.crew_package).toContain('2 Men + Truck');
  expect(payload.recommended_package).toBe('Large truck, 3 movers');
  expect(payload.package_review).toBe('Customer kept their selection after seeing the suggestion');
  expect(payload.attached_inventory).toContain('31.4 m³');
  expect(payload.message).toContain('Attached Inventory: 31.4 m³');
  // A local estimate priced for three movers must not travel with a two-mover request.
  expect(payload.message).not.toContain('Local estimate');
});

test('accepting the suggestion selects it, and removing the inventory clears the warning', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await page.locator('#truck-selection label.truck-card-large').click();
  await attachPreset(page, '3bed');
  await form(page).getByRole('button', { name: 'Use the suggestion' }).click();
  await expect(radio(page, 'large3')).toBeChecked();
  await expect(form(page).locator('.quote-review')).toBeHidden();
  await form(page).getByRole('button', { name: 'Remove attached inventory list' }).click();
  await expect(form(page).locator('[name="message"]')).toHaveValue('');
});

test('recommend-a-truck is a priceless package, notes are optional and office moves drop the small truck', async ({ page }) => {
  let payload: Record<string, string> = {};
  await page.route(PROVIDER, async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ json: { success: false, message: 'Fixture rejected' } });
  });
  await page.goto('/contact-us/#quote-form');
  await showQuoteSteps(page);
  await expect(form(page).locator('[name="message"]')).not.toHaveAttribute('required', '');
  await radio(page, 'small').check();
  await form(page).locator('[name="move_scope"]').selectOption('office-relocation');
  await expect(radio(page, 'small')).toBeDisabled();
  await expect(radio(page, 'small')).not.toBeChecked();
  await radio(page, 'recommend').check();
  await fillContact(page);
  await form(page).locator('[name="move_scope"]').selectOption('office-relocation');
  await form(page).locator('button[type="submit"]').click();
  await expect(form(page).locator('[data-form-feedback]')).toContainText('Fixture rejected');
  expect(payload.crew_package).toBe('Please recommend a truck');
  expect(payload.published_rate).toBe('Written quote required');
  expect(JSON.stringify(payload)).not.toMatch(/\$\d/);
});

test('a rejected enquiry can be resent at once and two accepted ones are two enquiries', async ({ page }) => {
  let requests = 0;
  await page.route(PROVIDER, async route => {
    requests += 1;
    await route.fulfill({ json: { success: false, message: 'Fixture rejected' } });
  });
  await page.goto('/contact-us/#quote-form');
  await showQuoteSteps(page);
  await radio(page, 'recommend').check();
  await fillContact(page);
  const submit = form(page).locator('button[type="submit"]');
  await submit.click();
  await expect(form(page).locator('[data-form-feedback]')).toContainText('Fixture rejected');
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect.poll(() => requests).toBe(2);
});

test('both anchor arrivals land the first question below the header and focus it', async ({ page }) => {
  for (const arrive of [
    async () => { await page.goto('/contact-us/#quote-form'); },
    async () => {
      await page.goto('/about/');
      await showQuoteSteps(page);
      await page.evaluate(() => document.querySelector<HTMLAnchorElement>('a[href="/contact-us/#quote-form"]')!.click());
      await page.waitForURL('**/contact-us/#quote-form');
      await showQuoteSteps(page);
    },
  ]) {
    await arrive();
    await expect(form(page)).toBeFocused();
    const first = form(page).locator('select[name="move_scope"]');
    await expect(first).toBeInViewport();
    const [top, header] = await page.evaluate(() => [
      document.querySelector('form#quote-form [name="move_scope"]')!.getBoundingClientRect().top,
      Math.max(0, document.querySelector('.site-header')!.getBoundingClientRect().bottom),
    ]);
    expect(top).toBeGreaterThanOrEqual(header);
    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    await expect(form(page).locator('[name="crew_package"]:checked')).toHaveCount(0);
  }
});

test('privacy choices remain available on a quote deep link without taking its focus', async ({ page }) => {
  await page.goto('/contact-us/#quote-form');
  await showQuoteSteps(page);
  const notice = page.getByRole('region', { name: 'Privacy preferences' });
  await expect(notice).toBeVisible();
  await expect(form(page)).toBeFocused();
  await notice.getByRole('button', { name: 'Reject optional' }).click();
  await expect(notice).toBeHidden();
  await expect(form(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(form(page).locator('select[name="move_scope"]')).toBeFocused();
  await expect(form(page).locator('[name="crew_package"]:checked')).toHaveCount(0);
});
test('the move scope is one radio group driven by the arrow keys', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await expect(page.getByRole('group', { name: 'Move scope' })).toBeVisible();
  await page.locator('#scope-local').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#scope-local')).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#scope-interstate')).toBeChecked();
  await expect(page.locator('#scope-interstate')).toBeFocused();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => (document.activeElement as HTMLInputElement).name)).not.toBe('hero_scope');
});

test('minimum charges are shown with the packages', async ({ page }) => {
  await page.goto('/contact-us/');
  await showQuoteSteps(page);
  for (const [key, amount] of [['small', '$572'], ['large2', '$660'], ['large3', '$783.20']]) {
    await expect(radio(page, key).locator('..')).toContainText(`Minimum ${amount} inc GST`);
  }
  await page.goto('/');
  await showQuoteSteps(page);
  await expect(page.locator('#truck-selection')).toContainText('Minimum charge $572 inc GST');
  await expect(page.locator('#truck-selection')).toContainText('$660 inc GST (3 movers $783.20)');
});

test('the homepage quote handoff text meets AA contrast', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await page.locator('.zqh-quote-handoff').scrollIntoViewIfNeeded();
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => {
    const { axe: scanner } = window as Window & { axe?: Pick<typeof axe, 'run'> };
    if (!scanner) throw new Error('axe did not load');
    const result = await scanner.run('.zqh-quote-handoff', { runOnly: ['color-contrast'] });
    return result.violations;
  });
  expect(violations).toEqual([]);
});

// Transfer actions survive consent choices without firing generate_lead or leaking customer data.
for (const choice of ['Accept analytics', 'Reject optional'] as const) {
  test(`inventory transfer completes cleanly with consent choice: ${choice}`, async ({ page }) => {
    await page.addInitScript(() => {
      const layer: any[] = [];
      const push = layer.push.bind(layer);
      layer.push = (...items: any[]) => {
        for (const item of items) {
          if (item?.event === 'generate_lead' || item?.event === 'zq_quote_inventory_attached') {
            sessionStorage.setItem('qa_attach', JSON.stringify(item));
          }
        }
        return push(...items);
      };
      (window as any).dataLayer = layer;
    });
    await page.goto('/');
    await showQuoteSteps(page);
    await page.getByRole('button', { name: choice }).click();
    await openCalculator(page);
    await page.locator('[data-calc-preset="2bed"]').click();
    await page.locator('.calc-attach-btn').click();
    await page.waitForURL('**/contact-us/#quote-form');
    await showQuoteSteps(page);
    const sent = await page.evaluate(() => JSON.parse(sessionStorage.getItem('qa_attach') || 'null'));
    expect(sent).toBeNull();
  });
}

test('both transfers survive a failed lazy analytics load without sending personal data', async ({ page }) => {
  await page.addInitScript(() => {
    const layer: unknown[] = [];
    const push = layer.push.bind(layer);
    layer.push = (...items) => {
      for (const item of items) {
        const event = item as { event?: string } | null;
        if (event?.event === 'generate_lead' || event?.event === 'zq_quote_estimate_transfer' || event?.event === 'zq_quote_inventory_attached') {
          const captures = JSON.parse(sessionStorage.getItem('qa_transfers') || '[]');
          sessionStorage.setItem('qa_transfers', JSON.stringify([...captures, event]));
        }
      }
      return push(...items);
    };
    Object.assign(window, { dataLayer: layer });
  });
  let failedLoads = 0;
  await page.route('**/chunks/analytics-*.js', route => {
    failedLoads++;
    return route.abort();
  });
  await page.goto('/');
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.locator('label:has(#scope-local)').click();
  await page.locator('#heroPickup').fill('Norwood');
  await page.locator('#heroDropoff').fill('Glenelg');
  await page.locator('.hero-transfer-btn').click();
  await page.waitForURL('**/contact-us/#quote-form');
  await showQuoteSteps(page);
  await expect.poll(() => failedLoads).toBeGreaterThan(0);
  const captured = await page.evaluate(() => JSON.parse(sessionStorage.getItem('qa_transfers') || '[]'));
  expect(captured).toEqual([]);
});

// The clearance pages only exist in the release build; their links are covered by phase-17a-clearance-links.test.mjs.
test('the homepage never preselects a full-property clearance', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await expect(page.locator('a[href*="service=full"]')).toHaveCount(0);
});
