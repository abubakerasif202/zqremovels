import { expect, test } from '@playwright/test';
import { showQuoteSteps } from './helpers/quote-steps';

// The calculator folds on phones; open it the way a visitor would.
async function openCalculator(page: import('@playwright/test').Page) {
  const fold = page.locator('#calculator [data-phone-fold] > summary');
  if (await fold.isVisible() && await page.locator('#calculator [data-phone-fold]').getAttribute('open') === null) await fold.click();
}


const movingTemplates = [
  '/',
  '/contact-us/',
  '/house-removals-adelaide/',
  '/removalists-glenelg/',
  '/adelaide-to-sydney-removalists/',
  '/removalists-adelaide-prices/',
  '/adelaide-moving-guides/removalists-cost-adelaide/',
];

const clearanceTemplates = [
  '/property-clearance-adelaide/',
  '/deceased-estate-clearance-adelaide/',
  '/downsizing-services-adelaide/',
  '/furniture-disposal-adelaide/',
  '/garage-clearance-adelaide/',
  '/house-clearance-prices-adelaide/',
  '/clearance-partnerships/',
  '/clearance-restricted-items/',
  '/get-clearance-quote/',
];

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => route.request().url().startsWith(baseURL + '/') ? route.continue() : route.abort());
});

for (const width of [320, 360, 375, 390, 414, 768, 820, 1024, 1150, 1280, 1440, 1920]) {
  for (const [name, routes] of [['moving', movingTemplates], ['clearance', clearanceTemplates]] as const) {
    test(`${name} templates fit ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const route of routes) {
        await test.step(route, async () => {
          expect((await page.goto(route, { waitUntil: 'domcontentloaded' }))?.ok()).toBe(true);
          const heading = page.locator('h1');
          await expect(heading).toHaveCount(1);
          await expect(heading).toBeVisible();
          const layout = await page.evaluate(() => {
            const heading = document.querySelector('h1')!.getBoundingClientRect();
            const header = document.querySelector('header')!.getBoundingClientRect();
            return {
              overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              headingTop: heading.top,
              headerBottom: header.bottom,
              headerHeight: header.height,
            };
          });
          expect(layout.overflow).toBeLessThanOrEqual(1);
          expect(layout.headingTop).toBeGreaterThanOrEqual(layout.headerBottom - 1);
          if (name === 'moving') {
            expect(layout.headerHeight).toBeLessThanOrEqual(width >= 1101 ? 100 : 82);
            if (width >= 1101) {
              await expect(page.locator('.header-actions').getByRole('link', { name: 'Get a Free Quote' })).toBeVisible();
              await expect(page.locator('.desktop-nav').getByRole('link', { name: 'Pricing' })).toBeVisible();
            } else {
              await expect(page.locator('.mobile-menu-trigger')).toBeVisible();
              await expect(page.locator('.desktop-nav')).toBeHidden();
            }
          }
        });
      }
    });
  }
}

test('mobile navigation traps keyboard focus, restores it and unlocks on resize', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/');
  await showQuoteSteps(page);
  const trigger = page.locator('.mobile-menu-trigger');
  const panel = page.locator('#mobile-nav-panel');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('main')).toHaveAttribute('inert', '');
  await expect.poll(async () => (await panel.boundingBox())!.y + (await panel.boundingBox())!.height).toBeLessThanOrEqual(741);
  await page.keyboard.press('Shift+Tab');
  await expect(panel.getByRole('link', { name: 'Contact', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
  await expect(page.locator('main')).not.toHaveAttribute('inert', '');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.setViewportSize({ width: 1150, height: 900 });
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('main')).not.toHaveAttribute('inert', '');
  const clearance = page.locator('.desktop-nav .clearance-nav');
  await clearance.locator('summary').press('Enter');
  const allClearance = clearance.getByRole('link', { name: 'All clearance services' });
  await expect(allClearance).toBeVisible();
  // Windows WebKit omits links from native Tab traversal.
  if (browserName === 'webkit' && process.platform === 'win32') {
    await allClearance.focus();
  } else {
    await page.keyboard.press('Tab');
  }
  await expect(allClearance).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(clearance.locator('summary')).toBeFocused();
});

test('privacy choices can be reopened and the mobile quote submit stays tappable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/contact-us/');
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const submit = page.locator('#quote-form button[type=submit]');
  await submit.scrollIntoViewIfNeeded();
  await expect(page.locator('#sticky-cta')).toBeHidden();
  await submit.click({ trial: true });
  const privacy = page.getByRole('button', { name: 'Privacy choices' });
  await privacy.click();
  await expect(page.getByRole('checkbox', { name: 'Analytics' })).toBeFocused();
  await expect(page.locator('#sticky-cta')).toBeHidden();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await expect(privacy).toBeFocused();
});

test('inventory presets, GST, access, reset and quote transfer use the calculated data', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const volume = page.locator('#calcTotalM3');
  await expect(volume).toHaveText('0.0');
  await openCalculator(page);
  const presets = page.locator('[data-calc-preset]:not([data-calc-preset=clear])');
  const totals = [];
  for (const preset of await presets.all()) {
    await preset.click();
    await expect(preset).toHaveAttribute('aria-pressed', 'true');
    totals.push(Number(await volume.textContent()));
  }
  expect(totals).toEqual([...totals].sort((a, b) => a - b));
  expect(new Set(totals).size).toBe(4);
  expect(totals.every(total => total > 0)).toBe(true);
  await openCalculator(page);
  await page.locator('[data-calc-preset="3bed"]').click();
  await expect(page.locator('#calcTruckName')).toHaveText(/Heavy Pantech/);
  await page.locator('.calc-price-details summary').click();
  const amounts = async (id: string) => ((await page.locator(id).textContent())!.match(/\$[\d,.]+/g) ?? [])
    .map(value => Math.round(Number(value.slice(1).replaceAll(',', '')) * 100));
  const subtotal = await amounts('#calcSubtotalExGst');
  const gst = await amounts('#calcGstAmount');
  expect(await amounts('#calcTotalCostRange')).toEqual(subtotal.map((amount, index) => amount + gst[index]));
  await expect(page.locator('#calcCallOut')).toHaveText('1 hour · $195.80 inc GST ($178 ex GST)');
  await page.locator('.calculator-builder summary').click();
  const totalBeforeAccess = await amounts('#calcTotalCostRange');
  await page.locator('#calcAccess').selectOption('stairs');
  expect((await amounts('#calcTotalCostRange'))[0]).toBeGreaterThan(totalBeforeAccess[0]);
  await page.locator('.calc-attach-btn').click();
  await page.waitForURL('**/contact-us/#quote-form');
  await showQuoteSteps(page);
  await expect(page.locator('#quote-form textarea[name=message]')).toHaveValue(/Attached Inventory: 31\.4 m³/);
  await expect(page.locator('#quote-form select[name=move_size]')).toHaveValue('3-bedroom');
  await page.goBack();
  await showQuoteSteps(page);
  await page.locator('.calculator-builder').evaluate((details: HTMLDetailsElement) => { details.open = true; });
  const previous = Number(await volume.textContent());
  await page.getByRole('button', { name: /^Increase / }).first().click();
  expect(Number(await volume.textContent())).toBeGreaterThan(previous);
  const changed = await volume.textContent();
  await page.reload();
  await showQuoteSteps(page);
  await expect(volume).toHaveText(changed!);
  await expect(page.locator('#calcAccess')).toHaveValue('stairs');
  await openCalculator(page);
  await page.locator('[data-calc-preset=clear]').click();
  await expect(volume).toHaveText('0.0');
  await expect(page.locator('#calcTotalCostRange')).toHaveText('—');
  await expect(page.locator('#calcAccess')).toHaveValue('easy');
});

test('clearance illustration and navigation work without scripts', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  try {
    await page.goto(baseURL!);
    await showQuoteSteps(page);
    const section = page.locator('#property-clearance');
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByRole('heading', { name: 'Need a property cleared?' })).toBeVisible();
    await expect(section.getByRole('article')).toHaveCount(6);
    await expect.poll(() => page.locator('.zqh-clearance-hero-visual img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.locator('.zqh-dual-hero figcaption')).toHaveText('Illustrative artwork, not a photograph of a ZQ job, crew or truck.');
    await page.goto(baseURL + '/property-clearance-adelaide/');
    await showQuoteSteps(page);
    const navigation = page.getByRole('navigation', { name: 'Mobile navigation' });
    await navigation.getByText('Menu', { exact: true }).click();
    const downsizing = navigation.getByRole('link', { name: 'Senior Downsizing', exact: true });
    await expect(downsizing).toBeVisible();
    await expect(downsizing).toHaveAttribute('href', '/downsizing-services-adelaide/');
  } finally {
    await context.close();
  }
});

test('area and route controls report their state, and FAQ and footer disclosures work by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 414, height: 844 });
  await page.goto('/');
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await page.locator('#suburbs > details > summary').press("Enter");
  const coastal = page.getByRole('button', { name: 'Coastal', exact: true });
  await coastal.press('Enter');
  await expect(coastal).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#suburbsGrid')).toContainText('Brighton');
  await page.locator('#interstate > details > summary').press("Space");
  const sydney = page.getByRole('button', { name: /Adelaide ↔ Sydney/ });
  await sydney.press('Space');
  await expect(sydney).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#routeDetailPanel')).toContainText('Sydney');
  const faq = page.locator('.zqh-faq-list details').first();
  await faq.locator('summary').press('Enter');
  await expect(faq.locator('p')).toBeVisible();
  await faq.locator('summary').press('Enter');
  await expect(faq.locator('p')).toBeHidden();
  const directory = page.locator('.footer-navigation');
  await expect(directory).not.toHaveAttribute('open', '');
  await directory.locator('summary').press('Enter');
  await expect(directory.getByRole('link', { name: 'Adelaide Moving Guides' })).toBeVisible();
});

test('navigation destinations and significant local images load', async ({ page, request }) => {
  await page.setViewportSize({ width: 1150, height: 900 });
  await page.goto('/');
  await showQuoteSteps(page);
  const destinations = await page.locator('.desktop-nav a[href^="/"]').evaluateAll(links =>
    [...new Set(links.map(link => new URL((link as HTMLAnchorElement).href).pathname))]
  );
  for (const destination of destinations) {
    expect((await request.get(destination)).ok(), destination).toBe(true);
  }
  for (const route of ['/', '/contact-us/', '/house-removals-adelaide/', '/property-clearance-adelaide/']) {
    await page.goto(route);
    await showQuoteSteps(page);
    const images = page.locator('main img[src^="/"]');
    await images.evaluateAll(nodes => nodes.forEach(node => { (node as HTMLImageElement).loading = 'eager'; }));
    await expect.poll(() => images.evaluateAll(nodes => nodes.flatMap(node => {
      const image = node as HTMLImageElement;
      return image.complete && image.naturalWidth > 0 ? [] : [image.getAttribute('src')];
    })), route).toEqual([]);
  }
});
