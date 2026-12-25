import { test, expect, type Locator } from '@playwright/test';
import { externalRequests } from './helpers/server';
import { showQuoteSteps } from './helpers/quote-steps';

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(externalRequests(baseURL), route => route.abort());
});

async function expectReadableText(locator: Locator) {
  const ratio = await locator.evaluate(node => {
    const channels = (value: string) => value.match(/[\d.]+/g)!.map(Number);
    const foreground = channels(getComputedStyle(node).color);
    let ancestor: Element | null = node;
    let background = [255, 255, 255];
    while (ancestor) {
      const candidate = channels(getComputedStyle(ancestor).backgroundColor);
      if (candidate.length === 3 || candidate[3] === 1) { background = candidate; break; }
      ancestor = ancestor.parentElement;
    }
    const luminance = (rgb: number[]) => rgb.slice(0, 3).reduce((sum, channel, index) => {
      const normalized = channel / 255;
      return sum + [0.2126, 0.7152, 0.0722][index] * (normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4);
    }, 0);
    const fg = luminance(foreground), bg = luminance(background);
    return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
}

test('privacy choices button stays clear of the sticky CTA after a consent choice', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await page.locator('[data-consent-reject]').first().click();
  const manage = page.locator('[data-consent-manage]');
  await expect(manage).toBeVisible();
  const overlaps = async () => page.evaluate(() => {
    const box = (selector: string) => {
      const node = document.querySelector(selector);
      if (!node) return null;
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      return style.display === 'none' || style.visibility === 'hidden' || !rect.width ? null : rect;
    };
    const hit = (a: DOMRect | null, b: DOMRect | null) => !!a && !!b && !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
    const manageBox = box('[data-consent-manage]');
    return {
      sticky: hit(manageBox, box('.sticky-mobile-cta.is-visible')),
    };
  });
  expect(await overlaps()).toEqual({ sticky: false });
  await page.evaluate(() => window.scrollTo(0, 1200));
  await page.waitForTimeout(900);
  expect(await overlaps()).toEqual({ sticky: false });
});

const routes = [
  '/',
  '/removalists-adelaide/',
  // The historical CBD-to-Salisbury URL is a Vercel redirect, not a rendered page.
  '/removalists-southern-adelaide/',
  '/adelaide-to-sydney-removalists/',
  '/house-removals-adelaide/',
  '/adelaide-moving-guides/',
  '/about/',
];

for (const route of routes) {
  test(`visual check for route: ${route}`, async ({ page }, testInfo) => {
    // Navigate to the route
    await page.goto(route);
    await showQuoteSteps(page);

    await page.evaluate(async () => { await document.fonts.ready; });

    const viewport = page.viewportSize();
    const overflow = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

    if (route === '/adelaide-moving-guides/') {
      for (const link of await page.locator('main a.button-link:visible').all()) {
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(24);
      }
      await expect(page.locator('.hero-section .step-card')).toHaveCount(0);
      const headingBox = await page.locator('h1').boundingBox();
      expect(headingBox).not.toBeNull();
      expect(headingBox!.y).toBeLessThan(viewport!.height);
    }
    if (viewport && viewport.width > 1120) {
      for (const link of await page.locator('.desktop-nav > .nav-link').all()) {
        await expectReadableText(link);
      }
    }

    if (route === '/') {
      for (const link of await page.locator('.zqh-service-card a:visible').all()) {
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(24);
      }
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('[data-service-card]')).toHaveCount(6);
      await expect(page.locator('.zqh-faq-list details:not([data-phone-fold])')).toHaveCount(8);
      await expect(page.locator('#truck-selection .truck-minimum')).toHaveCount(2);
      for (const minimum of await page.locator('#truck-selection .truck-minimum').all()) {
        await expectReadableText(minimum);
      }
      await expect(page.locator('#quote-form a[href="/contact-us/#quote-form"]')).toBeVisible();

      if (viewport && viewport.width <= 1120) {
        const menuTrigger = page.locator('.mobile-menu-trigger');
        await expect(menuTrigger).toBeVisible();
        await menuTrigger.click();
        await expect(menuTrigger).toHaveAttribute('aria-expanded', 'true');
        const menuPanel = page.locator('#mobile-nav-panel');
        for (const heading of await menuPanel.locator('.mobile-nav-heading').all()) {
          await expectReadableText(heading);
        }
        await expect(menuPanel.getByRole('link', { name: 'About', exact: true })).toBeVisible();
        await expect(menuPanel.getByRole('link', { name: 'Reviews', exact: true })).toBeVisible();
        await expect(menuPanel.getByRole('link', { name: 'Contact', exact: true })).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(menuTrigger).toHaveAttribute('aria-expanded', 'false');
      }
    }

    for (const link of await page.locator('main > :is(.section-dark,.section-dark-plan,.section-reassurance-pull) a:not(.button,.btn,.zq-v2-button)').all()) {
      await expect(link).toHaveCSS('color', 'rgb(163, 220, 20)');
    }

    if (viewport && viewport.width <= 1023) {
      const stickyCta = page.locator('.sticky-mobile-cta');
      // The bar waits until the hero actions have left the screen.
      await page.evaluate(() => {
        const actions = document.querySelector('main .zqh-actions, main .hero-actions');
        window.scrollTo(0, Math.max(700, actions ? actions.getBoundingClientRect().bottom + window.scrollY + 1 : 0));
      });
      await expect(stickyCta).toHaveClass(/is-visible/);
      await page.waitForTimeout(500);
      await expect(stickyCta).toBeVisible();
      await expect(stickyCta.getByRole('link', { name: 'Call 0433 819 989' })).toBeVisible();
      await expect(stickyCta.getByRole('link', { name: /Get (a Free|an Interstate) Quote/ })).toBeVisible();
      const stickyBox = await stickyCta.boundingBox();
      expect(stickyBox).not.toBeNull();
      const stickyBottom = await stickyCta.evaluate((node) => node.getBoundingClientRect().bottom);
      expect(stickyBottom).toBeLessThanOrEqual(await page.evaluate(() => window.innerHeight));
    }

    // Exercise the complete responsive page and load below-fold lazy images before capture.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight * 0.75) {
        window.scrollTo(0, y);
        await new Promise((resolve) => window.setTimeout(resolve, 40));
      }
      window.scrollTo(0, 0);
    });

    // Keep long-page screenshots focused on page content after validating the persistent CTA.
    await page.addStyleTag({ content: '.sticky-mobile-cta { display: none !important; }' });

    // Take a full page screenshot
    // Sanitise route for filename
    const sanitizedRoute = route === '/' ? 'home' : route.replace(/\//g, '-').replace(/^-|-$/g, '');
    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    }));
    // WebKit caps screenshot dimensions at 32,767 pixels. Capture long routes
    // in complete, ordered slices and use CSS-pixel output for high-DPI projects.
    const maxSliceHeight = 16_000;
    if (dimensions.height <= maxSliceHeight) {
      await page.screenshot({ path: testInfo.outputPath(`${sanitizedRoute}.png`), fullPage: true, scale: 'css' });
    } else {
      for (let y = 0; y < dimensions.height; y += maxSliceHeight) {
        await page.screenshot({
          path: testInfo.outputPath(`${sanitizedRoute}-${y}.png`),
          fullPage: true,
          scale: 'css',
          clip: { x: 0, y, width: dimensions.width, height: Math.min(maxSliceHeight, dimensions.height - y) },
        });
      }
    }

    // Ensure the page has an H1
    const h1 = page.locator('h1').first();
    await expect(h1).toBeVisible();
  });
}

