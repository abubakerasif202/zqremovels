import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { meaningfulContentHash, updatedHistoryRecord } from './sitemap-content-history.mjs';
import { validateLastmod } from './sitemap-lastmod.mjs';

const SITE_ORIGIN = 'https://zqremovalsadelaide.com.au';
const args = process.argv.slice(2);
const seed = args.includes('--seed');
// --production records the live production render (see docs/SITEMAP_CONTENT_HISTORY.md).
const production = args.includes('--production');
const date = args.find(arg => arg.startsWith('--date='))?.slice(7);
// --only=/path-a/,/path-b/ limits a run to those pages, for pages that changed on different dates.
const only = args.find(arg => arg.startsWith('--only='))?.slice(7).split(',').filter(Boolean);
if (seed && production) throw new Error('--seed and --production cannot be combined');
if (!seed && !validateLastmod(date)) throw new Error('Pass --seed once, or --date=YYYY-MM-DD for the actual content change date. Build first.');
if (date && date > new Date().toISOString().slice(0, 10)) throw new Error('Future lastmod dates are not allowed');
const filename = 'site-src/data/sitemap-content-history.json';
let history = { version: 1, pages: {} };
try { history = JSON.parse(await readFile(filename, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
if (seed && Object.keys(history.pages).length) throw new Error('History already exists; seed cannot overwrite it');

async function fetchLive(url) {
  const response = await fetch(url, { headers: { 'cache-control': 'no-cache' }, redirect: 'manual' });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  return response.text();
}

const sitemap = production
  ? await fetchLive(`${SITE_ORIGIN}/ai-sitemap.xml`)
  : await readFile('site-dist/ai-sitemap.xml', 'utf8');
let changed = 0;
for (const [, entry] of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const canonical = entry.match(/<loc>(.*?)<\/loc>/)?.[1];
  const url = new URL(canonical);
  if (url.origin !== SITE_ORIGIN) throw new Error('Unexpected canonical host');
  if (only && !only.includes(url.pathname)) continue;
  const html = production
    ? await fetchLive(canonical)
    : await readFile(path.join('site-dist', url.pathname, 'index.html'), 'utf8');
  const lastmod = seed ? validateLastmod(entry.match(/<lastmod>(.*?)<\/lastmod>/)?.[1]) : date;
  const record = updatedHistoryRecord(history.pages[canonical], meaningfulContentHash(html), lastmod, production ? 'productionHash' : 'hash');
  if (!record) continue;
  history.pages[canonical] = record;
  changed++;
}
history.pages = Object.fromEntries(Object.entries(history.pages).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(filename, `${JSON.stringify(history, null, 2)}\n`);
console.log(`Recorded ${changed} changed pages${production ? ' from the live production site' : ''}. Review and commit ${filename}; rebuild to emit dates.`);
