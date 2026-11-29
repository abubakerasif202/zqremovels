// Pricing drift guard over the generated output, so run `npm run build` first.
// Approved: small truck $65, large truck + 2 movers $75, large truck + 3 movers $89 per 30 minutes.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { movingRates } from '../site-src/data/business.mjs';
import { visibleText } from './helpers/html-text.mjs';

const dist = path.resolve('site-dist');
const HALF_HOUR = [65, 75, 89];
const HOURLY = [130, 150, 178];

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const files = walk(dist).filter((file) => /\.(html|txt|md)$/.test(file));
const htmlFiles = files.filter((file) => file.endsWith('.html'));
const name = (file) => path.relative(dist, file).replace(/\\/g, '/');
const decode = (value) => value.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');
const amounts = (text, unit) => [...text.matchAll(new RegExp(`\\$(\\d+)\\s*(?:${unit})`, 'gi'))].map((m) => Number(m[1]));
// A passage quoting a large-truck half-hour rate must say it is the large truck, or show the small-truck rate too.
const isIncomplete = (text) => /\$(75|89)\b/.test(text) && !/\$65\b/.test(text) && !/large[- ]truck/i.test(text);

test('every published half-hour and hourly rate is an approved amount', () => {
  const drift = [];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const amount of amounts(text, 'per 30 min(?:ute)?s?|/\\s*30\\s*min')) {
      if (!HALF_HOUR.includes(amount)) drift.push(`${name(file)}: $${amount} per 30 minutes`);
    }
    for (const amount of amounts(text, 'per hour|/\\s*hr|/\\s*hour')) {
      if (!HOURLY.includes(amount)) drift.push(`${name(file)}: $${amount} per hour`);
    }
  }
  assert.deepEqual(drift, []);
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
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    const description = decode(html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i)?.[1] || '');
    // A snippet may quote a crew package, but must tie each price to its crew and never present $75 as the starting price.
    const crewTied = /2 men[^.$]*\$75[^$]*3 men[^.$]*\$89/i.test(description) || /2 men \+ truck \$75/i.test(description);
    if ((isIncomplete(description) && !crewTied) || /from \$(75|89)\b/i.test(description)) offenders.push(`${name(file)} description: ${description}`);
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
    for (const rate of HALF_HOUR) assert.match(text, new RegExp(`\\$${rate}\\b`), `${file} is missing $${rate}`);
    assert.ok(text.includes(movingRates.travelCharge), `${file} is missing the call-out charge`);
  }
  const pricing = readFileSync(path.join(dist, 'pricing.md'), 'utf8');
  for (const rate of HOURLY) assert.match(pricing, new RegExp(`\\$${rate} per hour`), `pricing.md is missing $${rate} per hour`);
});

test('every quote form offers all three approved packages without preselecting one', () => {
  let forms = 0;
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    for (const [form] of html.matchAll(/<form\b[^>]*data-quote-form="quote"[^>]*>[\s\S]*?<\/form>/gi)) {
      if (!form.includes('name="crew_package"')) continue;
      forms += 1;
      for (const rate of HALF_HOUR) assert.match(form, new RegExp(`\\$${rate} / 30 min`), `${name(file)} form is missing $${rate}`);
      assert.doesNotMatch(form, /name="crew_package"[^>]*checked/i, name(file));
    }
  }
  assert.ok(forms >= 3, `expected at least three quote forms, found ${forms}`);
});
