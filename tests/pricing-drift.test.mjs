// Pricing drift guard over the generated output, so run `npm run build` first.
// Approved amounts are derived from site-src/data/business.mjs: the ex-GST package rates (small truck $65, large truck
// + 2 movers $75, large truck + 3 movers $89 per 30 minutes) and their GST-inclusive amounts ($71.50, $82.50, $97.90).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { formatMoney, movingRates, ratePackages } from '../site-src/data/business.mjs';
import { visibleText } from './helpers/html-text.mjs';

const dist = path.resolve('site-dist');
const packs = Object.values(ratePackages);
const HALF_HOUR = new Set(packs.flatMap((pack) => [pack.halfHour.ex, pack.halfHour.inc]));
const HOURLY = new Set(packs.flatMap((pack) => [pack.hourly.ex, pack.hourly.inc]));
const { small, large2, large3 } = ratePackages;
// Regex alternations for the small-truck and large-truck half-hour amounts, ex and inc GST ("65|71\.50").
const alternation = (...cents) => cents.map((value) => formatMoney(value).slice(1).replace('.', '\\.')).join('|');
const SMALL = alternation(small.halfHour.ex, small.halfHour.inc);
const LARGE = alternation(large2.halfHour.ex, large2.halfHour.inc, large3.halfHour.ex, large3.halfHour.inc);

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const files = walk(dist).filter((file) => /\.(html|txt|md)$/.test(file));
const htmlFiles = files.filter((file) => file.endsWith('.html'));
const name = (file) => path.relative(dist, file).replace(/\\/g, '/');
const decode = (value) => value.replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
// Dollar amounts (in cents, decimals included) directly followed by a rate unit, optionally after "inc GST"/"ex GST".
const amounts = (text, unit) => [...text.matchAll(new RegExp(`\\$(\\d+)(?:\\.(\\d{2}))?\\s*(?:(?:inc|ex) GST\\s*)?(?:${unit})`, 'gi'))]
  .map((m) => Number(m[1]) * 100 + Number(m[2] || 0));
// A passage quoting a large-truck half-hour rate must say it is the large truck, or show the small-truck rate too.
const isIncomplete = (text) => new RegExp(`\\$(${LARGE})(?![\\d.])`).test(text)
  && !new RegExp(`\\$(${SMALL})(?![\\d.])`).test(text)
  && !/large[- ]truck/i.test(text);

test('every published half-hour and hourly rate is an approved amount', () => {
  const drift = [];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const amount of amounts(text, 'per 30 min(?:ute)?s?|/\\s*30\\s*min')) {
      if (!HALF_HOUR.has(amount)) drift.push(`${name(file)}: ${formatMoney(amount)} per 30 minutes`);
    }
    for (const amount of amounts(text, 'per hour|/\\s*hr|/\\s*hour')) {
      if (!HOURLY.has(amount)) drift.push(`${name(file)}: ${formatMoney(amount)} per hour`);
    }
  }
  assert.deepEqual(drift, []);
});

test('the drift reader handles GST-inclusive decimal amounts', () => {
  assert.deepEqual(amounts('$71.50 per 30 minutes inc GST, $195.80 / hr, $75 ex GST per 30 min', 'per 30 min(?:ute)?s?|/\\s*30\\s*min'), [7150, 7500]);
  assert.deepEqual(amounts('$195.80 / hr', 'per hour|/\\s*hr|/\\s*hour'), [19580]);
  assert.ok(isIncomplete('2 movers $82.50 per 30 minutes inc GST'));
  assert.ok(!isIncomplete('Large truck: $82.50 per 30 minutes inc GST'));
});

test('no page lists large-truck rates as if they were the complete price list', () => {
  const offenders = htmlFiles.filter((file) => {
    const html = readFileSync(file, 'utf8');
    return isIncomplete(decode(visibleText(html.match(/<main[\s\S]*?<\/main>/i)?.[0] || '')));
  }).map(name);
  assert.deepEqual(offenders, []);
});

test('meta descriptions and FAQ answers are scoped or complete', () => {
  const offenders = [];
  const two = formatMoney(large2.halfHour.inc).replace('.', '\\.');
  const three = formatMoney(large3.halfHour.inc).replace('.', '\\.');
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    const description = decode(html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i)?.[1] || '');
    // A snippet may quote a crew package, but must tie each price to its crew and never present a large-truck rate as the starting price.
    const crewTied = new RegExp(`2 men[^.$]*\\${two}[^$]*3 men[^.$]*\\${three}`, 'i').test(description) || new RegExp(`2 men \\+ truck \\${two}`, 'i').test(description);
    if ((isIncomplete(description) && !crewTied) || new RegExp(`from \\$(${LARGE})(?![\\d.])`, 'i').test(description)) offenders.push(`${name(file)} description: ${description}`);
    for (const [, json] of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      const data = JSON.parse(json);
      for (const node of data['@graph'] || [data]) {
        if (![].concat(node['@type']).includes('FAQPage')) continue;
        for (const question of node.mainEntity || []) {
          const answer = question.acceptedAnswer?.text || '';
          if (isIncomplete(answer)) offenders.push(`${name(file)} FAQ: ${answer}`);
        }
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test('machine-readable pricing files publish all three packages and the call-out charge', () => {
  for (const file of ['pricing.md', 'llms.txt', 'llms-full.txt']) {
    const text = readFileSync(path.join(dist, file), 'utf8');
    for (const rate of [movingRates.smallTruck, movingRates.twoMenAndTruck, movingRates.threeMenAndTruck]) {
      assert.ok(text.includes(rate), `${file} is missing ${rate}`);
    }
    assert.ok(text.includes(movingRates.travelCharge), `${file} is missing the call-out charge`);
  }
  const pricing = readFileSync(path.join(dist, 'pricing.md'), 'utf8');
  for (const rate of [movingRates.smallTruckHourly, movingRates.twoMenAndTruckHourly, movingRates.threeMenAndTruckHourly]) {
    assert.ok(pricing.includes(rate), `pricing.md is missing ${rate}`);
  }
});

test('every quote form offers all three approved packages without preselecting one', () => {
  let forms = 0;
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    for (const [form] of html.matchAll(/<form\b[^>]*data-quote-form="quote"[^>]*>[\s\S]*?<\/form>/gi)) {
      if (!form.includes('name="crew_package"')) continue;
      forms += 1;
      for (const rate of [movingRates.smallTruckCompact, movingRates.twoMenAndTruckCompact, movingRates.threeMenAndTruckCompact]) {
        assert.ok(decode(form).includes(rate), `${name(file)} form is missing ${rate}`);
      }
      assert.doesNotMatch(form, /name="crew_package"[^>]*checked/i, name(file));
    }
  }
  assert.ok(forms >= 3, `expected at least three quote forms, found ${forms}`);
});
