// GST-correct pricing (owner-confirmed 2026-11-30): the advertised package rates EXCLUDE GST.
// Unit checks run on the shared pricing source; the built-output guards read site-dist, so run `npm run build` first.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  formatMoney,
  gstOnExCents,
  movingRates,
  priceLines,
  quotePackageValue,
  RATE_EX_GST_CENTS,
  ratePackages,
} from '../site-src/data/business.mjs';
import { calculateMovingEstimate, calculatorEstimate, CALCULATOR_TIERS } from '../site-src/data/pricing-math.mjs';
import { dollarAmounts, decodeEntities, htmlPassages } from './helpers/price-passages.mjs';

const root = path.resolve('.');
const dist = path.join(root, 'site-dist');
const read = (file) => readFileSync(path.join(root, file), 'utf8');

// Every ex-GST amount the site derives from the rates: per 30 minutes and per hour (the call-out equals one hour).
const EX_RATE_CENTS = new Set(Object.values(ratePackages).flatMap((pack) => [pack.halfHour.ex, pack.hourly.ex]));

test('the published table matches the owner-confirmed ex-GST rates and their derived GST-inclusive amounts', () => {
  assert.deepEqual({ ...RATE_EX_GST_CENTS }, { small: 6500, large2: 7500, large3: 8900 });
  const table = Object.fromEntries(Object.entries(ratePackages).map(([key, pack]) => [key, {
    halfHourEx: pack.halfHour.ex, halfHourInc: pack.halfHour.inc, hourlyEx: pack.hourly.ex, hourlyInc: pack.hourly.inc, callOutInc: pack.callOut.inc,
  }]));
  assert.deepEqual(table, {
    small: { halfHourEx: 6500, halfHourInc: 7150, hourlyEx: 13000, hourlyInc: 14300, callOutInc: 14300 },
    large2: { halfHourEx: 7500, halfHourInc: 8250, hourlyEx: 15000, hourlyInc: 16500, callOutInc: 16500 },
    large3: { halfHourEx: 8900, halfHourInc: 9790, hourlyEx: 17800, hourlyInc: 19580, callOutInc: 19580 },
  });
});

test('GST is 10% of the ex-GST cents, rounded to the nearest cent, and applied once', () => {
  assert.equal(gstOnExCents(17800), 1780);
  assert.equal(gstOnExCents(12345), 1235);
  assert.equal(gstOnExCents(12344), 1234);
  assert.equal(gstOnExCents(0), 0);
  assert.deepEqual(priceLines(17800), { ex: 17800, gst: 1780, inc: 19580 });
  for (const pack of Object.values(ratePackages)) {
    assert.equal(pack.halfHour.inc - pack.halfHour.ex, pack.halfHour.gst);
    assert.notEqual(priceLines(pack.halfHour.inc).inc, pack.halfHour.inc, 'priceLines must only receive ex-GST amounts');
  }
  assert.throws(() => gstOnExCents(65.5), TypeError);
  assert.throws(() => gstOnExCents(-1), TypeError);
});

test('one money formatter: whole dollars without decimals, otherwise exactly two decimals', () => {
  assert.equal(formatMoney(14300), '$143');
  assert.equal(formatMoney(7150), '$71.50');
  assert.equal(formatMoney(19580), '$195.80');
  assert.equal(formatMoney(9790), '$97.90');
  assert.equal(formatMoney(5), '$0.05');
  assert.equal(formatMoney(117480), '$1,174.80');
  assert.throws(() => formatMoney(71.5), TypeError);
});

test('rate phrases lead with the GST-inclusive figure and label the ex-GST figure', () => {
  assert.equal(movingRates.smallTruck, '$71.50 per 30 minutes inc GST ($65 ex GST)');
  assert.equal(movingRates.twoMenAndTruck, '$82.50 per 30 minutes inc GST ($75 ex GST)');
  assert.equal(movingRates.threeMenAndTruck, '$97.90 per 30 minutes inc GST ($89 ex GST)');
  assert.equal(movingRates.threeMenAndTruckHourly, '$195.80 per hour inc GST ($178 ex GST)');
  assert.equal(movingRates.smallTruckShort, '$71.50/30 Min inc GST');
  assert.equal(movingRates.priceRange, '$71.50-$97.90 per 30 minutes inc GST. 3-hour minimum + 1-hour call-out fee.');
  assert.ok(movingRates.travelCharge.includes(movingRates.policyFull));
  assert.match(movingRates.travelCharge, /one hour of the selected rate \(\$143, \$165 or \$195\.80 inc GST\)/);
  assert.doesNotMatch(movingRates.largeTruckSummary, /\$71\.50|\$65\b|\$143/);
  assert.equal(quotePackageValue('small'), 'Small truck, crew confirmed with quote — $71.50 / 30 min inc GST ($65 ex GST)');
  assert.equal(quotePackageValue('large3'), '3 Men + Truck — $97.90 / 30 min inc GST ($89 ex GST)');
});

