import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { movingRates } from '../site-src/data/business.mjs';

const read = (route) => fs.readFileSync(path.resolve('site-dist', route, 'index.html'), 'utf8');
const prices = 'removalists-adelaide-prices';
const costGuide = 'adelaide-moving-guides/removalists-cost-adelaide';

test('the price page links the budget planner directly under the rate table', () => {
  const html = read(prices);
  const table = html.indexOf('<table', html.indexOf('Adelaide removalist rates'));
  const link = html.indexOf('href="#budget-planner"', table);
  const nextSection = html.indexOf('Rates are charged in 30-minute increments');
  assert.ok(table > 0 && link > table && link < nextSection, 'link sits between the rate table and the billing section');
  assert.match(html, /id="budget-planner"/);
});

test('approved rates, half-hour billing, GST, minimum and call-out stay on both pricing pages', () => {
  for (const route of [prices, costGuide]) {
    const html = read(route).replaceAll('&amp;', '&');
    assert.ok(html.includes(movingRates.policyFull) || html.includes(movingRates.policyCompact), `${route} states the policy`);
  }
  const html = read(prices);
  for (const rate of [movingRates.smallTruck, movingRates.twoMenAndTruck, movingRates.threeMenAndTruck]) {
    assert.ok(html.includes(rate), `price page shows ${rate}`);
  }
});

test('packing and checklist pages link the budget planner', () => {
  for (const route of ['packing-services-adelaide', 'adelaide-moving-guides/moving-house-checklist-adelaide']) {
    assert.match(read(route), /href="\/removalists-adelaide-prices\/#budget-planner"/, route);
  }
});
