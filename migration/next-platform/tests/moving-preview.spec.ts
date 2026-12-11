import { expect, test } from '@playwright/test';

test('moving quote stays closed by default and calculator transfers only allowlisted planning details', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/removalists-adelaide-prices/?package=small&minutes=90&inventoryItem=boxes&inventoryItem=invalid&email=fixture@example.test');
  const link = page.getByRole('link', { name: 'Continue to moving quote' });
  await expect(link).toHaveAttribute('href', '/contact-us/?package=small&minutes=90&inventoryItem=boxes#quote-form');
  await link.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Request a moving quote for Adelaide or interstate moves.');
  await expect(page.locator('#quote-form')).toContainText('Moving enquiries are disabled');
  await expect(page.locator('form[action="/api/moving-enquiry/"]')).toHaveCount(0);
});