test('standard hourly estimates apply the minimum and exactly one call-out at every approved package rate', () => {
  for (const ratePerHalfHour of Object.values(RATE_EX_GST_CENTS)) {
    for (const [requestedHours, billedHours] of [[1, 3], [2, 3], [3, 3], [3.5, 3.5], [3.26, 3.5], [4, 4], [5, 5]]) {
      const estimate = calculateMovingEstimate({ requestedHours, ratePerHalfHour });
      assert.equal(estimate.requestedHours, requestedHours);
      assert.equal(estimate.billedHours, billedHours);
      assert.equal(estimate.minimum.ex, ratePerHalfHour * 8);
      assert.equal(estimate.moving.ex, ratePerHalfHour * billedHours * 2);
      assert.equal(estimate.callOut.ex, ratePerHalfHour * 2);
      assert.deepEqual(estimate.total, priceLines(estimate.moving.ex + estimate.callOut.ex));
    }
  }
  for (const requestedHours of [undefined, null, '', '3', 0, -1, NaN, Infinity]) {
    assert.equal(calculateMovingEstimate({ requestedHours, ratePerHalfHour: RATE_EX_GST_CENTS.large2 }), null);
  }
  assert.equal(calculateMovingEstimate(), null);
});

test('calculator: ex-GST subtotal from half-hours x rate, GST once on the subtotal, total inc GST', () => {
  assert.equal(calculatorEstimate({ totalM3: 0, ratesExCents: RATE_EX_GST_CENTS }), null);

  const small = calculatorEstimate({ totalM3: 12, access: 'easy', ratesExCents: RATE_EX_GST_CENTS });
  assert.equal(small.truckName, '4.5T Truck + 2 Men');
  assert.equal(small.packageKey, 'large2');
  assert.deepEqual([small.minHours, small.maxHours], [2, 3]);
  // A 2–3h moving estimate is charged at the three-hour minimum, then one call-out.
  assert.deepEqual([small.billedMinHours, small.billedMaxHours], [3, 3]);
  assert.deepEqual(small.callOut, { ex: 15000, gst: 1500, inc: 16500 });
  assert.deepEqual(small.low, { ex: 60000, gst: 6000, inc: 66000 });
  assert.deepEqual(small.high, { ex: 60000, gst: 6000, inc: 66000 });

  const large = calculatorEstimate({ totalM3: 30, access: 'stairs', ratesExCents: RATE_EX_GST_CENTS });
  assert.equal(large.packageKey, 'large3');
  assert.deepEqual([large.minHours, large.maxHours], [5, 6]);
  assert.deepEqual(large.callOut, { ex: 17800, gst: 1780, inc: 19580 });
  assert.deepEqual(large.low, { ex: 106800, gst: 10680, inc: 117480 });
  assert.deepEqual(large.high, { ex: 124600, gst: 12460, inc: 137060 });
  assert.equal(`${formatMoney(large.high.ex)} / ${formatMoney(large.high.gst)} / ${formatMoney(large.high.inc)}`, '$1,246 / $124.60 / $1,370.60');

  // GST is applied once: the total is the subtotal plus 10%, never the GST-inclusive rate plus GST again.
  for (const totalM3 of [1, 16, 16.1, 28, 28.1, 45, 45.1, 80]) {
    for (const access of ['easy', 'stairs', 'lift', 'steep']) {
      const estimate = calculatorEstimate({ totalM3, access, ratesExCents: RATE_EX_GST_CENTS });
      for (const line of [estimate.low, estimate.high]) {
        assert.equal(line.inc, line.ex + gstOnExCents(line.ex));
        assert.equal(line.ex % RATE_EX_GST_CENTS[estimate.packageKey], 0, 'subtotal is a whole number of half-hours');
      }
    }
  }
  // No load is mapped to the small truck.
  assert.ok(CALCULATOR_TIERS.every((tier) => tier.packageKey !== 'small'));
});

