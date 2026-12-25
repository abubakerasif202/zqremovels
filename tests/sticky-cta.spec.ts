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
