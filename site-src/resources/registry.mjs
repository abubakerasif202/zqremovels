import { render as renderPacking } from './packing.mjs';
import { render as renderBudget } from './budget.mjs';
import { render as renderFinder } from './area-finder.mjs';
import { render as renderOffice } from './office.mjs';
import { render as renderClearance } from './clearance.mjs';
import { render as renderDownsizing } from './downsizing.mjs';

export const planningWidgets = [
  { module: 'packing', path: '/packing-services-adelaide/', id: 'packing-estimator', label: 'Packing materials estimator', render: renderPacking },
  { module: 'budget', path: '/removalists-adelaide-prices/', id: 'budget-planner', label: 'Moving budget planner', render: renderBudget },
  { module: 'area-finder', path: '/removalists-adelaide/', id: 'service-area-finder', label: 'Adelaide service-area finder', render: renderFinder },
  { module: 'office', path: '/adelaide-moving-guides/office-relocation-checklist-adelaide/', id: 'office-planner', label: 'Office relocation planner', render: renderOffice },
  { module: 'clearance', path: '/property-clearance-adelaide/', id: 'clearance-planner', label: 'Property clearance preparation planner', render: renderClearance },
  { module: 'downsizing', path: '/downsizing-services-adelaide/', id: 'downsizing-planner', label: 'Downsizing planner', render: renderDownsizing },
];

const checklist = { path: '/adelaide-moving-guides/moving-house-checklist-adelaide/', id: 'guide-practical-planning', label: 'Moving day and preparation planner' };
const [packing, budget, finder, office, clearance, downsizing] = planningWidgets;
const related = new Map([
  ['/office-removals-adelaide/', ['Collect equipment quantities, dock and lift details, and staff restart priorities.', [office]]],
  ['/house-removals-adelaide/', ['Put the move date, packing and key handover on one timeline. Then check time and truck options.', [checklist, budget]]],
  ['/furniture-removalists-adelaide/', ['List the pieces going on the truck and note dismantling or fragile packing needs.', [packing, budget]]],
  ['/apartment-removalists-adelaide/', ['Plan preparation around confirmed lift, dock and key handover windows at both addresses.', [checklist]]],
  ['/adelaide-moving-guides/apartment-moving-tips-adelaide/', ['Once both buildings confirm their windows, put them alongside your packing and handover tasks.', [checklist]]],
  ['/deceased-estate-clearance-adelaide/', ['Keep undecided belongings off the clearance list. Mark what stays, what moves and what needs assessment.', [clearance, downsizing]]],
  ['/furniture-disposal-adelaide/', ['List furniture item by item so the assessor can separate relocation, retention and disposal.', [clearance]]],
  ['/garage-clearance-adelaide/', ['Separate tools and shelving to keep from garage or shed items ready for assessment.', [clearance]]],
  ['/rental-property-clearance-adelaide/', ['Record rooms, landlord fixtures to keep and key handover dates before requesting an assessment.', [clearance]]],
  ['/pre-sale-property-clearance-adelaide/', ['Separate staging pieces from pre-photography clearance areas before setting dates.', [clearance]]],
  ['/commercial-clearance-adelaide/', ['List workstations to clear by room or floor alongside loading dock and lift windows.', [clearance]]],
  ['/rubbish-removal-adelaide/', ['Separate general waste from usable items and flag mattresses, appliances or restricted materials.', [clearance]]],
  ['/house-clearance-prices-adelaide/', ['Build a short room-by-room brief before requesting a written fixed-price quote.', [clearance]]],
  ['/packing-services-adelaide/', ['Once you know what needs packing, work out the moving time and truck at the published rates.', [budget]]],
  ['/adelaide-moving-guides/moving-house-checklist-adelaide/', ['With the timeline set, work out the moving time and truck at the published rates.', [budget]]],
  ['/removalists-salisbury/',['Moving between northern suburbs? Compare the existing local guides and check parking at both addresses.', [finder]]],
  ['/removalists-elizabeth/', ['Look up the other end of your move before arranging shared gate or driveway access.', [finder]]],
  ['/removalists-munno-para/', ['Compare nearby area guides, then plan around key handover and both loading points.', [finder, checklist]]],
  ['/adelaide-moving-guides/', ['Build a moving timeline, estimate packing materials and compare published hourly moving rates.', [checklist, packing, budget, office, finder, clearance, downsizing]]],
]);

export function plannerLinksFor(path, servedPaths) {
  const [copy, candidates] = related.get(path) ?? [];
  const links = (candidates ?? []).filter(tool => servedPaths.has(tool.path));
  return links.length ? { copy, links } : null;
}
