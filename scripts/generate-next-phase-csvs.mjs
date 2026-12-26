import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const outDir = 'docs/seo/next-phase';
mkdirSync(outDir, { recursive: true });

const csvEsc = (v) => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const writeCsv = (name, rows) => {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  writeFileSync(path.join(outDir, name), `${[cols.join(','), ...rows.map((r) => cols.map((c) => csvEsc(r[c])).join(','))].join('\n')}\n`, 'utf8');
};

const gscBase = process.argv[2] || process.env.GSC_EXPORT_DIR;
if (!gscBase) {
  console.error('Usage: node scripts/generate-next-phase-csvs.mjs <gsc-export-dir> (or set GSC_EXPORT_DIR)');
  process.exit(1);
}
const q28 = JSON.parse(readFileSync(path.join(gscBase, '42', 'output.txt'), 'utf8'));
const p28 = JSON.parse(readFileSync(path.join(gscBase, '43', 'output.txt'), 'utf8'));
const qp28 = JSON.parse(readFileSync(path.join(gscBase, '52', 'output.txt'), 'utf8'));

// keyword-page-mapping.csv: top query+page pairs from fresh GSC 28d data
const kwMap = qp28.rows
  .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks)
  .slice(0, 150)
  .map((r) => {
    const pos = Number(r.position);
    const bucket = pos <= 3 ? '1-3' : pos <= 10 ? '4-10' : pos <= 15 ? '11-15' : pos <= 30 ? '16-30' : pos <= 50 ? '31-50' : '51+';
    const isBrand = /\bzq\b/i.test(r.query);
    return {
      query: r.query,
      brandOrNonBrand: isBrand ? 'brand' : 'non-brand',
      page: r.page,
      clicks28d: r.clicks,
      impressions28d: r.impressions,
      ctrPercent: r.ctr_percent,
      position: r.position,
      positionGroup: bucket,
    };
  });
writeCsv('keyword-page-mapping.csv', kwMap);

// priority-growth-pages.csv: top 25 pages by impressions
const priorityPages = p28.rows
  .sort((a, b) => b.impressions - a.impressions)
  .slice(0, 25)
  .map((r) => {
    const p = r.page.replace('https://zqremovalsadelaide.com.au', '');
    let priority = 'monitor';
    let focus = 'Maintain relevance and monitor rankings';
    if (p === '/removalists-adelaide-prices/') { priority = 'P1'; focus = 'Pricing commercial growth (FROZEN title experiment until 2026-12-31; preserve GST-inclusive source)'; }
    else if (p === '/office-removals-adelaide/') { priority = 'P1'; focus = 'Commercial/office growth; fixed aria-labelledby & /removalists-northern-adelaide/ link'; }
    else if (p === '/cheap-removalists-adelaide/') { priority = 'P1'; focus = 'Affordable/budget movers near page 1 (pos 7.2-10.9)'; }
    else if (p === '/same-day-removalists-adelaide/') { priority = 'P1'; focus = 'Urgent/same-day movers (293 query impr, pos 20.6)'; }
    else if (p === '/') { priority = 'P1'; focus = 'Protect branded #1.4 & distribute authority'; }
    else if (p === '/removalists-adelaide-hills/' || p === '/removalists-gawler/' || p === '/removalists-adelaide-cbd/') { priority = 'P2'; focus = 'Priority suburb page near page 1'; }
    else if (p.includes('clearance')) { priority = 'P2'; focus = 'Clearance cluster; Home-rooted breadcrumbs & Article schema complete'; }
    else if (p === '/removalists-adelaide/') { priority = 'P2'; focus = 'Service & suburb directory hub (distinct from homepage)'; }
    return {
      url: r.page,
      clicks28d: r.clicks,
      impressions28d: r.impressions,
      ctrPercent: r.ctr_percent,
      position: r.position,
      priority,
      focus,
    };
  });
writeCsv('priority-growth-pages.csv', priorityPages);

// redirect-audit.csv from vercel.json
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
const redirRows = (vercel.redirects || []).map((r) => ({
  source: r.source,
  destination: r.destination,
  status: r.statusCode || (r.permanent ? 308 : 307),
  hostCondition: Array.isArray(r.has) ? r.has.map((h) => `${h.type}=${h.value}`).join(';') : '',
}));
writeCsv('redirect-audit.csv', redirRows);

// 06-metadata-changes.csv: documents why FROZEN_SEARCH_PRESENTATION titles were preserved and schema/metadata status
const live = JSON.parse(readFileSync(path.join(outDir, 'live-crawl-summary.json'), 'utf8'));
const metaChanges = ['/','/removalists-adelaide-prices/','/office-removals-adelaide/','/cheap-removalists-adelaide/','/same-day-removalists-adelaide/','/removalists-adelaide-hills/','/removalists-gawler/','/removalists-adelaide/','/aged-care-clearance-adelaide/','/clearance-guides/rental-end-of-lease-clearance-adelaide/','/clearance-guides/what-happens-to-unwanted-furniture-adelaide/','/clearance-guides/downsizing-checklist-adelaide-families/'].map((p) => {
  const full = `https://zqremovalsadelaide.com.au${p}`;
  const lr = live.results.find((x) => x.url === full) || {};
  const gp = p28.rows.find((x) => x.page === full) || {};
  const frozen = ['/','/removalists-adelaide-prices/','/office-removals-adelaide/','/cheap-removalists-adelaide/','/same-day-removalists-adelaide/','/removalists-adelaide-hills/'].includes(p);
  return {
    url: full,
    previousTitle: lr.title || '',
    newTitle: lr.title || '',
    reason: frozen
      ? 'Preserved: active FROZEN_SEARCH_PRESENTATION experiment in tests/commercial-content-phase7.test.mjs (review after 2026-12-31)'
      : 'Preserved: clear, unique, intent-aligned metadata; schema/content improvements applied separately',
    baselineImpressions28d: gp.impressions ?? 0,
    baselineClicks28d: gp.clicks ?? 0,
    baselineCtrPercent: gp.ctr_percent ?? 0,
    baselinePosition: gp.position ?? '',
  };
});
writeCsv('06-metadata-changes.csv', metaChanges);

console.log('Generated CSVs:', { kwMap: kwMap.length, priorityPages: priorityPages.length, redirRows: redirRows.length, metaChanges: metaChanges.length });
