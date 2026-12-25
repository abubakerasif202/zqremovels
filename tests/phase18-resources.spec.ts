import { expect, test, type Page } from '@playwright/test';
import { externalRequests } from './helpers/server';
import { showQuoteSteps } from './helpers/quote-steps';

const packingPath = '/packing-services-adelaide/';
const budgetPath = '/removalists-adelaide-prices/';
const officePath = '/adelaide-moving-guides/office-relocation-checklist-adelaide/';
const clearancePath = '/property-clearance-adelaide/';
const downsizingPath = '/downsizing-services-adelaide/';

async function open(page: Page, path: string, id: string) {
  await page.goto(path);
  await showQuoteSteps(page);
  const tool = page.locator(`#${id}`);
  await tool.scrollIntoViewIfNeeded();
  const dismiss = page.getByRole('button', { name: 'Reject optional' });
  if (await dismiss.isVisible()) await dismiss.click();
  return tool;
}

test.beforeEach(async ({ page, baseURL }) => {
  const external = externalRequests(baseURL);
  await page.route(url => url.protocol.startsWith('http'), route =>
    external(new URL(route.request().url())) || route.request().method() !== 'GET'
      ? route.abort() : route.continue());
});

test('packing estimator loads once, handles native validation, and resets its saved inputs', async ({ page }) => {
  const bundles: string[] = [];
  page.on('request', request => {
    if (/\/planning\/packing-\w+\.mjs$/.test(request.url())) bundles.push(request.url());
  });
  const tool = await open(page, packingPath, 'packing-estimator');
  const submit = tool.getByRole('button', { name: 'Estimate materials' });
  await submit.click();
  await expect(tool.locator('[data-packing-results]')).toBeHidden();
  await tool.locator('[name=property]').selectOption('unit');
  await tool.locator('[name=rooms]').fill('2');
  await tool.locator('[name=kitchen]').selectOption('typical');
  await tool.locator('[name=fragile]').selectOption('some');
  await submit.focus();
  await page.keyboard.press('Enter');
  await expect(tool.locator('[data-packing-total]')).toHaveText('Total cartons: 22');
  expect(bundles).toHaveLength(1);
  const box = await tool.locator('[data-packing-results]').boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await tool.locator('[data-packing-results]').evaluate(node => getComputedStyle(node).animationName)).toBe('none');
  await page.reload();
  await showQuoteSteps(page);
  await tool.scrollIntoViewIfNeeded();
  await expect(tool.locator('[name=rooms]')).toHaveValue('2');
  await tool.getByRole('button', { name: 'Reset' }).click();
  await expect(tool.locator('[name=rooms]')).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('zq-packing-inputs-v1'))).toBeNull();
});

test('budget uses approved minimums and tolerates corrupted or unavailable storage', async ({ page }) => {
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    Storage.prototype.getItem = function (name) {
      return name === 'zq-budget-inputs-v1' ? '{broken' : get.call(this, name);
    };
    Storage.prototype.setItem = function (name, value) {
      if (name === 'zq-budget-inputs-v1') throw new Error('Storage unavailable');
      return set.call(this, name, value);
    };
  });
  const tool = await open(page, budgetPath, 'budget-planner');
  await tool.locator('[name=hours]').fill('1');
  for (const [crew, total] of Object.entries({ small: '$572', large2: '$660', large3: '$783.20' })) {
    await tool.locator('[name=truck]').selectOption(crew);
    await tool.getByRole('button', { name: 'Estimate moving budget' }).click();
    await expect(tool.locator('[data-budget-value=total]')).toHaveText(total);
  }
  await expect(tool.locator('[data-budget-value=callOut]')).toHaveText('$195.80 incl. GST ($178 ex GST)');
  expect(await tool.locator('[data-budget-results]').evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
});

test('area finder filters the grouped canonical directory and clears search', async ({ page }) => {
  const tool = await open(page, '/removalists-adelaide/', 'service-area-finder');
  await tool.getByRole('searchbox').fill('salisbury');
  await expect(tool.getByRole('link', { name: 'Salisbury', exact: true })).toHaveAttribute('href', '/removalists-salisbury/');
  await expect(tool.getByRole('link', { name: 'Munno Para', exact: true })).toBeHidden();
  await tool.getByRole('searchbox').fill('***');
  await expect(tool.getByRole('status')).toContainText('No matching guide');
  await tool.getByRole('button', { name: 'Clear search' }).click();
  await expect(tool.getByRole('link', { name: 'Munno Para', exact: true })).toBeVisible();
});

test('failed module leaves advice visible and offers reload recovery', async ({ page }) => {
  await page.route('**/planning/packing-*.mjs', route => route.abort());
  const tool = await open(page, packingPath, 'packing-estimator');
  await expect(tool.locator('[data-planning-error]')).toBeVisible();
  await expect(tool.locator('[data-packing-form]')).toBeHidden();
  await expect(tool.getByText('adjustable planning estimate', { exact: false })).toBeVisible();
  await page.unroute('**/planning/packing-*.mjs');
  await page.reload();
  await showQuoteSteps(page);
  await tool.scrollIntoViewIfNeeded();
  await expect(tool.locator('[data-packing-form]')).toBeVisible();
});

