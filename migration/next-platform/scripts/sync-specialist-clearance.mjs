import { mkdirSync, writeFileSync } from 'node:fs';
import { DOCUMENT_NODE, ELEMENT_NODE, TEXT_NODE, parse } from 'ultrahtml';
import { clearanceReleasePages } from '../../../site-src/data/clearance-pages.mjs';

const pages = clearanceReleasePages(true).filter(({ robots, output }) =>
  robots === 'index,follow' && output !== 'property-clearance-adelaide/index.html');
const available = new Set([
  '/property-clearance-adelaide/', '/get-clearance-quote/', ...pages.map(({canonical}) => new URL(canonical).pathname),
]);
const elements = new Set(['section', 'div', 'article', 'p', 'h1', 'h2', 'h3', 'h4', 'details', 'summary', 'ol', 'ul', 'li', 'dl', 'dt', 'dd', 'strong', 'em', 'span', 'a', 'table', 'caption', 'thead', 'tbody', 'tr', 'th', 'td']);
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" };
const decode = (value) => value.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, entity) => entities[entity]);

function project(node) {
  if (node.type === TEXT_NODE) return [decode(node.value)];
  if (node.type === DOCUMENT_NODE || node.name === 'main') return node.children.flatMap(project);
  if (node.type !== ELEMENT_NODE || node.name === 'svg') return [];
  if (!elements.has(node.name)) throw new Error('Unsupported clearance source tag: ' + node.name);
  const children = node.children.flatMap(project);
  const sourceHref = node.attributes.href || '';
  const id = /^[a-z][a-z0-9-]*$/.test(node.attributes.id || '') ? node.attributes.id : undefined;
  const href = node.name === 'a' && available.has(sourceHref.split(/[?#]/, 1)[0]) ? sourceHref : undefined;
  const isQuote = href?.split('?')[0] === '/get-clearance-quote/';
  return [{
    tag: node.name === 'a' && !href ? 'span' : node.name,
    ...(id ? { id } : {}),
    ...(href ? { href } : {}),
    ...(isQuote ? { quote: true } : {}),
    children,
  }];
}

const specialists = pages.map((page) => {
  const url = new URL(page.canonical);
  return {
    slug: url.pathname.slice(1, -1),
    canonical: page.canonical,
    label: page.clearanceLabel,
    title: page.title,
    description: page.description,
    nodes: project(parse(page.contentHtml)),
  };
});
if (specialists.length !== 24) throw new Error('Clearance route count changed; review the local migration scope.');
const generated = new URL('../.generated/', import.meta.url);
mkdirSync(generated, { recursive: true });
writeFileSync(new URL('./specialist-clearance.json', generated), JSON.stringify(specialists, null, 2) + '\n');
