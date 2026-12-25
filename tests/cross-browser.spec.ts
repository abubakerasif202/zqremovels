import { test, expect, type Page } from '@playwright/test';
import { externalRequests } from './helpers/server';
import { loadPublishedPackages, type PackageKey } from './helpers/pricing';
import { showQuoteSteps } from './helpers/quote-steps';

// Cross-engine behaviour checks (Chromium, Firefox and Playwright's WebKit build). Playwright WebKit is a
// desktop WebKit engine build: it is NOT a real iPhone or Safari device, so passing here says nothing about
// iOS Safari. Every external request is blocked and Web3Forms is always mocked.

const MOBILE_NAV_MAX_WIDTH = 1149; // the existing premium-ux spec shows the desktop nav at 1150px
const STICKY_CTA_MAX_WIDTH = 1023;
let published: Record<PackageKey, string>;
const inc = (key: PackageKey) => published[key];

test.beforeAll(async () => { published = await loadPublishedPackages(); });

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(externalRequests(baseURL), route => route.abort());
  await page.route('https://api.web3forms.com/submit', route => route.fulfill({ json: { success: false, message: 'Fixture rejected' } }));
});

test.afterEach(async ({ page }) => {
  // Release intercepted route handlers cleanly so WebKit workers never hang at teardown.
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

const rejectOptional = async (page: Page) => page.getByRole('button', { name: 'Reject optional' }).click();
const clickScope = (page: Page, selector: string) => page.locator(`label:has(${selector})`).click();

// These controls are not tested through moving animations. The dedicated test
// below separately verifies that the site's reduced-motion handling is effective.
test.use({ contextOptions: { reducedMotion: 'reduce' } });
const viewportWidth = (page: Page) => page.viewportSize()!.width;

test('mobile navigation opens, traps focus and closes with Escape', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await rejectOptional(page);
  const trigger = page.locator('.mobile-menu-trigger');
  const panel = page.locator('#mobile-nav-panel');
  if (viewportWidth(page) > MOBILE_NAV_MAX_WIDTH) {
    await expect(trigger).toBeHidden();
    return;
  }
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Shift+Tab');
  await expect(panel.getByRole('link').last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('mobile navigation responds to a touch tap', async ({ page, hasTouch }) => {
  test.skip(!hasTouch || viewportWidth(page) > MOBILE_NAV_MAX_WIDTH, 'Touch input is only enabled on touch projects at mobile widths.');
  await page.goto('/');
  await showQuoteSteps(page);
  await rejectOptional(page);
  const trigger = page.locator('.mobile-menu-trigger');
  await trigger.tap();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await trigger.tap();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('hero tabs, truck and crew choices show the published package prices', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await rejectOptional(page);
  const price = page.locator('#heroEstPrice');
  const small = page.locator('input[name="hero_truck"][value="small"]');
  const large = page.locator('input[name="hero_truck"][value="large"]');
  // Nothing is assumed about the move until the customer chooses.
  await expect(page.locator('[name="hero_scope"]:checked')).toHaveCount(0);
  await expect(page.locator('[name="hero_truck"]:checked')).toHaveCount(0);
  await clickScope(page, '#scope-local');
  await large.check();
  await expect(large).toBeChecked();
  await page.locator('#heroCrew').selectOption('large2');
  await expect(price).toContainText(inc('large2'));
  await page.locator('#heroCrew').selectOption('large3');
  await expect(price).toContainText(inc('large3'));
  await expect(price).toContainText('inc GST');
  await clickScope(page, '#scope-office');
  await expect(page.locator('#scope-office')).toBeChecked();
  await clickScope(page, '#scope-local');
  await page.locator('#heroCrew').selectOption('large2');
  await expect(price).toContainText(inc('large2'));
  await small.check();
  await expect(price).toContainText(inc('small'));
  await expect(page.locator('#heroCrew')).toBeHidden();
  await clickScope(page, '#scope-interstate');
  await expect(page.locator('#scope-interstate')).toBeChecked();
  await expect(price).toHaveText('Route-specific quote required');
});

test('the small truck is unavailable for office and interstate scopes', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await rejectOptional(page);
  const small = page.locator('input[name="hero_truck"][value="small"]');
  await expect(small).toBeEnabled();
  for (const scope of ['office', 'interstate']) {
    await clickScope(page, `#scope-${scope}`);
    await expect(small).toBeDisabled();
  }
  await clickScope(page, '#scope-local');
  await expect(small).toBeEnabled();
});

test('the native crew select changes value, fires change and survives keyboard selection', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await rejectOptional(page);
  const crew = page.locator('#heroCrew');
  await crew.evaluate(element => {
    const changes: string[] = [];
    element.addEventListener('change', () => {
      changes.push((element as HTMLSelectElement).value);
      element.setAttribute('data-test-changes', JSON.stringify(changes));
    });
  });
  await crew.selectOption('large3');
  await expect(crew).toHaveValue('large3');
  await expect(crew).toHaveAttribute('data-test-changes', '["large3"]');
  await expect(page.locator('#heroEstPrice')).toContainText(inc('large3'));
  await crew.focus();
  await crew.press('ArrowUp');
  await expect(crew).toHaveValue('large2');
  await expect(crew).toHaveAttribute('data-test-changes', '["large3","large2"]');
  await expect(page.locator('#heroEstPrice')).toContainText(inc('large2'));
  expect(await crew.evaluate((element: HTMLSelectElement) => element.options.length)).toBeGreaterThanOrEqual(2);
});

test('consent choices accept, reject and work by keyboard', async ({ page, context }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  const accept = page.getByRole('button', { name: /^Accept (analytics|all)$/ });
  const reject = page.getByRole('button', { name: 'Reject optional' });
  await expect(accept).toBeVisible();
  await expect(reject).toBeVisible();
  await reject.focus();
  await expect(reject).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(reject).toBeHidden();
  expect((await context.cookies()).find(cookie => cookie.name === 'zq_consent_v1')).toMatchObject({ secure: true });
  await page.reload();
  await showQuoteSteps(page);
  await expect(reject).toBeHidden();
  await page.locator('[data-consent-manage]').first().click();
  await expect(accept).toBeVisible();
  await accept.click();
  await expect(accept).toBeHidden();
  await page.reload();
  await showQuoteSteps(page);
  await expect(accept).toBeHidden();
});

test('the sticky call-to-action appears on mobile widths and not on desktop', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await rejectOptional(page);
  const sticky = page.locator('.sticky-mobile-cta');
  await page.evaluate(() => window.scrollTo(0, Math.min(1200, document.documentElement.scrollHeight)));
  if (viewportWidth(page) > STICKY_CTA_MAX_WIDTH) {
    await expect(sticky).toBeHidden();
    return;
  }
  await expect(sticky).toHaveClass(/is-visible/);
  await expect(sticky).toBeVisible();
  const box = (await sticky.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(-0.5);
  expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth(page) + 0.5);
});

test('reduced motion removes running animations and transitions from key elements', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  try {
    await page.route(externalRequests(baseURL), route => route.abort());
    await page.goto(baseURL + '/');
    await showQuoteSteps(page);
    await page.getByRole('button', { name: 'Reject optional' }).click();
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    await page.locator('#truck-selection').scrollIntoViewIfNeeded();
    const running = await page.evaluate(() => document.getAnimations()
      .filter(animation => animation.playState === 'running' && (animation.effect?.getComputedTiming().iterations === Infinity
        || (Number(animation.effect?.getComputedTiming().duration) > 50)))
      .map(animation => (animation.effect as KeyframeEffect).target?.className || 'unknown'));
    expect(running).toEqual([]);
    await expect(page.locator('#truck-selection .hero-truck-surface').first()).toHaveCSS('transition-duration', '0s');
  } finally {
    await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await context.close();
  }
});

test('keyboard tab order reaches the quote form submit button', async ({ page }) => {
  await page.goto('/contact-us/');
  await showQuoteSteps(page);
  await rejectOptional(page);
  const form = page.locator('#quote-form');
  await form.scrollIntoViewIfNeeded();
  await form.locator('[name="name"]').focus();
  let reached = false;
  for (let step = 0; step < 40 && !reached; step++) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => document.activeElement?.matches('#quote-form button[type="submit"]') ?? false);
  }
  expect(reached).toBe(true);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`hero select text keeps WCAG AA contrast in the ${scheme} colour scheme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    await showQuoteSteps(page);
    await rejectOptional(page);
    const ratio = await page.locator('#heroCrew').evaluate((select: HTMLSelectElement) => {
      const parse = (value: string) => value.match(/[\d.]+/g)!.map(Number);
      let node: HTMLElement | null = select;
      let background = [255, 255, 255, 1];
      while (node) {
        const colour = parse(getComputedStyle(node).backgroundColor);
        if (colour.length < 4 || colour[3] === 1) { background = colour; break; }
        node = node.parentElement;
      }
      const luminance = (rgb: number[]) => rgb.slice(0, 3).map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
        .reduce((total, v, i) => total + v * [0.2126, 0.7152, 0.0722][i], 0);
      const [a, b] = [luminance(parse(getComputedStyle(select).color)), luminance(background)];
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
}

test('the quote form submits to the mocked endpoint only and shows the mocked rejection', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (/web3forms/.test(request.url())) requests.push(request.url()); });
  await page.goto('/contact-us/');
  await showQuoteSteps(page);
  await rejectOptional(page);
  const form = page.locator('#quote-form');
  await form.locator('input[data-package="recommend"]').check();
  await form.locator('[name="name"]').fill('QA fixture');
  await form.locator('[name="email"]').fill('qa@example.com');
  await form.locator('[name="phone"]').fill('0400000000');
  await form.locator('[name="pickup_suburb"]').fill('Norwood');
  await form.locator('[name="dropoff_suburb"]').fill('Glenelg');
  for (const name of ['move_scope', 'property_type', 'move_size', 'packing_required', 'pickup_access', 'dropoff_access']) {
    await form.locator(`[name="${name}"]`).selectOption({ index: 1 });
  }
  await form.locator('button[type="submit"]').click();
  await expect(form.locator('[data-form-feedback]')).toContainText('Fixture rejected');
  expect(requests).toEqual(['https://api.web3forms.com/submit']);
});
