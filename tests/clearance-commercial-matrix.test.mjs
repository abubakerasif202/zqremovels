import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { calculateClearanceQuote } from '../lib/clearance/pricing.server.mjs';

const privateMatrixPath = process.env.ZQ_CLEARANCE_PRIVATE_MATRIX?.trim();
const adsDocumentPath = new URL('../docs/clearance-expansion/11-google-ads-strategy.md', import.meta.url);
const expectedScopes = [
  'Single furniture collection', 'Partial property clearance', 'Garage clearance',
  'Shed clearance', 'Studio clearance', 'One-bedroom property', 'Two-bedroom property',
  'Three-bedroom property', 'Four-bedroom property', 'Five-bedroom property',
  'Deceased estate', 'Senior downsizing', 'Rental property clearance', 'Office clearance',
  'Commercial premises', 'Large-scale / specialist assessment',
];

function tableRows(content) {
  const matrix = content.match(/<!-- start: quote matrix -->\r?\n([\s\S]*?)<!-- end: quote matrix -->/);
  assert.ok(matrix, 'Expected the internal quote matrix block');
  return matrix[1].trim().split(/\r?\n/).slice(2)
    .map(line => line.split('|').slice(1, -1).map(field => field.trim()));
}

function cents(amount) {
  assert.match(amount, /^\d+(?:\.\d{2})?$/);
  const [dollars, fraction = '00'] = amount.split('.');
  return Number(dollars) * 100 + Number(fraction);
}

function scenario(costs, contingency, margin) {
  const parts = costs.split(' + ');
  assert.equal(parts.length, 2);
  const [operating, disposal] = parts.map(cents);
  return calculateClearanceQuote({
    // The worksheet records these as one illustrative operating subtotal and
    // one disposal allowance. Real job costing itemises both separately.
    labourExCents: operating,
    transportExCents: 0,
    equipmentExCents: 0,
    sortingExCents: 0,
    handlingExCents: 0,
    accessExCents: 0,
    subcontractorExCents: 0,
    cleaningExCents: 0,
    wasteLoads: [{ classification: 'Illustrative allowance', billing: { basis: 'fixed', amountExCents: disposal } }],
  }, { gstBps: 1_000, contingencyBps: contingency, grossMarginBps: margin });
}

test('commercial matrix covers all 16 scopes with worksheet-verified contingency, margin and GST', {
  skip: !privateMatrixPath && 'Set ZQ_CLEARANCE_PRIVATE_MATRIX to verify the confidential local worksheet.',
}, async () => {
  const rows = tableRows(await readFile(privateMatrixPath, 'utf8'));
  assert.deepEqual(rows.map(([name]) => name), expectedScopes);
  for (const row of rows) {
    const [name, lowCosts, typicalCosts, highCosts, policy, reserve, minimum, typical, lowHigh, customer, reference, assessment] = row;
    assert.equal(row.length, 12, name);
    assert.match(policy, /^\d+% \/ \d+%$/);
    const [reserveRate, margin] = policy.split(' / ').map(value => Number.parseInt(value, 10) * 100);
    const low = scenario(lowCosts, reserveRate, margin);
    const mid = scenario(typicalCosts, reserveRate, margin);
    const high = scenario(highCosts, reserveRate, margin);
    assert.deepEqual([cents(reserve), cents(minimum), cents(typical), cents(customer)],
      [mid.contingencyExCents, low.exCents, mid.exCents, mid.totalCents], name);
    assert.deepEqual(lowHigh.split('–').map(cents), [low.totalCents, high.totalCents], name);
    assert.ok(low.totalCents < mid.totalCents && mid.totalCents < high.totalCents, name);
    assert.ok((mid.exCents - mid.netCostExCents) * 10_000 >= mid.exCents * margin, name);
    assert.notEqual(reference, '', name);
    assert.notEqual(assessment, '', name);
  }
});


test('each of six launch RSAs has accurate asset lengths and a dedicated final URL', async () => {
  const ads = await readFile(adsDocumentPath, 'utf8');
  const expectedPaths = [
    'house-clearance-adelaide', 'deceased-estate-clearance-adelaide',
    'property-clearance-adelaide', 'furniture-disposal-adelaide',
    'downsizing-services-adelaide', 'garage-clearance-adelaide',
  ];
  const groups = ads.split(/^### RSA \d+ — .+$/m).slice(1);
  assert.equal(groups.length, expectedPaths.length);
  function checkAssets(assets, count, limit) {
    const rows = assets.trim().split(/\r?\n/);
    assert.equal(rows.length, count);
    const unique = new Set();
    for (const [index, line] of rows.entries()) {
      const match = line.match(/^(\d+)\. (.+) \((\d+)\)$/);
      assert.ok(match, line);
      const [, itemNumber, asset, printedLength] = match;
      assert.equal(Number(itemNumber), index + 1);
      assert.equal(asset.length, Number(printedLength), line);
      assert.ok(asset.length <= limit, line);
      unique.add(asset.toLowerCase());
    }
    assert.equal(unique.size, count);
  }
  groups.forEach((group, index) => {
    const [target, assets] = group.split('Headlines:');
    assert.ok(target.includes(`https://zqremovalsadelaide.com.au/${expectedPaths[index]}/`));
    assert.ok(target.includes('Pinning: none'));
    const [headlines, descriptions] = assets.split('Descriptions:');
    checkAssets(headlines, 15, 30);
    checkAssets(descriptions.split(/^## /m)[0], 4, 90);
  });
});
