import type { Page } from '@playwright/test';

// Phones reveal the quote form in steps. Specs about fields and submission open every step first.
export async function showQuoteSteps(page: Page) {
  await page.evaluate(() => document.querySelectorAll('form[data-quote-form="quote"]')
    .forEach(form => form.dispatchEvent(new Event('zq:show-quote-steps'))));
}
