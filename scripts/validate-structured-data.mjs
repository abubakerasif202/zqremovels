// Usage: node scripts/validate-structured-data.mjs [distDir] [--json]
// Validates JSON-LD on every indexable generated page. Exit code 1 when any error is found.
// Errors are defects; enhancements are optional improvements and never fail the run.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { businessIdentity } from '../site-src/data/business.mjs';
import { isIndexable, validateStructuredData } from '../tests/helpers/structured-data.mjs';

const args = process.argv.slice(2);
const dist = args.find((arg) => !arg.startsWith('--')) || 'site-dist';
const asJson = args.includes('--json');
const identity = {
  host: businessIdentity.siteUrl,
  name: businessIdentity.listingName,
  telephone: businessIdentity.phone.display,
  email: businessIdentity.email,
};

const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((entry) => (entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));

const errors = [];
const enhancements = new Map();
let checked = 0;
let skippedNoindex = 0;
for (const file of walk(dist).filter((name) => name.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  if (!isIndexable(html)) { skippedNoindex += 1; continue; }
  checked += 1;
  const rel = path.relative(dist, file).replaceAll('\\', '/');
  const result = validateStructuredData(html, identity);
  for (const message of result.errors) errors.push({ page: rel, message });
  for (const message of result.enhancements) {
    const entry = enhancements.get(message) || { count: 0, pages: [] };
    entry.count += 1;
    if (entry.pages.length < 3) entry.pages.push(rel);
    enhancements.set(message, entry);
  }
}

const report = { dist, indexablePagesChecked: checked, noindexSkipped: skippedNoindex, errorCount: errors.length, errors, enhancements: Object.fromEntries(enhancements) };
if (asJson) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`Checked ${checked} indexable pages in ${dist} (${skippedNoindex} noindex skipped).`);
  console.log(`Errors: ${errors.length}`);
  for (const { page, message } of errors) console.log(`  ERROR ${page}: ${message}`);
  console.log(`Optional enhancements: ${enhancements.size} kinds`);
  for (const [message, { count, pages }] of enhancements) console.log(`  x${count} ${message} (e.g. ${pages.join(', ')})`);
}
process.exit(errors.length ? 1 : 0);
