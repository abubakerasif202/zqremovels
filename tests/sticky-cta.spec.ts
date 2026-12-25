import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

test('the sticky bar waits for the hero actions and steps aside while typing', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const bar = page.locator('#sticky-cta');
  await expect(bar).toBeHidden();
  await page.locator('#services').scrollIntoViewIfNeeded();
  await expect(bar).toBeVisible();
  await page.locator('#heroPickup').focus();
  await expect(bar).toBeHidden();
});

test('interstate routes ask for an interstate quote', async ({ page }) => {
  await page.goto('/adelaide-to-melbourne-removals/');
  await expect(page.locator('#sticky-cta a[href="/contact-us/#quote-form"]')).toHaveText('Get an Interstate Quote');
});
test('the bar stays available on a page whose hero has no action row', async ({ page }) => {
  await page.goto('/removalists-adelaide-prices/');
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  await expect(page.locator('#sticky-cta')).toBeVisible();
});

test('the contact form asks for move details before the truck choice and contact details', async ({ page }) => {
  await page.goto('/contact-us/');
  const names = await page.locator('#quote-form [name]').evaluateAll(fields => fields.map(field => field.getAttribute('name')));
  expect(names.indexOf('move_scope')).toBeLessThan(names.indexOf('crew_package'));
  expect(names.indexOf('crew_package')).toBeLessThan(names.indexOf('name'));
});

test('the move journey plays once on arrival, replays on request and stays still for reduced motion', async ({ page }) => {
  await page.goto('/');
  const journey = page.locator('[data-move-journey]');
  const replay = journey.getByRole('button', { name: 'Replay the truck animation' });
  await expect(journey).not.toHaveClass(/is-playing/);
  await journey.scrollIntoViewIfNeeded();
  await expect(journey).toHaveClass(/is-playing/);
  await expect(replay).toBeVisible();
  await expect(page.locator('#how-it-works .zqh-steps > li')).toHaveCount(5);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await journey.scrollIntoViewIfNeeded();
  await expect(replay).toBeHidden();
});

test('blocked storage does not stop the phone page from setting itself up', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('blocked'); } });
  });
  await page.goto('/');
  await expect(page.locator('#calculator [data-phone-fold]')).not.toHaveAttribute('open');
  const journey = page.locator('[data-move-journey]');
  await journey.scrollIntoViewIfNeeded();
  await expect(journey).toHaveClass(/is-playing/);
  await page.evaluate(() => { location.hash = 'calculator'; });
  await expect(page.locator('#calculator [data-phone-fold]')).toHaveAttribute('open');
});

test('the skip link appears for keyboard focus and not after a tap on the consent button', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const skip = page.locator('.skip-link');
  await expect(skip).not.toBeInViewport();
  await page.reload();
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
});

test('phones fill the quote form in steps and hidden fields never block it silently', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/contact-us/');
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const form = page.locator('#quote-form');
  const truck = form.locator('.quote-package-group');
  const name = form.locator('[name="name"]');
  const next = form.getByRole('button', { name: /^Continue to/ });
  await expect(truck).toBeHidden();
  await expect(name).toBeHidden();
  await next.click();
  await expect(truck).toBeHidden();
  for (const field of ['move_scope', 'property_type', 'move_size', 'packing_required', 'pickup_access', 'dropoff_access']) {
    await form.locator(`[name="${field}"]`).selectOption({ index: 1 });
  }
  await form.locator('[name="pickup_suburb"]').fill('Norwood');
  await form.locator('[name="dropoff_suburb"]').fill('Glenelg');
  await next.click();
  await expect(truck).toBeVisible();
  await expect(name).toBeHidden();
  await form.locator('input[name="crew_package"][data-package="recommend"]').check();
  await next.click();
  await expect(name).toBeVisible();
  await expect(next).toHaveCount(0);
  await expect(form.locator('[name="move_scope"]')).not.toHaveValue('');

  await page.reload();
  await form.locator('[name="pickup_suburb"]').press('Enter');
  await expect(truck).toBeHidden();
  await expect(name).toBeHidden();
});