for (const route of ['/', '/contact-us/', '/house-removals-adelaide/', '/removalists-southern-adelaide/', '/adelaide-moving-guides/', '/privacy-policy/']) {
  test(`small phone layout stays usable: ${route}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'Mobile Chrome (375px)', 'Run the additional 320px boundary once per route.');
    await page.setViewportSize({ width: 320, height: 740 });
    const response = await page.goto(route);
    expect(response?.ok()).toBe(true);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toBeVisible();
    const widths = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }));
    expect(widths.document).toBeLessThanOrEqual(widths.viewport);
    const menu = page.locator('.mobile-menu-trigger');
    await expect(menu).toBeVisible();
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#mobile-nav-panel').getByRole('link', { name: 'Contact', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    for (const form of await page.locator('form[data-quote-form="quote"]').all()) {
      await showQuoteSteps(page);
      await expect(form.locator('button[type="submit"]')).toBeVisible();
      const box = await form.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    }
  });
}

test('entrances remain visible, run once, and stop for reduced motion', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  const card = page.locator('[data-service-card]').first();
  await expect(card).toHaveCSS('opacity', '1');
  await card.evaluate(node => {
    (window as any).__entranceCount = 0;
    node.addEventListener('animationstart', () => { (window as any).__entranceCount += 1; });
  });
  await card.scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => (window as any).__entranceCount)).toBe(1);
  await expect(card).not.toHaveClass(/animate__animated/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await card.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => (window as any).__entranceCount)).toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await showQuoteSteps(page);
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveCSS('opacity', '1');
  await expect(page.locator('.zq-entrance')).toHaveCount(0);
});

test('homepage content stays visible without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await page.goto(baseURL + '/');
  await showQuoteSteps(page);
  await expect(page.locator('h1')).toBeVisible();
  const card = page.locator('[data-service-card]').first();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveCSS('opacity', '1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await context.close();
});


test('cookie preferences stay inside a short phone viewport and all choices remain reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 430 });
  await page.goto('/');
  await showQuoteSteps(page);
  await page.locator('[data-consent-customize]').click();
  const banner = page.locator('[data-consent-banner]');
  const bounds = await banner.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(430);
  await page.locator('[data-consent-save]').scrollIntoViewIfNeeded();
  await page.locator('[data-consent-save]').click();
  await expect(banner).toBeHidden();
  await expect(page.locator('[data-consent-manage]')).toBeVisible();
});

test('first-visit consent bar stays compact on small screens', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  const banner = page.locator('[data-consent-banner]');
  await expect(banner).toBeVisible();
  const viewport = page.viewportSize()!;
  const box = (await banner.boundingBox())!;
  if (viewport.width <= 520) {
    // The bar used to cover about 45% of a 320px first screen and hid the quote call to action.
    expect(box.height / viewport.height).toBeLessThan(0.38);
  }
  for (const button of await banner.locator('button:visible').all()) {
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.locator('[data-consent-reject]').first().click();
});