test('site.js uses the shared calculator and injected rates, with no hard-coded amounts or packing add-ons', () => {
  const site = read('site.js');
  assert.match(site, /import \{[^}]*calculatorEstimate[^}]*\} from "\.\/site-src\/data\/pricing-math\.mjs"/);
  assert.match(site, /const RATE_EX_GST_CENTS = __ZQ_RATE_EX_GST_CENTS__;/);
  assert.doesNotMatch(site, /\$\d|packingCost|\b(?:280|690)\b/);
  assert.doesNotMatch(site, /inc\. GST/);
});

test('source files outside the pricing modules never hard-code a package rate', () => {
  // Rates are derived from business.mjs; a literal copy elsewhere drifts when a rate changes.
  const pricingSources = new Set(['site-src/data/business.mjs', 'site-src/data/pricing-math.mjs']);
  const rateLiteral = /\$(?:65|75|89|130|150|178|71\.50|82\.50|97\.90|143|165|195\.80)(?![\d.,])/;
  const offenders = [];
  for (const sourceRoot of ['site-src', 'src']) {
    for (const file of walk(path.join(root, sourceRoot))) {
      const relative = path.relative(root, file).split(path.sep).join('/');
      if (pricingSources.has(relative) || !/\.(?:mjs|js|astro|html|json)$/.test(relative)) continue;
      readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
        if (rateLiteral.test(line)) offenders.push(`${relative}:${index + 1}`);
      });
    }
  }
  assert.deepEqual(offenders, []);
});

// ---- Built-output guard ---------------------------------------------------------------------------------------

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const builtHtml = () => {
  assert.ok(existsSync(path.join(dist, 'index.html')), 'run npm run build first');
  return walk(dist).filter((file) => file.endsWith('.html'));
};
const rel = (file) => path.relative(dist, file).replace(/\\/g, '/');

// Problems in one passage: an ex-GST rate without its "ex GST" label, or an ex-GST amount whose GST-inclusive
// equivalent is missing from the passage or does not come first.
function passageProblems(passage) {
  const problems = [];
  const amounts = dollarAmounts(passage);
  for (const amount of amounts) {
    const exLabelled = /^\s*ex\.? GST/i.test(amount.after);
    if (!exLabelled) {
      if (EX_RATE_CENTS.has(amount.cents)) problems.push(`unlabelled ex-GST rate ${amount.raw}`);
      continue;
    }
    const inc = formatMoney(priceLines(amount.cents).inc);
    const incAt = amounts.find((other) => other.raw === inc && other.index < amount.index);
    if (!incAt) problems.push(`${amount.raw} ex GST without ${inc} inc GST before it`);
  }
  return problems;
}

test('the passage guard rejects unlabelled, unaccompanied and trailing-inc ex-GST amounts', () => {
  assert.deepEqual(passageProblems('2 men and a truck $82.50 per 30 minutes inc GST ($75 ex GST).'), []);
  assert.deepEqual(passageProblems('2 men and a truck $75 per 30 minutes.'), ['unlabelled ex-GST rate $75']);
  assert.deepEqual(passageProblems('Total $600 ex GST.'), ['$600 ex GST without $660 inc GST before it']);
  assert.deepEqual(passageProblems('$75 ex GST, or $82.50 inc GST.'), ['$75 ex GST without $82.50 inc GST before it']);
  assert.deepEqual(htmlPassages('<p>Rate <b>$82.50</b> <span>inc GST</span></p><p>($75 ex GST)</p>'), ['Rate $82.50 inc GST', '($75 ex GST)']);
});

function jsonLdStrings(html) {
  const strings = [];
  const visit = (value, key) => {
    if (typeof value === 'string') strings.push({ key, value });
    else if (value && typeof value === 'object') for (const [childKey, child] of Object.entries(value)) visit(child, childKey);
  };
  for (const [, json] of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) visit(JSON.parse(json), '');
  return strings;
}

