import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { parse, TEXT_NODE } from 'ultrahtml';
import { buildOpeningHoursSpecification, businessOpeningHours } from '../site-src/data/business.mjs';

// Owner decision 2026-12-06: ZQ Removals Adelaide is open 24 hours, 7 days a week. Truck and crew availability is
// still confirmed at booking, so no page may promise immediate, overnight or same-day availability.
const distDir = path.resolve('site-dist');
const LABEL = 'Open 24 hours, 7 days a week.';
const NOTE = 'Truck and crew availability is confirmed when you book.';

function builtPages(dir = distDir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return builtPages(full);
    return name.endsWith('.html') ? [full] : [];
  });
}

function visibleText(html) {
  function collect(node) {
    if (node.type === TEXT_NODE) return node.value;
    if (['script', 'style', 'template'].includes(node.name)) return '';
    return (node.children ?? []).map(collect).join(' ');
  }

  return collect(parse(html)).replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ');
}

function jsonLdNodes(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([, body]) => {
    const parsed = JSON.parse(body);
    const nodes = Array.isArray(parsed) ? parsed : parsed['@graph'] || [parsed];
    return nodes.flatMap((node) => (node['@graph'] ? node['@graph'] : [node]));
  });
}

test('visible text ignores script and style content even with whitespace in their end tags', () => {
  assert.equal(visibleText('<main>Open<script>not visible</script ><style>also hidden</style ><p>now</p></main>').trim(), 'Open now');
});
test('the shared hours are 24/7 in the schema.org 24-hour form', () => {
  assert.equal(businessOpeningHours.label, LABEL);
  assert.equal(businessOpeningHours.availabilityNote, NOTE);
  assert.deepEqual(buildOpeningHoursSpecification(), [{
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    opens: '00:00',
    closes: '23:59',
  }]);
});

test('no built page states the retired hours, an unresolved hours token or conflicting hours schema', { skip: !existsSync(distDir) && 'run npm run build first' }, () => {
  const pages = builtPages();
  assert.ok(pages.length > 50, 'expected a full build');
  for (const file of pages) {
    const html = readFileSync(file, 'utf8');
    const rel = path.relative(distDir, file);
    const text = visibleText(html);
    assert.doesNotMatch(text, /\b7\s?(?::00\s?)?(?:am|a\.m\.)\s*(?:-|–|to)\s*7\s?(?::00\s?)?(?:pm|p\.m\.)/i, `${rel} states 7am-7pm hours`);
    assert.doesNotMatch(text, /Business hours: confirm by phone|Call for current availability/i, `${rel} keeps the old unconfirmed hours wording`);
    assert.doesNotMatch(html, /\{\{\s*business\.(hours|availability)\s*\}\}/i, `${rel} has an unresolved hours token`);
    for (const node of jsonLdNodes(html)) {
      if (!node.openingHoursSpecification) continue;
      assert.deepEqual(node.openingHoursSpecification, buildOpeningHoursSpecification(), `${rel} publishes conflicting opening hours`);
    }
  }
});

test('the footer, contact page, homepage and hub FAQ show the owner-approved wording', { skip: !existsSync(distDir) && 'run npm run build first' }, () => {
  const read = (rel) => readFileSync(path.join(distDir, rel), 'utf8');
  for (const rel of ['index.html', 'contact-us/index.html', 'removalists-adelaide/index.html', 'office-removals-adelaide/index.html']) {
    // The site footer, not the <footer> elements inside cards and articles.
    const footer = read(rel).match(/<footer class="footer-shell"[\s\S]*?<\/footer>/i)?.[0] || '';
    assert.equal(footer.split(LABEL).length - 1, 1, `${rel} footer shows the hours once`);
  }
  const contact = visibleText(read('contact-us/index.html'));
  assert.match(contact, new RegExp(`Business hours ${LABEL.replace('.', '\\.')} ${NOTE.replace('.', '\\.')}`));
  assert.match(visibleText(read('index.html')), new RegExp(`${LABEL.replace('.', '\\.')} ${NOTE.replace('.', '\\.')}`));
  const hub = visibleText(read('removalists-adelaide/index.html'));
  assert.match(hub, new RegExp(`What are your operating hours\\? ${LABEL.replace('.', '\\.')} ${NOTE.replace('.', '\\.')}`));
});
