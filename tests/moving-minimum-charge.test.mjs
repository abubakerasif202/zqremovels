import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ratePackages } from '../site-src/data/business.mjs';
import { calculateMovingEstimate } from '../site-src/data/pricing-math.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('each package minimum charge is four hours at the hourly rate, from the shared rates', () => {
  assert.equal(ratePackages.small.minimum.inc, 57200);
  assert.equal(ratePackages.large2.minimum.inc, 66000);
  assert.equal(ratePackages.large3.minimum.inc, 78320);
  for (const pack of Object.values(ratePackages)) {
    assert.equal(pack.minimum.inc, pack.hourly.inc * 4, pack.key);
    assert.deepEqual(pack.minimum, calculateMovingEstimate({ requestedHours: 1, ratePerHalfHour: pack.halfHour.ex }).minimum, pack.key);
  }
});

test('the prices page shows all three minimum charges beside the published rates', { skip: !existsSync(path.join(root, 'site-dist', 'removalists-adelaide-prices', 'index.html')) && 'run npm run build first' }, () => {
  const html = readFileSync(path.join(root, 'site-dist', 'removalists-adelaide-prices', 'index.html'), 'utf8');
  const table = html.match(/<table class="rate-table">\s*<caption>Published truck and crew rates[\s\S]*?<\/table>/)?.[0];
  assert.ok(table, 'published rates table');
  assert.match(table, /<th scope="col">Minimum charge<\/th>/);
  const rows = [...table.matchAll(/<tr><th scope="row">([\s\S]*?)<\/th>([\s\S]*?)<\/tr>/g)];
  assert.equal(rows.length, 3);
  for (const [row, total] of [['Small truck', '$572 inc GST'], ['2 men and a truck', '$660 inc GST'], ['3 men and a truck', '$783.20 inc GST']]) {
    const match = rows.find(([, label]) => label.includes(row));
    assert.ok(match, row);
    assert.ok(match[2].split('</td>')[2].includes(total), `${row} minimum ${total}`);
  }
  assert.match(html, /3-hour minimum \+ 1-hour call-out fee/);
  assert.match(html, /equivalent to 4 hours at (?:your|the) selected hourly rate/);
});

test('the clearance pages do not apply the moving minimum', () => {
  const dir = path.join(root, 'site-dist', 'property-clearance-adelaide', 'index.html');
  if (!existsSync(dir)) return;
  assert.doesNotMatch(readFileSync(dir, 'utf8'), /Minimum charge|\$572|\$783\.20/);
});
