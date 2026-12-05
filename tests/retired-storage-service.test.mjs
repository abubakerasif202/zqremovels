import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

// /storage-friendly-removals-adelaide/ redirects to the interstate page. A source link to it is
// rewritten at build time to /interstate-removals-adelaide/ but keeps its storage anchor text,
// so the built-output redirect guards cannot see it. These checks run on source and on output.
const root = process.cwd();
const distDir = path.join(root, 'site-dist');
const RETIRED_STORAGE_PAGE = '/storage-friendly-removals-adelaide/';
const linkField = new RegExp(`\\b(?:href|url)\\s*[:=]\\s*['"]${RETIRED_STORAGE_PAGE.replaceAll('/', '\\/')}['"]`);
const retiredAnchorText = /storage[- ](?:friendly|linked|aware) removals/i;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const readDist = (route) => readFileSync(path.join(distDir, route, 'index.html'), 'utf8');
const visibleText = (html) => (html.match(/<main[\s\S]*<\/main>/)?.[0] || '').replace(/<[^>]+>/g, ' ');

test('source files never link the retired storage-friendly page', () => {
  const offenders = [];
  for (const sourceRoot of ['site-src', 'src', 'scripts']) {
    for (const file of walk(path.join(root, sourceRoot))) {
      if (!/\.(?:mjs|js|astro|html)$/.test(file)) continue;
      readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
        if (linkField.test(line)) offenders.push(`${path.relative(root, file).split(path.sep).join('/')}:${index + 1}`);
      });
    }
  }
  assert.deepEqual(offenders, []);
});

test('built pages carry no anchor text for the retired storage service', { skip: !existsSync(distDir) && 'run npm run build first' }, () => {
  const offenders = [];
  for (const file of walk(distDir).filter((f) => f.endsWith('.html'))) {
    for (const [, text] of readFileSync(file, 'utf8').matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
      const label = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (retiredAnchorText.test(label) || /storage-friendly/i.test(label)) offenders.push(`${path.relative(distDir, file)}: ${label}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('Salisbury copy no longer advertises storage items', { skip: !existsSync(distDir) && 'run npm run build first' }, () => {
  const salisbury = readDist('removalists-salisbury');
  const heroAlts = [...salisbury.matchAll(/<img\b[^>]*\balt="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(heroAlts.filter((alt) => /storage/i.test(alt)), []);
  for (const route of ['removalists-salisbury', 'removalists-andrews-farm', 'removalists-mawson-lakes', 'removalists-gawler']) {
    assert.doesNotMatch(visibleText(readDist(route)), /Salisbury[^.]{0,80}storage items|storage items in Salisbury/i, route);
  }
});
