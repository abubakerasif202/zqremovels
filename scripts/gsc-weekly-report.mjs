// Weekly Search Console report from the local bulk export (JSONL, web search).
// Usage: node scripts/gsc-weekly-report.mjs <export web folder> <from YYYY-MM-DD> <to YYYY-MM-DD>
// Each section stays on its own report grain; never add figures across sections.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SITE = 'https://zqremovalsadelaide.com.au';
const PRIORITY_PAGES = ['/', '/office-removals-adelaide/', '/removalists-adelaide-prices/',
  '/adelaide-moving-guides/removalists-cost-adelaide/', '/same-day-removalists-adelaide/', '/removalists-hyde-park/',
  '/removalists-unley-park/', '/removalists-malvern/', '/removalists-medindie/', '/removalists-toorak-gardens/',
  '/services/piano-movers-adelaide/', '/property-clearance-adelaide/', '/house-clearance-adelaide/',
  '/deceased-estate-clearance-adelaide/', '/house-clearance-prices-adelaide/', '/furniture-disposal-adelaide/',
  '/downsizing-services-adelaide/', '/garage-clearance-adelaide/', '/get-clearance-quote/', '/clearance-partnerships/',
  '/clearance-restricted-items/'];
const PRIORITY_QUERIES = ['removalists adelaide', 'office removalists adelaide', 'office movers adelaide',
  'office relocation adelaide', 'business removals adelaide', 'removalists adelaide prices', 'removals prices',
  'same day removalists'];
const CLUSTERS = ['hyde park', 'unley park', 'malvern', 'medindie', 'toorak gardens'];

export function summarise(rows) {
  let clicks = 0;
  let impressions = 0;
  let weighted = 0;
  for (const row of rows) {
    clicks += row.clicks;
    impressions += row.impressions;
    weighted += row.position * row.impressions;
  }
  return {
    clicks, impressions,
    ctr: impressions ? Number((clicks / impressions).toFixed(4)) : null,
    position: impressions ? Number((weighted / impressions).toFixed(2)) : null,
  };
}

export function windowRows(rows, from, to) {
  return rows.filter(row => {
    const day = row.date || row.start_date;
    return day >= from && day <= to;
  });
}

/**
 * An inference, not a verdict: when three or more phrasings of one suburb get the
 * same count (within one) on one device on a day with no clicks, the pattern
 * resembles an automated keyword list more than independent searchers. Low counts
 * can match by chance, so read the trend and not a single day. A "day" in the
 * result is one device on one date.
 */
export function likelyAutomated(rows, cluster) {
  const days = new Map();
  for (const row of rows.filter(item => item.query.includes(cluster))) {
    const key = row.start_date + '|' + (row.device || '');
    const day = days.get(key) || new Map();
    const entry = day.get(row.query) || { impressions: 0, clicks: 0 };
    day.set(row.query, { impressions: entry.impressions + row.impressions, clicks: entry.clicks + row.clicks });
    days.set(key, day);
  }
  const result = { impressions: 0, flaggedDays: 0, comparableDays: 0 };
  for (const day of days.values()) {
    if (day.size < 3) continue;
    result.comparableDays += 1;
    const counts = [...day.values()].map(entry => entry.impressions);
    if (Math.max(...counts) - Math.min(...counts) > 1 || [...day.values()].some(entry => entry.clicks)) continue;
    result.flaggedDays += 1;
    result.impressions += counts.reduce((total, count) => total + count, 0);
  }
  return result;
}

function main([folder, from, to]) {
  if (!folder || !/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(to || '') || from > to) {
    console.error('Usage: node scripts/gsc-weekly-report.mjs <export web folder> <from YYYY-MM-DD> <to YYYY-MM-DD>');
    process.exit(1);
  }
  const load = name => windowRows(readFileSync(path.join(folder, name + '.jsonl'), 'utf8')
    .split('\n').filter(Boolean).map(line => JSON.parse(line)), from, to);
  const line = (label, rows) => {
    const s = summarise(rows);
    console.log(`| ${label} | ${s.clicks} | ${s.impressions} | ${s.ctr === null ? '-' : (100 * s.ctr).toFixed(2) + '%'} | ${s.position ?? '-'} |`);
  };
  const table = title => console.log(`\n### ${title}\n\n| Item | Clicks | Impressions | CTR | Position |\n|---|---|---|---|---|`);
  const daily = load('daily_totals');
  console.log(`## Search Console ${from} to ${to} (${daily.length} days with data)`);
  table('Property totals');
  line('All', daily);
  table('Device (property level)');
  const devices = load('daily_device');
  for (const device of ['MOBILE', 'DESKTOP', 'TABLET']) line(device, devices.filter(row => row.device === device));
  table('Priority pages (page report)');
  const pages = load('pages');
  for (const route of PRIORITY_PAGES) line(route, pages.filter(row => row.page === SITE + route));
  table('Priority queries (query report; visible queries only)');
  const queries = load('queries');
  for (const query of PRIORITY_QUERIES) line(query, queries.filter(row => row.query === query));
  table('Suburb clusters (query report)');
  for (const cluster of CLUSTERS) line(cluster, queries.filter(row => row.query.includes(cluster)));
  const deviceQueries = load('query_country_device');
  console.log('\n### Likely automated impressions (inference, judged per device)\n\n| Cluster | Flagged impressions | Flagged device-days | Device-days with 3+ phrasings |\n|---|---|---|---|');
  for (const cluster of CLUSTERS) {
    const result = likelyAutomated(deviceQueries, cluster);
    console.log(`| ${cluster} | ${result.impressions} | ${result.flaggedDays} | ${result.comparableDays} |`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
