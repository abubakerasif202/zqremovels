import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { businessIdentity } from '../site-src/data/business.mjs';
import { isIndexable, validateStructuredData } from './helpers/structured-data.mjs';

// Requires a completed `npm run build` (site-dist).
const DIST = 'site-dist';
const identity = {
  host: businessIdentity.siteUrl,
  name: businessIdentity.listingName,
  telephone: businessIdentity.phone.display,
  email: businessIdentity.email,
};

const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((entry) => (entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));

const company = {
  '@type': 'MovingCompany', '@id': `${identity.host}/#movingcompany`, name: identity.name, url: `${identity.host}/`,
  telephone: identity.telephone, email: identity.email, priceRange: '$$',
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '00:00', closes: '23:59' }],
};
const pageUrl = `${identity.host}/example/`;
function page(extraNodes = [], { companyOverrides = {}, noindex = false } = {}) {
  const graph = [{ ...company, ...companyOverrides }, { '@type': 'WebPage', '@id': `${pageUrl}#webpage`, url: pageUrl, name: 'Example' }, ...extraNodes];
  return `<html><head><link rel="canonical" href="${pageUrl}">${noindex ? '<meta name="robots" content="noindex">' : ''}`
    + `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script></head><body><main>Visible text</main></body></html>`;
}
const errorsOf = (html) => validateStructuredData(html, identity).errors;

test('a correct page validates cleanly', () => {
  assert.deepEqual(errorsOf(page()), []);
});

test('business identity drift is an error', () => {
  assert.match(errorsOf(page([], { companyOverrides: { telephone: '0400 000 000' } })).join('|'), /telephone/);
  assert.match(errorsOf(page([], { companyOverrides: { name: 'ZQ' } })).join('|'), /name/);
  assert.match(errorsOf(page([], { companyOverrides: { '@id': `${identity.host}/#company` } })).join('|'), /@id/);
  assert.match(errorsOf(page([], { companyOverrides: { openingHoursSpecification: [] } })).join('|'), /24\/7/);
});

test('conflicting or duplicated entities are errors', () => {
  assert.match(errorsOf(page([{ '@type': 'AboutPage', '@id': `${pageUrl}#about`, url: pageUrl }])).join('|'), /conflicting page entities/);
  const crumb = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Example', item: pageUrl }] };
  assert.match(errorsOf(page([crumb, crumb])).join('|'), /duplicate BreadcrumbList/);
  assert.match(errorsOf(page([{ '@type': 'Service', '@id': company['@id'], name: 'X', provider: { '@id': company['@id'] } }])).join('|'), /@id .* is used for both/);
});

test('breadcrumb order and destination are checked against the canonical URL', () => {
  const wrongLast = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${identity.host}/` }] };
  assert.match(errorsOf(page([wrongLast])).join('|'), /breadcrumb ends on/);
  const badPosition = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 2, name: 'Example', item: pageUrl }] };
  assert.match(errorsOf(page([badPosition])).join('|'), /breadcrumb position/);
});

test('review markup, price claims, off-host urls and hidden FAQ questions are errors', () => {
  assert.match(errorsOf(page([], { companyOverrides: { aggregateRating: { '@type': 'AggregateRating', ratingValue: 5, reviewCount: 10 } } })).join('|'), /AggregateRating|aggregateRating/);
  const priced = { '@type': 'Service', '@id': `${pageUrl}#service`, name: 'Priced', provider: { '@id': company['@id'] }, url: pageUrl, offers: { '@type': 'Offer', priceCurrency: 'AUD', price: '99' } };
  assert.match(errorsOf(page([priced])).join('|'), /states a price/);
  const orphanService = { ...priced, offers: undefined, provider: { '@id': 'https://example.com/#other' } };
  assert.match(errorsOf(page([orphanService])).join('|'), /provider is not the MovingCompany/);
  const offHost = { '@type': 'Service', '@id': 'https://www.zqremovalsadelaide.com.au/x/#service', name: 'Www', provider: { '@id': company['@id'] } };
  assert.match(errorsOf(page([offHost])).join('|'), /off the canonical host/);
  const faq = { '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: 'A question that is not shown anywhere on this page?', acceptedAnswer: { '@type': 'Answer', text: 'x' } }] };
  assert.match(errorsOf(page([faq])).join('|'), /FAQ question is not visible/);
});

test('a layout that only references the business inline is an enhancement, a wrong reference is an error', () => {
  const html = (provider) => `<html><head><link rel="canonical" href="${pageUrl}"><script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Service', '@id': `${pageUrl}#service`, name: 'Clearance', url: pageUrl, provider,
  })}</script></head><body>x</body></html>`;
  const good = validateStructuredData(html({ '@type': 'MovingCompany', '@id': company['@id'], name: identity.name, url: `${identity.host}/` }), identity);
  assert.deepEqual(good.errors, []);
  assert.match(good.enhancements.join('|'), /references the MovingCompany by @id only/);
  const wrong = validateStructuredData(html({ '@type': 'MovingCompany', '@id': 'https://example.com/#x', name: 'Other' }), identity);
  assert.match(wrong.errors.join('|'), /no MovingCompany entity or valid inline reference/);
});

test('invalid JSON and missing JSON-LD are errors', () => {
  assert.match(errorsOf('<html><head><script type="application/ld+json">{bad</script></head></html>').join('|'), /not valid JSON/);
  assert.match(errorsOf('<html><head></head><body></body></html>').join('|'), /no JSON-LD/);
});

test('enhancements are reported separately from errors', () => {
  const result = validateStructuredData(page([], { companyOverrides: { priceRange: undefined } }), identity);
  assert.deepEqual(result.errors, []);
  assert.match(result.enhancements.join('|'), /no priceRange/);
});

test('every indexable generated page has valid, consistent structured data', (t) => {
  const files = walk(DIST).filter((file) => file.endsWith('.html'));
  const failures = [];
  const enhancements = new Map();
  let checked = 0;
  for (const file of files) {
    const html = readFileSync(file, 'utf8');
    if (!isIndexable(html)) continue;
    checked += 1;
    const rel = path.relative(DIST, file).replaceAll('\\', '/');
    const result = validateStructuredData(html, identity);
    for (const message of result.errors) failures.push(`${rel}: ${message}`);
    for (const message of result.enhancements) enhancements.set(message, (enhancements.get(message) || 0) + 1);
  }
  assert.ok(checked >= 60, `expected the build to contain many indexable pages, checked ${checked}`);
  t.diagnostic(`checked ${checked} indexable pages; enhancements: ${JSON.stringify(Object.fromEntries(enhancements))}`);
  assert.deepEqual(failures, []);
});
