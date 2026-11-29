// Splits generated HTML into block-level text passages for pricing checks, and reads dollar amounts as cents.
// A passage is the text between block-level tags; inline tags (span, b, small, strong, a, td, th) do not split it,
// so a table row, a list item, a label or a paragraph is one passage.
const BLOCK_TAGS = new Set([
  'address', 'article', 'aside', 'blockquote', 'body', 'caption', 'dd', 'details', 'dialog', 'div', 'dl', 'dt',
  'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'label',
  'legend', 'li', 'main', 'nav', 'ol', 'option', 'p', 'section', 'select', 'summary', 'table', 'tbody', 'tfoot',
  'thead', 'tr', 'ul',
]);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', rarr: '→', larr: '←', ndash: '–', mdash: '—', times: '×', hellip: '…' };

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, body) => {
    if (body[0] === '#') return String.fromCodePoint(body[1].toLowerCase() === 'x' ? parseInt(body.slice(2), 16) : Number(body.slice(1)));
    return ENTITIES[body.toLowerCase()] ?? entity;
  });
}

export function htmlPassages(html) {
  const cleaned = html.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  const passages = [];
  let current = '';
  const flush = () => {
    const text = decodeEntities(current).replace(/\s+/g, ' ').trim();
    if (text) passages.push(text);
    current = '';
  };
  let last = 0;
  for (const match of cleaned.matchAll(/<\/?([a-zA-Z][\w-]*)\b[^>]*>/g)) {
    current += cleaned.slice(last, match.index);
    last = match.index + match[0].length;
    if (BLOCK_TAGS.has(match[1].toLowerCase())) flush();
    else current += ' ';
  }
  current += cleaned.slice(last);
  flush();
  return passages;
}

// Every "$1,234.50" in the text with its cents, index and the text that follows it.
export function dollarAmounts(text) {
  return [...text.matchAll(/\$(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{2}))?(?![\d.,]*\d)/g)].map((match) => ({
    raw: match[0],
    cents: Number(match[1].replace(/,/g, '')) * 100 + Number(match[2] || 0),
    index: match.index,
    after: text.slice(match.index + match[0].length, match.index + match[0].length + 12),
  }));
}
