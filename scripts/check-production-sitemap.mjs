// Keep the approved production inventory. Update it alongside intentional removals.
// Local and preview builds may deliberately omit clearance routes or be noindex.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const origin = 'https://zqremovalsadelaide.com.au';
const required = [
  '/',
  '/about/',
  '/aged-care-clearance-adelaide/',
  '/adelaide-movers-and-packers/',
  '/adelaide-moving-guides/',
  '/adelaide-moving-guides/apartment-moving-tips-adelaide/',
  '/adelaide-moving-guides/best-time-to-book-removalists-adelaide/',
  '/adelaide-moving-guides/best-time-to-move-adelaide/',
  '/adelaide-moving-guides/estimate-moving-volume-adelaide/',
  '/adelaide-moving-guides/how-to-choose-removalists-adelaide/',
  '/adelaide-moving-guides/how-to-prepare-furniture-for-moving/',
  '/adelaide-moving-guides/moving-house-checklist-adelaide/',
  '/adelaide-moving-guides/office-relocation-checklist-adelaide/',
  '/adelaide-moving-guides/prepare-house-move-adelaide/',
  '/adelaide-moving-guides/removalists-cost-adelaide/',
  '/adelaide-to-brisbane-removals/',
  '/adelaide-to-canberra-removals/',
  '/adelaide-to-melbourne-removalists/',
  '/adelaide-to-perth-removals/',
  '/adelaide-to-sydney-removalists/',
  '/apartment-removalists-adelaide/',
  '/cheap-removalists-adelaide/',
  '/clearance-guides/',
  '/clearance-guides/downsizing-checklist-adelaide-families/',
  '/clearance-guides/house-clearance-checklist-adelaide/',
  '/clearance-guides/how-house-clearance-works-adelaide/',
  '/clearance-guides/organise-deceased-estate-clearance-adelaide/',
  '/clearance-guides/prepare-property-for-sale-clearance-adelaide/',
  '/clearance-guides/rental-end-of-lease-clearance-adelaide/',
  '/clearance-guides/what-can-and-cannot-be-cleared-adelaide/',
  '/clearance-guides/what-happens-to-unwanted-furniture-adelaide/',
  '/commercial-clearance-adelaide/',
  '/contact-us/',
  '/deceased-estate-clearance-adelaide/',
  '/door-2-door-movers-alternative-adelaide/',
  '/downsizing-services-adelaide/',
  '/furniture-disposal-adelaide/',
  '/furniture-removalists-adelaide/',
  '/garage-clearance-adelaide/',
  '/house-clearance-northern-suburbs-adelaide/',
  '/house-clearance-prices-adelaide/',
  '/house-clearance-southern-suburbs-adelaide/',
  '/house-removals-adelaide/',
  '/insurance-and-coverage/',
  '/interstate-removals-adelaide/',
  '/moving-company-adelaide/',
  '/office-removals-adelaide/',
  '/packing-services-adelaide/',
  '/pre-sale-property-clearance-adelaide/',
  '/property-clearance-adelaide-hills/',
  '/property-clearance-adelaide/',
  '/removalists-adelaide-cbd/',
  '/removalists-adelaide-hills/',
  '/removalists-adelaide-prices/',
  '/removalists-adelaide/',
  '/removalists-allenby-gardens/',
  '/removalists-andrews-farm/',
  '/removalists-brighton/',
  '/removalists-burnside/',
  '/removalists-campbelltown/',
  '/removalists-elizabeth/',
  '/removalists-gawler/',
  '/removalists-glenelg/',
  '/removalists-golden-grove/',
  '/removalists-goodwood/',
  '/removalists-grange/',
  '/removalists-henley-beach-south/',
  '/removalists-henley-beach/',
  '/removalists-hyde-park/',
  '/removalists-kensington-gardens/',
  '/removalists-linden-park/',
  '/removalists-magill/',
  '/removalists-malvern/',
  '/removalists-marion/',
  '/removalists-mawson-lakes/',
  '/removalists-medindie/',
  '/removalists-mitcham/',
  '/removalists-modbury/',
  '/removalists-mount-barker/',
  '/removalists-munno-para/',
  '/removalists-northern-adelaide/',
  '/removalists-norwood/',
  '/removalists-pennington/',
  '/removalists-port-adelaide/',
  '/removalists-prospect/',
  '/removalists-queens-park/',
  '/removalists-salisbury/',
  '/removalists-semaphore/',
  '/removalists-southern-adelaide/',
  '/removalists-st-peters/',
  '/removalists-stepney/',
  '/removalists-tea-tree-gully/',
  '/removalists-toorak-gardens/',
  '/removalists-unley-park/',
  '/removalists-unley/',
  '/removalists-walkerville/',
  '/removalists-west-beach/',
  '/removalists-west-lakes/',
  '/removalists-woodcroft/',
  '/rental-property-clearance-adelaide/',
  '/rubbish-removal-adelaide/',
  '/same-day-removalists-adelaide/',
  '/services/',
  '/services/piano-movers-adelaide/',
  '/storage-unit-clearance-adelaide/',
  '/white-goods-removal-adelaide/',
];

function locations(file) {
  const xml = readFileSync('site-dist/' + file, 'utf8');
  return Array.from(xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g), match => match[1]);
}

if (process.env.VERCEL_ENV === 'production' || process.argv.includes('--verify')) {
  const index = locations('sitemap.xml');
  const pages = new Set();
  for (const section of ['pages', 'services', 'suburbs', 'guides']) {
    const file = 'sitemap-' + section + '.xml';
    assert.equal(index.filter(url => url === origin + '/' + file).length, 1, file);
    for (const url of locations(file)) {
      assert.ok(!pages.has(url), 'Duplicate sitemap URL ' + url);
      pages.add(url);
    }
  }
  const missing = required.filter(path => !pages.has(origin + path));
  assert.deepEqual(missing, [], 'Missing production sitemap paths: ' + missing.join(', '));
  console.log('Production sitemap verified:', required.length, 'required paths present in', pages.size, 'unique URLs');
}