test('office summary stays local until explicit quote transfer', async ({ page }) => {
  const submissions: string[] = [];
  page.on('request', request => {
    if (request.method() === 'POST') submissions.push(request.url());
  });
  const tool = await open(page, officePath, 'office-planner');
  const draftKey = 'zq-move-draft-v1';
  await page.evaluate(key => sessionStorage.setItem(key, JSON.stringify({
    pickup: 'Unley', scope: 'local', package: 'small',
  })), draftKey);
  await tool.locator('[name=restart]').fill('Dispatch restarts first');
  await tool.getByRole('button', { name: 'Build summary' }).click();
  await expect(tool.locator('[data-planning-brief]')).toHaveValue(/Dispatch restarts first/);
  await page.goto('/contact-us/#quote-form');
  await showQuoteSteps(page);
  await expect(page.locator('textarea[name=message]')).toHaveValue('');
  await page.goBack();
  await showQuoteSteps(page);
  await tool.scrollIntoViewIfNeeded();
  await expect(tool.locator('[name=restart]')).toHaveValue('Dispatch restarts first');
  await tool.locator('[data-send-brief]').click();
  await expect(page.getByText('Your office planner brief is waiting', { exact: false })).toBeVisible();
  await expect(page.locator('#quote-form [data-package=small]')).toBeChecked();
  const notes = page.locator('textarea[name=message]');
  await expect(notes).toHaveValue('');
  await showQuoteSteps(page);
  await notes.fill('Keep my existing notes.');
  await page.locator('#quote-form [name=move_scope]').selectOption('office-relocation');
  await expect(notes).toHaveValue(/Keep my existing notes\.[\s\S]*Dispatch restarts first/);
  await expect(page.locator('#quote-form [name=pickup_suburb]')).toHaveValue('Unley');
  expect(submissions).toEqual([]);
});

test('clearance mode gates both routes and links; enabled tools prepare rather than price a clearance', async ({ page, request }) => {
  const enabled = (await request.get(clearancePath)).ok();
  if (!enabled) {
    await page.goto('/adelaide-moving-guides/');
    await showQuoteSteps(page);
    await expect(page.locator('a[href*="#clearance-planner"], a[href*="#downsizing-planner"]')).toHaveCount(0);
    await page.goto('/apartment-removalists-adelaide/');
    await showQuoteSteps(page);
    await expect(page.locator('.planning-context a[href$="#guide-practical-planning"]')).toBeVisible();
    await page.goto('/furniture-removalists-adelaide/');
    await showQuoteSteps(page);
    await expect(page.locator('.planning-context a[href$="#packing-estimator"]')).toBeVisible();
    return;
  }
  const clearance = await open(page, clearancePath, 'clearance-planner');
  await clearance.locator('[name=retain]').fill('Family albums stay');
  await clearance.getByRole('button', { name: 'Build summary' }).click();
  await expect(clearance.locator('[data-planning-brief]')).toHaveValue(/Family albums stay/);
  await clearance.locator('[data-send-brief]').click();
  await expect(page.locator('textarea[name=notes]')).toHaveValue(/Family albums stay/);
  await page.addInitScript(() => { window.print = () => {}; });
  const downsizing = await open(page, downsizingPath, 'downsizing-planner');
  await downsizing.locator('[name=item1]').fill('Photo albums');
  await downsizing.getByRole('button', { name: 'Build summary' }).click();
  await expect(downsizing.locator('[data-planning-brief]')).toHaveValue(/Photo albums.*hold/is);
  await downsizing.locator('[data-print-brief]').click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('body > .planning-print-summary')).toContainText(/Photo albums.*hold/i);
  await expect(page.locator('body > .planning-print-summary')).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await downsizing.getByRole('button', { name: 'Reset planner' }).click();
  await expect(downsizing.locator('[name=item1]')).toHaveValue('');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('area links, packing guidance and the existing quote link still work', async ({ page }) => {
    await page.goto('/removalists-adelaide/');
    await showQuoteSteps(page);
    await expect(page.locator('#service-area-finder a[href="/removalists-salisbury/"]')).toBeVisible();
    await page.goto(packingPath);
    await showQuoteSteps(page);
    await expect(page.locator('#packing-estimator').getByText(/Start with a room-by-room inventory/)).toBeVisible();
    await expect(page.locator('#packing-estimator [data-packing-form]')).toBeHidden();
  });
});

test('planner summaries can be copied, with a fallback when the clipboard is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    const copied: string[] = [];
    Object.assign(window, { zqCopied: copied });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => {
        if (document.documentElement.dataset.blockClipboard) throw new Error('blocked');
        copied.push(text);
      } },
    });
  });
  const tool = await open(page, officePath, 'office-planner');
  await expect(tool.getByRole('button', { name: 'Copy summary' })).toBeVisible();
  await tool.locator('input[type=text], input:not([type])').first().fill('12 desks');
  await tool.getByRole('button', { name: 'Copy summary' }).click();
  await expect(tool.locator('[data-planning-status]')).toHaveText('Summary copied.');
  const brief = await tool.locator('[data-planning-brief]').inputValue();
  expect(await page.evaluate(() => (window as unknown as { zqCopied: string[] }).zqCopied)).toEqual([brief]);
  await page.evaluate(() => { document.documentElement.dataset.blockClipboard = '1'; });
  await tool.getByRole('button', { name: 'Copy summary' }).click();
  await expect(tool.locator('[data-planning-status]')).toHaveText('Copying is unavailable. Select the summary and copy it.');
  await tool.getByRole('button', { name: 'Build summary' }).click();
  await expect(tool.locator('[data-planning-status]')).toHaveText('Your planning summary is ready to review.');
  await tool.getByRole('button', { name: 'Reset planner' }).click();
  await expect(tool.locator('[data-planning-status]')).toHaveText('Planner cleared.');
});
