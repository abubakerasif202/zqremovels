// Reusable structured-data validator for generated HTML pages. Used by tests and by
// scripts/validate-structured-data.mjs. It reports `errors` (must fix: invalid, inconsistent or
// unsupported markup) separately from `enhancements` (optional improvements that are not defects).
import { visibleText } from './html-text.mjs';

const PAGE_TYPES = new Set(['WebPage', 'AboutPage', 'ContactPage', 'CollectionPage', 'FAQPage']);
const BANNED_REVIEW_TYPES = new Set(['AggregateRating', 'Review']);
const PRICE_KEYS = ['price', 'lowPrice', 'highPrice', 'priceSpecification'];

const asList = (value) => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);
const typesOf = (node) => asList(node?.['@type']).map(String);
const idOf = (ref) => (typeof ref === 'string' ? ref : ref?.['@id']);

export function extractJsonLd(html) {
  const blocks = [];
  const errors = [];
  const pattern = /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
  let index = 0;
  for (const match of html.matchAll(pattern)) {
    try {
      const value = JSON.parse(match[1]);
      blocks.push({ index, value });
    } catch (error) {
      errors.push(`JSON-LD block ${index} is not valid JSON: ${error.message}`);
    }
    index += 1;
  }
  const nodes = blocks.flatMap(({ value }) => (Array.isArray(value) ? value : value?.['@graph'] ? value['@graph'] : [value]));
  return { blocks, nodes, errors };
}

function walkNodes(value, visit, trail = []) {
  if (Array.isArray(value)) return value.forEach((item) => walkNodes(item, visit, trail));
  if (!value || typeof value !== 'object') return;
  visit(value, trail);
  for (const [key, child] of Object.entries(value)) walkNodes(child, visit, [...trail, key]);
}

function metaContent(html, name) {
  return (html.match(new RegExp(`<meta[^>]+name="${name}"[^>]+content="([^"]*)"`, 'i')) || [])[1] || '';
}

export function isIndexable(html) {
  return !/noindex/i.test(metaContent(html, 'robots'));
}

