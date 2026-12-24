import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const distDir = path.join(process.cwd(), 'site-dist');

function readPage(route) {
  const rel = route === '/' ? 'index.html' : path.join(route.replace(/^\/|\/$/g, ''), 'index.html');
  return readFileSync(path.join(distDir, rel), 'utf8');
}

const HTML_ENTITIES = {
  '&amp;': '&',
  '&#39;': "'",
  '&quot;': '"',
  '&lt;': '<',
  '&gt;': '>',
};
const decode = (s) => s.replace(/&(?:amp|#39|quot|lt|gt);/g, (entity) => HTML_ENTITIES[entity]);

test('Phase 3 SEO metadata precedence: Salisbury, Elizabeth and Gawler render exact Phase 2 titles and descriptions', () => {
  const expected = [
    [
      '/removalists-salisbury/',
      'Removalists Salisbury | Northern Adelaide Movers | ZQ',
      'Salisbury removalists for family homes, units, townhouses & local office moves across northern Adelaide. Clear GST-inclusive rates & access planning.',
    ],
    [
      '/removalists-elizabeth/',
      'Removalists Elizabeth | Northern Adelaide Movers | ZQ',
      'Elizabeth removalists for homes, units, townhouses & northern Adelaide moves. Clear GST-inclusive rates and local access planning. Request a quote.',
    ],
    [
      '/removalists-gawler/',
      'Gawler Removalists | Local Movers in Gawler SA | ZQ Removals',
      'Gawler removalists for family homes, newer estates & Main North Road moves. Clear GST-inclusive rates and driveway access planning. Request a quote.',
    ],
  ];

  for (const [route, expectedTitle, expectedDesc] of expected) {
    const html = readPage(route);
    const title = decode((html.match(/<title>([^<]*)<\/title>/i) || [])[1] || '');
    const ogTitle = decode((html.match(/<meta property="og:title" content="([^"]*)"/i) || [])[1] || '');
    const twTitle = decode((html.match(/<meta name="twitter:title" content="([^"]*)"/i) || [])[1] || '');
    const desc = decode((html.match(/<meta name="description" content="([^"]*)"/i) || [])[1] || '');
    assert.equal(title, expectedTitle, `${route} <title>`);
    assert.equal(ogTitle, expectedTitle, `${route} og:title`);
    assert.equal(twTitle, expectedTitle, `${route} twitter:title`);
    assert.equal(desc, expectedDesc, `${route} meta description`);
  }
});
