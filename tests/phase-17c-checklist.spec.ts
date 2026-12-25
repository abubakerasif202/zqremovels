import { expect, test } from '@playwright/test';
import axe from 'axe-core';
import { externalRequests } from './helpers/server';
import { showQuoteSteps } from './helpers/quote-steps';

const route = '/adelaide-moving-guides/moving-house-checklist-adelaide/';
const storageKey = 'zq-moving-checklist-v1';
const dateKey = 'zq-moving-planner-date-v1';
const draftKey = 'zq-move-draft-v1';

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(externalRequests(baseURL), request => request.abort());
});

test('progress is keyboard operable, persists locally, and resets independently of the quote draft', async ({ page }) => {
  await page.goto(route);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await page.evaluate(draft => sessionStorage.setItem(draft, JSON.stringify({ scope: 'local' })), draftKey);
  const checklist = page.getByRole('region', { name: 'Practical checklist' });
  const step = checklist.getByRole('checkbox', { name: 'Mark complete: 4+ weeks: book and declutter' });
  const progress = checklist.getByRole('status');

  await expect(progress).toHaveText('0 of 6 steps complete');
  await step.focus();
  await page.keyboard.press('Space');
  await expect(step).toBeChecked();
  await expect(progress).toHaveText('1 of 6 steps complete');
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe('["4-weeks-book-and-declutter"]');

  await page.reload();
  await showQuoteSteps(page);
  await expect(step).toBeChecked();
  await expect(progress).toHaveText('1 of 6 steps complete');
  await checklist.getByRole('button', { name: 'Reset checklist' }).click();
  await expect(step).not.toBeChecked();
  await expect(progress).toHaveText('0 of 6 steps complete');
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull();
  expect(await page.evaluate(draft => sessionStorage.getItem(draft), draftKey)).toBe('{"scope":"local"}');
  await expect(checklist.getByRole('link', { name: 'Estimate your truck size' })).toHaveAttribute('href', '/#calculator');

  const box = await checklist.locator('[data-moving-checklist-control]').first().boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(box!.height).toBeGreaterThanOrEqual(24);
  await page.addScriptTag({ content: axe.source });
  const result = await page.evaluate(() => {
    const { axe: scanner } = window as Window & { axe?: Pick<typeof axe, 'run'> };
    if (!scanner) throw new Error('axe did not load');
    return scanner.run('[data-moving-checklist]');
  });
  expect(result.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)])).toEqual([]);
});

test('progress remains usable when saving the checklist is blocked', async ({ page }) => {
  await page.addInitScript(keys => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (keys.includes(name)) throw new Error('Storage simulated as unavailable');
      return write.call(this, name, value);
    };
  }, [storageKey, dateKey]);
  await page.goto(route);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const checklist = page.getByRole('region', { name: 'Practical checklist' });
  await checklist.getByRole('checkbox', { name: 'Mark complete: Essentials box' }).check();
  await checklist.getByLabel('Moving date').fill('2028-03-01');
  await expect(checklist.getByRole('status')).toHaveText('1 of 6 steps complete');
  await expect(checklist.locator('time[datetime="2028-02-29"]')).toBeVisible();
  await expect(checklist.getByText('could not be saved', { exact: false })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull();
  expect(await page.evaluate(key => localStorage.getItem(key), dateKey)).toBeNull();
});

test('the private date computes calendar milestones and prints a reduced-motion summary', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    window.print = () => { document.documentElement.dataset.printOpened = 'true'; };
  });
  await page.goto(route);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const checklist = page.getByRole('region', { name: 'Practical checklist' });
  const movingDate = checklist.getByLabel('Moving date');
  const essentials = checklist.locator('[data-moving-planner-card]').filter({
    has: page.getByRole('heading', { name: 'Essentials box' }),
  });

  await expect(checklist.locator('[data-moving-planner-target]').first()).toBeHidden();
  await movingDate.fill('2028-03-01');
  expect(await checklist.locator('[data-moving-planner-target] time').evaluateAll(times =>
    times.map(time => time.getAttribute('datetime')),
  )).toEqual(['2028-02-02', '2028-02-09', '2028-02-23', '2028-02-29', '2028-03-01', '2028-03-02']);
  await essentials.getByRole('checkbox').check();
  await expect(checklist.getByRole('progressbar')).toHaveAttribute('value', '1');
  expect(await essentials.evaluate(card =>
    getComputedStyle(card).transitionDuration.split(',').every(duration => Number.parseFloat(duration) < 0.001),
  )).toBe(true);
  await page.reload();
  await showQuoteSteps(page);
  await expect(movingDate).toHaveValue('2028-03-01');
  await expect(essentials.getByRole('checkbox')).toBeChecked();

  const print = checklist.getByRole('button', { name: 'Print plan' });
  await print.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-print-opened', 'true');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(checklist.locator('[data-moving-planner-print-date] time')).toBeVisible();
  await expect(essentials.getByText('Complete', { exact: true })).toBeVisible();
  await expect(movingDate).toBeHidden();

  await page.emulateMedia({ media: 'screen' });
  await checklist.getByRole('button', { name: 'Reset checklist' }).click();
  await expect(movingDate).toHaveValue('');
  await expect(checklist.locator('[data-moving-planner-target]').first()).toBeHidden();
  expect(await page.evaluate(key => localStorage.getItem(key), dateKey)).toBeNull();
});

test('malformed saved progress and a non-existent calendar date can be replaced', async ({ page }) => {
  await page.goto(route);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await page.evaluate(([progress, date]) => {
    localStorage.setItem(progress, '{broken');
    localStorage.setItem(date, '2027-02-29');
  }, [storageKey, dateKey]);
  await page.reload();
  await showQuoteSteps(page);

  const checklist = page.getByRole('region', { name: 'Practical checklist' });
  const movingDate = checklist.getByLabel('Moving date');
  await expect(movingDate).toHaveValue('');
  await expect(checklist.getByRole('status')).toHaveText('0 of 6 steps complete');
  await movingDate.fill('2027-03-01');
  await checklist.getByRole('checkbox', { name: 'Mark complete: Essentials box' }).check();
  expect(await page.evaluate(([progress, date]) => [localStorage.getItem(progress), localStorage.getItem(date)], [storageKey, dateKey]))
    .toEqual(['["essentials-box"]', '2027-03-01']);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the existing checklist and quote path remain visible without inert controls', async ({ page }) => {
    await page.goto(route);
    await showQuoteSteps(page);
    const checklist = page.getByRole('region', { name: 'Practical checklist' });
    await expect(checklist.getByRole('heading', { name: '4+ weeks: book and declutter' })).toBeVisible();
    await expect(checklist.getByRole('heading', { name: 'After the move' })).toBeVisible();
    await expect(checklist.getByRole('checkbox')).toHaveCount(0);
    await expect(checklist.getByLabel('Moving date')).toBeHidden();
    await expect(checklist.getByRole('button', { name: 'Print plan' })).toHaveCount(0);
    await expect(checklist.getByRole('button', { name: 'Reset checklist' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Get My Moving Quote' }).first()).toHaveAttribute('href', '/contact-us/#quote-form');
  });
});

test('the checklist enhancement is absent from nearby guides', async ({ page }) => {
  await page.goto('/adelaide-moving-guides/apartment-moving-tips-adelaide/');
  await showQuoteSteps(page);
  await expect(page.locator('[data-moving-checklist]')).toHaveCount(0);
});