test('every visible ex-GST amount is labelled and follows its GST-inclusive equivalent in the same passage', () => {
  const offenders = [];
  for (const file of builtHtml()) {
    const html = readFileSync(file, 'utf8');
    const body = html.match(/<body[\s\S]*<\/body>/i)?.[0] || '';
    for (const passage of htmlPassages(body)) {
      for (const problem of passageProblems(passage)) offenders.push(`${rel(file)}: ${problem} :: ${passage.slice(0, 160)}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('an ex-GST amount is never emphasised more than its GST-inclusive amount', () => {
  const offenders = [];
  for (const file of builtHtml()) {
    const html = readFileSync(file, 'utf8');
    for (const [element, , inner] of html.matchAll(/<(b|strong|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
      const text = decodeEntities(inner.replace(/<[^>]+>/g, ' '));
      // Bold or heading text may hold an ex-GST amount only together with (and after) its GST-inclusive amount.
      if (passageProblems(text).length) offenders.push(`${rel(file)}: ${element.slice(0, 120)}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('titles and meta descriptions quote GST-inclusive figures only', () => {
  const offenders = [];
  for (const file of builtHtml()) {
    const html = readFileSync(file, 'utf8');
    const snippets = [
      html.match(/<title>([\s\S]*?)<\/title>/i)?.[1],
      ...[...html.matchAll(/<meta[^>]*(?:name|property)="(?:description|og:title|og:description|twitter:title|twitter:description)"[^>]*content="([^"]*)"/gi)].map((m) => m[1]),
    ].filter(Boolean).map(decodeEntities);
    for (const snippet of snippets) {
      const amounts = dollarAmounts(snippet);
      if (amounts.some((amount) => EX_RATE_CENTS.has(amount.cents) || /^\s*ex\.? GST/i.test(amount.after))) offenders.push(`${rel(file)}: ${snippet}`);
      else if (amounts.length && !/inc GST/i.test(snippet)) offenders.push(`${rel(file)} (no inc GST label): ${snippet}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('structured data states GST-inclusive prices and labels every ex-GST amount', () => {
  const offenders = [];
  let priceRanges = 0;
  for (const file of builtHtml()) {
    for (const { key, value } of jsonLdStrings(readFileSync(file, 'utf8'))) {
      for (const problem of passageProblems(value)) offenders.push(`${rel(file)} ${key}: ${problem}`);
      if (key === 'priceRange') {
        priceRanges += 1;
        if (value !== movingRates.priceRange) offenders.push(`${rel(file)} priceRange: ${value}`);
      }
      if (['price', 'minPrice', 'maxPrice'].includes(key)) offenders.push(`${rel(file)} has an unexpected ${key} field`);
    }
  }
  assert.deepEqual(offenders, []);
  assert.ok(priceRanges > 0, 'expected the MovingCompany priceRange');
});

test('pricing.md and llms files lead with GST-inclusive rates', () => {
  for (const name of ['pricing.md', 'llms.txt', 'llms-full.txt']) {
    const text = readFileSync(path.join(dist, name), 'utf8');
    const offenders = text.split('\n').flatMap((line) => passageProblems(line).map((problem) => `${problem} :: ${line}`));
    assert.deepEqual(offenders, [], name);
    assert.ok(text.includes(movingRates.summary) || text.includes(movingRates.smallTruck), `${name} is missing the published rates`);
  }
});

test('quote forms submit readable package values with both the GST-inclusive and ex-GST rate', () => {
  let forms = 0;
  for (const file of builtHtml()) {
    const html = readFileSync(file, 'utf8');
    for (const [form] of html.matchAll(/<form\b[^>]*data-quote-form="quote"[^>]*>[\s\S]*?<\/form>/gi)) {
      if (!form.includes('name="crew_package"')) continue;
      forms += 1;
      const submitted = [
        ...[...form.matchAll(/name="crew_package"[^>]*value="([^"]+)"/g)].map((m) => decodeEntities(m[1])),
        ...[...form.matchAll(/<option data-package="[^"]+">([^<]+)<\/option>/g)].map((m) => decodeEntities(m[1])),
      ];
      assert.equal(submitted.filter((value) => value !== 'Please recommend a truck').length, 3, `${rel(file)} should offer three priced packages`);
      const priced = submitted.filter((value) => value !== 'Please recommend a truck');
      for (const value of priced) {
        assert.match(value, /inc GST \(\$[\d.]+ ex GST\)/, `${rel(file)}: ${value}`);
        assert.deepEqual(passageProblems(value), [], `${rel(file)}: ${value}`);
      }
    }
  }
  assert.ok(forms >= 2, `expected at least two quote forms, found ${forms}`);
});

test('the homepage calculator shows ex-GST subtotal, GST and total, and no longer claims GST is included', () => {
  const home = readFileSync(path.join(dist, 'index.html'), 'utf8');
  const calculator = home.match(/<section[^>]*id="calculator"[\s\S]*?<\/section>/)?.[0] || '';
  assert.ok(calculator, 'calculator section');
  for (const id of ['calcSubtotalExGst', 'calcGstAmount', 'calcTotalCostRange']) assert.match(calculator, new RegExp(`id="${id}"`));
  assert.doesNotMatch(home, /Blankets, straps &amp; GST|Blankets, straps & GST|inc\. GST/);
  assert.match(calculator, /<span>Blankets and straps<\/span>/);
  assert.match(calculator, /Packing is quoted separately and is not included\./);
  assert.ok(calculator.includes(movingRates.minimumTotalCopy));
  assert.match(calculator, /1-hour call-out/i);
});

test('the built site.js bundle carries the rates injected from business.mjs', () => {
  const bundles = [path.join(dist, 'site.js'), ...walk(path.join(dist, 'chunks'))].map((file) => readFileSync(file, 'utf8'));
  const injected = `{small:${RATE_EX_GST_CENTS.small},large2:${RATE_EX_GST_CENTS.large2},large3:${RATE_EX_GST_CENTS.large3}}`;
  assert.ok(bundles.some((code) => code.includes(injected)), 'injected rate object not found in the bundle');
  assert.ok(bundles.every((code) => !code.includes('__ZQ_RATE_EX_GST_CENTS__') && !/from\s*["'][^"']*site-src/.test(code)), 'unresolved rate define or source import');
});

test('no built page keeps the old piano handling promise in shared navigation', () => {
  const offenders = builtHtml().filter((file) => /grand and digital piano handling/i.test(readFileSync(file, 'utf8'))).map(rel);
  assert.deepEqual(offenders, []);
});

test('copy that mentions interstate work beside the small-truck rate limits that rate to local moves', () => {
  const offenders = [];
  for (const file of builtHtml()) {
    const html = readFileSync(file, 'utf8');
    const texts = [...htmlPassages(html.match(/<body[\s\S]*<\/body>/i)?.[0] || ''), ...jsonLdStrings(html).map((entry) => entry.value)];
    for (const text of texts) {
      if (!text.includes(movingRates.smallTruck) || !/interstate removals/i.test(text)) continue;
      if (!/published local rates/i.test(text) || !/interstate moves need a route-specific quote/i.test(text)) offenders.push(`${rel(file)}: ${text.slice(0, 200)}`);
    }
  }
  assert.deepEqual(offenders, []);
});

// The standard hourly policy is mandatory, but must not be described as applying to fixed-price work.
const STALE_POLICY = /(?:2|two)[- ]hour (?:booking )?minimum|(?:1|one)[- ]hour call-?out(?:\/travel)? (?:charge|fee) applies to every job|every (?:job|booking) (?:also )?(?:includes|has|carries) a (?:1|one)[- ]hour call-?out/i;

test('no built page or text file publishes an obsolete minimum or universal call-out policy', () => {
  const offenders = [];
  const check = (name, text) => {
    const match = text.match(STALE_POLICY);
    if (match) offenders.push(`${name}: ${text.slice(Math.max(0, match.index - 80), match.index + match[0].length + 20)}`);
  };
  for (const file of builtHtml()) check(rel(file), decodeEntities(readFileSync(file, 'utf8').replace(/<[^>]+(?<!content="[^"]*")>/g, ' ')));
  for (const file of builtHtml()) {
    const html = readFileSync(file, 'utf8');
    for (const [, content] of html.matchAll(/<meta[^>]*content="([^"]*)"/gi)) check(`${rel(file)} meta`, content);
    for (const { value } of jsonLdStrings(html)) check(`${rel(file)} json-ld`, value);
  }
  for (const name of ['pricing.md', 'llms.txt', 'llms-full.txt']) check(name, readFileSync(path.join(dist, name), 'utf8'));
  assert.deepEqual([...new Set(offenders)], []);
});

test('every example total on the prices page includes the 1-hour call-out', () => {
  const html = readFileSync(path.join(dist, 'removalists-adelaide-prices', 'index.html'), 'utf8');
  const table = html.match(/<table class="rate-table">\s*<caption>Hypothetical example totals[\s\S]*?<\/table>/)?.[0];
  assert.ok(table, 'example totals table');
  assert.match(table, /including the 1-hour call-out\/travel charge/i);
  for (const hours of [2, 3, 4]) {
    for (const key of ['large2', 'large3']) {
      const lines = calculateMovingEstimate({ requestedHours: hours, ratePerHalfHour: RATE_EX_GST_CENTS[key] }).total;
      assert.ok(table.includes(`${formatMoney(lines.inc)} inc GST (${formatMoney(lines.ex)} ex GST)`), `${hours}h ${key}`);
    }
  }
});

// The call-out applies to every job, so a page that shows a package rate must also say so.
test('every page that shows a package rate in its content also states the 1-hour call-out/travel charge', () => {
  const rates = Object.values(ratePackages).map((pack) => formatMoney(pack.halfHour.inc));
  const offenders = builtHtml().filter((file) => {
    // The site header is shared navigation; htmlPassages already leaves out scripts and styles.
    const content = (readFileSync(file, 'utf8').match(/<body[\s\S]*<\/body>/i)?.[0] || '').replace(/<header\b[\s\S]*?<\/header>/gi, ' ');
    const body = htmlPassages(content).join(' ');
    return rates.some((amount) => body.includes(amount)) && !/call-?out/i.test(body);
  }).map(rel);
  assert.deepEqual(offenders, []);
});

// Descriptions and structured-data text are quoted by search results and AI answers, so a rate there needs the call-out
// too. Titles and structured-data names are exempt: they are limited to about 60 characters.
test('descriptions and structured-data text that show a package rate also state the call-out', () => {
  const rates = new RegExp(Object.values(ratePackages).flatMap((pack) => [pack.halfHour.inc, pack.hourly.inc])
    .map((cents) => formatMoney(cents).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'));
  const offenders = [];
  for (const file of builtHtml()) {
    const html = readFileSync(file, 'utf8');
    const descriptions = [...html.matchAll(/<meta[^>]*(?:name|property)="(?:description|og:description|twitter:description)"[^>]*content="([^"]*)"/gi)].map((m) => decodeEntities(m[1]));
    const texts = jsonLdStrings(html).filter(({ key }) => key === 'text' || key === 'description').map(({ value }) => value);
    for (const text of [...descriptions, ...texts]) if (rates.test(text) && !/call-?out/i.test(text)) offenders.push(`${rel(file)}: ${text.slice(0, 160)}`);
    for (const description of descriptions) if (rates.test(description) && description.length > 160) offenders.push(`${rel(file)}: description is ${description.length} characters`);
  }
  assert.deepEqual([...new Set(offenders)], []);
});

const ASSESSED_ROUTE = /interstate|adelaide-to-|-to-adelaide|piano|office|commercial|business-relocation/i;

test('individually assessed pages carry no company-wide price range, and elsewhere it states the minimum and call-out', () => {
  assert.ok(movingRates.priceRange.includes(movingRates.policyCompact));
  const offenders = [];
  let assessed = 0;
  for (const file of builtHtml()) {
    const ranges = jsonLdStrings(readFileSync(file, 'utf8')).filter(({ key }) => key === 'priceRange');
    if (ASSESSED_ROUTE.test(rel(file))) { assessed += 1; if (ranges.length) offenders.push(rel(file)); }
  }
  assert.ok(assessed > 10, 'expected the assessed pages');
  assert.deepEqual(offenders, []);
});

test('the privacy policy describes the verified services and drops obsolete or unverified claims', () => {
  const text = htmlPassages(readFileSync(path.join(dist, 'privacy-policy', 'index.html'), 'utf8').match(/<main[\s\S]*<\/main>/i)[0]).join(' ');
  for (const fact of [/Google Analytics/, /Google Ads/, /Google Tag Manager/, /Web3Forms/, /Vercel/, /180 days/, /Privacy choices/, /without (?:using )?(?:advertising )?cookies/i]) {
    assert.match(text, fact);
  }
  assert.doesNotMatch(text, /netlify|honeypot|in line with Australian Privacy Principles|compliant|fully complies/i);
});