// `identity` is the approved business identity: { host, name, telephone, email }.
export function validateStructuredData(html, identity) {
  const errors = [];
  const enhancements = [];
  const canonical = (html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/i) || [])[1] || '';
  const { blocks, nodes, errors: parseErrors } = extractJsonLd(html);
  errors.push(...parseErrors);
  if (!nodes.length && !parseErrors.length) errors.push('indexable page has no JSON-LD');

  for (const { index, value } of blocks) {
    const tops = Array.isArray(value) ? value : [value];
    if (tops.some((top) => top && !top['@context'] && !value['@context'])) errors.push(`JSON-LD block ${index} has no @context`);
  }
  for (const node of nodes) if (!typesOf(node).length) errors.push('a JSON-LD node has no @type');

  const byType = (type) => nodes.filter((node) => typesOf(node).includes(type));

  // Business identity: one MovingCompany with the approved stable id, name, telephone and host.
  const companies = byType('MovingCompany');
  const companyId = `${identity.host}/#movingcompany`;
  if (companies.length > 1) errors.push(`expected exactly one MovingCompany, found ${companies.length}`);
  if (companies.length === 0) {
    // Some page layouts reference the business inline (provider: { @type, @id, name, url }) without the full node.
    const inline = [];
    walkNodes(nodes, (node) => { if (typesOf(node).includes('MovingCompany')) inline.push(node); });
    const valid = inline.length > 0 && inline.every((ref) => ref['@id'] === companyId && ref.name === identity.name);
    if (valid) enhancements.push('page references the MovingCompany by @id only; the full entity (telephone, hours, address) is not on the page');
    else errors.push('no MovingCompany entity or valid inline reference');
  }
  const company = companies[0];
  if (company) {
    if (company['@id'] !== `${identity.host}/#movingcompany`) errors.push(`MovingCompany @id is ${company['@id']}`);
    if (company.name !== identity.name) errors.push(`MovingCompany name is ${JSON.stringify(company.name)}`);
    if (company.telephone !== identity.telephone) errors.push(`MovingCompany telephone is ${JSON.stringify(company.telephone)}`);
    if (company.url !== `${identity.host}/`) errors.push(`MovingCompany url is ${company.url}`);
    if (company.email !== identity.email) errors.push(`MovingCompany email is ${JSON.stringify(company.email)}`);
    const spec = asList(company.openingHoursSpecification);
    const allWeek = spec.length === 1 && asList(spec[0].dayOfWeek).length === 7 && spec[0].opens === '00:00' && spec[0].closes === '23:59';
    if (!allWeek) errors.push('MovingCompany opening hours are not the confirmed 24/7 schedule');
    if (!company.priceRange) enhancements.push('MovingCompany has no priceRange (expected on individually quoted pages)');
    else if (String(company.priceRange).length > 40) enhancements.push('MovingCompany priceRange is a long sentence; schema.org expects a short value such as "$$"');
  }

  // Entity ids: one type per @id; no repeated node for the same id on a page.
  const seen = new Map();
  for (const node of nodes) {
    const id = node['@id'];
    if (!id) continue;
    const key = typesOf(node).join('/');
    if (seen.has(id) && seen.get(id) !== key) errors.push(`@id ${id} is used for both ${seen.get(id)} and ${key}`);
    else if (seen.has(id)) errors.push(`@id ${id} is declared twice on one page`);
    seen.set(id, key);
  }

  // One primary page entity, and it must agree with the canonical URL.
  const pageNodes = nodes.filter((node) => typesOf(node).some((type) => PAGE_TYPES.has(type) && type !== 'FAQPage'));
  if (pageNodes.length > 1) errors.push(`${pageNodes.length} conflicting page entities (${pageNodes.map((n) => typesOf(n).join('/')).join(', ')})`);
  for (const node of pageNodes) if (node.url && canonical && node.url !== canonical) errors.push(`page entity url ${node.url} differs from canonical ${canonical}`);

  // No duplicate FAQPage or BreadcrumbList; breadcrumb hierarchy valid and ends on this page.
  if (byType('FAQPage').length > 1) errors.push('duplicate FAQPage');
  const crumbs = byType('BreadcrumbList');
  if (crumbs.length > 1) errors.push('duplicate BreadcrumbList');
  for (const list of crumbs) {
    const items = asList(list.itemListElement);
    if (!items.length) errors.push('BreadcrumbList is empty');
    items.forEach((item, position) => {
      if (item.position !== position + 1) errors.push(`breadcrumb position ${item.position} at index ${position}`);
      if (!item.name) errors.push(`breadcrumb ${position + 1} has no name`);
      const url = idOf(item.item);
      if (!url || !url.startsWith(`${identity.host}/`)) errors.push(`breadcrumb ${position + 1} url ${url} is not on ${identity.host}`);
    });
    const first = idOf(items[0]?.item);
    if (first && first !== `${identity.host}/` && first !== canonical) enhancements.push('breadcrumb trail does not start at the homepage');
    const last = idOf(items.at(-1)?.item);
    if (last && canonical && last !== canonical) errors.push(`breadcrumb ends on ${last}, not the canonical ${canonical}`);
  }

  // FAQ questions must be visible on the page.
  const text = visibleText(html).replace(/\s+/g, ' ');
  for (const faq of byType('FAQPage')) {
    for (const question of asList(faq.mainEntity)) {
      const name = String(question?.name || '').replace(/\s+/g, ' ').trim();
      if (name && !text.includes(name.slice(0, 60))) errors.push(`FAQ question is not visible on the page: ${name.slice(0, 60)}`);
    }
  }

  // Services point at the one business entity and carry no unsupported price.
  for (const service of byType('Service')) {
    if (idOf(service.provider) !== companyId) errors.push(`Service ${service['@id'] || service.name} provider is not the MovingCompany @id`);
    if (service.url && !service.url.startsWith(`${identity.host}/`)) errors.push(`Service url ${service.url} is off-host`);
    for (const offer of asList(service.offers)) {
      if (PRICE_KEYS.some((key) => offer[key] !== undefined)) errors.push(`Service ${service.name} Offer states a price; price claims need verified source data`);
      else enhancements.push('Service Offer has no price (informational; Service offers are not a Google rich result)');
    }
  }

  // No review or rating markup unless the site publishes verified, visible review data.
  walkNodes(nodes, (node, trail) => {
    for (const type of typesOf(node)) if (BANNED_REVIEW_TYPES.has(type)) errors.push(`${type} markup found at ${trail.join('.') || 'root'}`);
    for (const key of ['aggregateRating', 'review']) if (node[key] !== undefined && !trail.length) errors.push(`${key} property found on ${typesOf(node).join('/')}`);
  });

  // Every URL-like value stays on the canonical host (no www, http or legacy domain).
  walkNodes(nodes, (node) => {
    for (const key of ['@id', 'url', 'item', 'mainEntityOfPage', 'contentUrl']) {
      const value = idOf(node[key]);
      if (typeof value !== 'string' || !/^https?:\/\//.test(value)) continue;
      if (value === identity.host) enhancements.push(`${key} uses the bare host without a trailing slash (the MovingCompany url ends in "/")`);
      else if (!value.startsWith(`${identity.host}/`)) errors.push(`${key} ${value} is off the canonical host`);
    }
  });

  // Articles need the fields Google documents.
  for (const article of [...byType('Article'), ...byType('BlogPosting')]) {
    for (const field of ['headline', 'datePublished', 'author', 'image']) {
      if (!article[field]) enhancements.push(`Article ${article['@id'] || ''} has no ${field}`.trim());
    }
  }

  return { errors: [...new Set(errors)], enhancements: [...new Set(enhancements)], canonical };
}
