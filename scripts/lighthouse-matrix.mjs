// Runs Lighthouse repeatedly across a page list and both form factors, then writes per-metric medians.
// Usage: node scripts/lighthouse-matrix.mjs --origin https://zqremovalsadelaide.com.au --runs 3 --out tmp/lh-live.json [--pages /,/contact-us/]
// Lab data only. Lab numbers are not field data (CrUX) and vary by machine; compare like with like.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const cli = path.join(root, 'node_modules', 'lighthouse', 'cli', 'index.js');

export const DEFAULT_PAGES = [
  '/',
  '/removalists-adelaide/',
  '/removalists-adelaide-prices/',
  '/same-day-removalists-adelaide/',
  '/office-removals-adelaide/',
  '/house-removals-adelaide/',
  '/removalists-adelaide-hills/',
  '/contact-us/',
  '/property-clearance-adelaide/',
  '/house-clearance-prices-adelaide/',
];

export const median = (values) => {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const METRICS = {
  performance: (lhr) => Math.round((lhr.categories.performance.score ?? 0) * 100),
  fcp: (lhr) => lhr.audits['first-contentful-paint'].numericValue,
  lcp: (lhr) => lhr.audits['largest-contentful-paint'].numericValue,
  cls: (lhr) => lhr.audits['cumulative-layout-shift'].numericValue,
  tbt: (lhr) => lhr.audits['total-blocking-time'].numericValue,
  speedIndex: (lhr) => lhr.audits['speed-index'].numericValue,
  ttfb: (lhr) => lhr.audits['server-response-time'].numericValue,
  bytes: (lhr) => lhr.audits['total-byte-weight'].numericValue,
  requests: (lhr) => lhr.audits['network-requests'].details.items.length,
};

function parseArgs(argv) {
  const args = { origin: 'https://zqremovalsadelaide.com.au', runs: 3, out: 'tmp/lighthouse-matrix.json', pages: DEFAULT_PAGES, factors: ['mobile', 'desktop'] };
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i].replace(/^--/, '');
    const value = argv[i + 1];
    if (key === 'pages') args.pages = value.split(',');
    else if (key === 'factors') args.factors = value.split(',');
    else if (key === 'runs') args.runs = Number(value);
    else args[key] = value;
  }
  return args;
}

function runOnce(url, factor, file) {
  const flags = ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'].join(' ');
  const cmd = [cli, url, `--chrome-flags=${flags}`, '--only-categories=performance', '--output=json', `--output-path=${file}`, '--quiet'];
  if (factor === 'desktop') cmd.push('--preset=desktop');
  const result = spawnSync(process.execPath, cmd, { cwd: root, stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8', env: process.env });
  if (result.status !== 0) return null;
  return JSON.parse(readFileSync(file, 'utf8'));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  const scratch = path.join(tmpdir(), `zq-lh-${Date.now()}`);
  mkdirSync(scratch, { recursive: true });
  const rows = [];
  for (const page of args.pages) {
    for (const factor of args.factors) {
      const samples = [];
      let failures = 0;
      for (let run = 1; run <= args.runs; run += 1) {
        const lhr = runOnce(args.origin + page, factor, path.join(scratch, 'run.json'));
        if (!lhr || lhr.runtimeError) { failures += 1; continue; }
        samples.push(Object.fromEntries(Object.entries(METRICS).map(([name, read]) => [name, read(lhr)])));
      }
      const medians = Object.fromEntries(Object.keys(METRICS).map((name) => [name, median(samples.map((sample) => sample[name]))]));
      rows.push({ page, factor, runs: samples.length, failures, medians, samples });
      console.log(`${factor.padEnd(7)} ${page.padEnd(40)} runs=${samples.length} perf=${medians.performance} LCP=${Math.round(medians.lcp ?? 0)}ms CLS=${(medians.cls ?? 0).toFixed(3)} TBT=${Math.round(medians.tbt ?? 0)}ms`);
    }
  }
  rmSync(scratch, { recursive: true, force: true });
  mkdirSync(path.dirname(path.resolve(root, args.out)), { recursive: true });
  writeFileSync(path.resolve(root, args.out), JSON.stringify({ origin: args.origin, date: new Date().toISOString(), runsPerPage: args.runs, rows }, null, 2));
}
