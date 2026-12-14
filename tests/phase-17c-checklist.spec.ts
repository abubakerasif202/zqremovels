import { expect, test } from '@playwright/test';
import axe from 'axe-core';
import { externalRequests } from './helpers/server';

const route = '/adelaide-moving-guides/moving-house-checklist-adelaide/';
const storageKey = 'zq-moving-checklist-v1';
const draftKey = 'zq-move-draft-v1';

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(externalRequests(baseURL), request => request.abort());
});

test('progress is keyboard operable, persists locally, and resets independently of the quote draft', async ({ page }) => {
  await page.goto(route);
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
  await page.addInitScript(key => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new Error('Storage simulated as unavailable');
      return write.call(this, name, value);
    };
  }, storageKey);
  await page.goto(route);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const checklist = page.getByRole('region', { name: 'Practical checklist' });
  await checklist.getByRole('checkbox', { name: 'Mark complete: Essentials box' }).check();
  await expect(checklist.getByRole('status')).toHaveText('1 of 6 steps complete');
  await expect(checklist.getByText('could not be saved', { exact: false })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the existing checklist and quote path remain visible without inert controls', async ({ page }) => {
    await page.goto(route);
    const checklist = page.getByRole('region', { name: 'Practical checklist' });
    await expect(checklist.getByRole('heading', { name: '4+ weeks: book and declutter' })).toBeVisible();
    await expect(checklist.getByRole('heading', { name: 'After the move' })).toBeVisible();
    await expect(checklist.getByRole('checkbox')).toHaveCount(0);
    await expect(checklist.getByRole('button', { name: 'Reset checklist' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Get My Moving Quote' }).first()).toHaveAttribute('href', '/contact-us/#quote-form');
  });
});

test('the checklist enhancement is absent from nearby guides', async ({ page }) => {
  await page.goto('/adelaide-moving-guides/apartment-moving-tips-adelaide/');
  await expect(page.locator('[data-moving-checklist]')).toHaveCount(0);
});
