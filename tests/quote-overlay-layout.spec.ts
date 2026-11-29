import { expect, type Locator, test } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

async function expectClearOfUtilities(target: Locator, { scroll = false } = {}) {
  if (scroll) {
    await target.scrollIntoViewIfNeeded();
    // Chromium can stop about 1px short on fractional layouts. Finish the scroll while keeping the control at the
    // bottom edge, which is the hardest position for the floating chat launcher.
    await target.evaluate((element) => {
      const below = element.getBoundingClientRect().bottom - window.innerHeight;
      if (below > 0) window.scrollBy(0, Math.ceil(below));
    });
  }
  await expect(target).toBeInViewport({ ratio: 1 });
  await expect.poll(() => target.evaluate((element) => {
    const target = element.getBoundingClientRect();
    return [...document.querySelectorAll('[data-consent-banner]:not([hidden]), #zq-chat-launcher')]
      .filter((utility) => {
        const rect = utility.getBoundingClientRect();
        const style = getComputedStyle(utility);
        return style.visibility !== 'hidden' && style.display !== 'none'
          && rect.right > target.left && rect.left < target.right
          && rect.bottom > target.top && rect.top < target.bottom;
      })
      .map((utility) => utility.getAttribute('id') ?? utility.getAttribute('aria-label'));
  })).toEqual([]);
  await target.click({ trial: true });
}

test('first-visit privacy notice and chat leave home call and quote controls unobstructed', async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' || url.hostname === 'localhost' ? route.continue() : route.abort();
  });

  await page.goto('/');
  const banner = page.getByRole('region', { name: 'Privacy preferences' });
  await expect(banner).toBeVisible();
  await expect(banner.getByRole('button', { name: 'Accept all' })).toBeInViewport({ ratio: 1 });
  await expect(banner.getByRole('button', { name: 'Reject optional' })).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#zq-chat-launcher')).toBeInViewport({ ratio: 1 });
  // The site header must never be drawn across the notice.
  const overlap = await page.evaluate(() => {
    const notice = document.querySelector('[data-consent-banner]')!.getBoundingClientRect();
    const header = document.querySelector('.site-header')!.getBoundingClientRect();
    return Math.max(0, Math.min(notice.bottom, header.bottom) - Math.max(notice.top, header.top));
  });
  expect(overlap).toBeLessThanOrEqual(0.5);

  const heroActions = page.locator('.zqh-hero .zqh-actions');
  await expectClearOfUtilities(heroActions.getByRole('link', { name: 'Get a Free Quote' }), { scroll: true });
  await expectClearOfUtilities(heroActions.getByRole('link', { name: 'Call 0433 819 989' }), { scroll: true });
  await expectClearOfUtilities(page.locator('#quote-form button[type="submit"]'), { scroll: true });
  await expect(banner).toBeVisible();
  await expect(page.locator('#zq-chat-launcher')).toBeVisible();
});
