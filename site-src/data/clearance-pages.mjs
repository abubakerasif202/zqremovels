import { web3formsEndpoint, clearanceWeb3FormsFields } from './web3forms.mjs';
import clearanceServiceData from '../../lib/clearance/services.cjs';
import { businessIdentity } from './business.mjs';
import { buildClearanceGuidePages, clearanceGuideReleaseSchema, clearanceGuidesHubPath } from './clearance-guides.mjs';

const hub = '/property-clearance-adelaide/';
const quote = '/get-clearance-quote/';
const restricted = '/clearance-restricted-items/';
const site = businessIdentity.siteUrl;
const pricingSlug = 'house-clearance-prices-adelaide';
const pricing = `/${pricingSlug}/`;
const partners = '/clearance-partnerships/';

const services = [
  ['deceased-estate-clearance-adelaide', 'Deceased estate clearance', 'Make a plan for the belongings that matter.',
    'We help families, executors and lawyers plan a deceased estate clearance and clean-up at a pace that gives people time to decide what to keep. Start with the person authorised to instruct the work.',
    'Identify documents, photographs, jewellery and keepsakes early. Record what should stay and who can approve removal.',
    'A clearance does not decide estate ownership, promise resale proceeds or give authority to dispose of disputed belongings.',
    'What if the family has not decided what to keep?', 'Leave undecided items out of scope and agree a clear way to mark them before any work.'],
  ['downsizing-services-adelaide', 'Downsizing assistance and clearance', 'Work from a keep list, not a deadline alone.',
    'A move into a smaller home is easier to scope once you know what can fit and which items the next home can accept.',
    'Prepare a keep list, measure larger items and note the retirement village or building’s lift, booking or loading requirements.',
    'The move, clearance, cleaning and storage can be combined in one written scope. Usable items are donated only with your permission and if the charity accepts them.',
    'Can I plan the move and clearance separately?', 'Yes. Make a destination inventory first, then list items to assess for clearance.'],
  ['aged-care-clearance-adelaide', 'Aged care and retirement clearance', 'Support a calm move into residential aged care.',
    'Moving a parent or resident into residential aged care or a retirement village often involves tight room dimensions and careful family decisions. Agree what travels first, then assess the remaining home contents separately.',
    'Share the suburb, home size, what furniture stays with the resident, any facility access window and who is authorised to approve the clearance list.',
    'Clearance does not replace legal guardianship, estate administration or facility induction rules. Kept belongings travelling to the new room are quoted separately as a move.',
    'Should personal furniture move before the house is cleared?', 'Yes, where timing allows. Settling the resident’s essential furniture first makes it much clearer what remains for donation, storage or clearance.'],
  ['furniture-disposal-adelaide', 'Unwanted furniture disposal', 'Assess single items or a small group of bulky pieces.',
    'A pickup from the driveway is different from carrying large furniture out of a flat. Tell us where the furniture is and who can authorise removal.',
    'Supply item types, dimensions if known, stairs or lift access and whether any item needs dismantling.',
    'Mattresses, appliances and unusually heavy items need separate assessment. Local council collections may suit eligible kerbside loads.',
    'Is a council collection the same as furniture carry-out?', 'No. Council eligibility, dates and accepted items vary, and collections usually have set-out requirements.'],
  ['white-goods-removal-adelaide', 'White goods and appliance removal', 'Clear disconnected fridges, washers and bulky appliances.',
    'Unwanted fridges, freezers, washing machines, dryers and dishwashers are heavy, awkward to manoeuvre down stairs and subject to approved recycling or disposal rules. List each appliance separately for an assessed written quote.',
    'Confirm each appliance type, approximate size, whether doors must come off to clear tight doorways, stairs or lift access, and confirmation that units are already disconnected, emptied, defrosted and drained.',
    'ZQ does not perform electrical disconnection, plumbing disconnection, gas fitting or refrigerant degassing. Hard-wired or plumbed units must be made safe by a licensed tradesperson before collection.',
    'Can you collect a fridge or washer that is still connected?', 'No. All appliances must be safely disconnected, emptied, defrosted and drained prior to collection day.'],
  ['garage-clearance-adelaide', 'Garage and shed clearance', 'Separate usable belongings from difficult waste.',
    'Sheds and garages often hold a mix of tools, timber, shelving and items with unknown contents. A complete inventory is not required to start, but hazards must be disclosed.',
    'Make a keep pile, identify contents from a safe distance and tell us about access, locked spaces and items too heavy to move safely.',
    'Do not disturb suspected asbestos, unidentified chemicals, fuel, gas cylinders or batteries. Building demolition is not in standard clearance scope.',
    'Should I open containers to identify their contents?', 'No. If a label is missing or the contents are unknown, leave the container untouched and disclose it before assessment.'],
  ['storage-unit-clearance-adelaide', 'Storage unit clearance', 'Clear a self-storage locker before your next billing cycle.',
    'When a storage unit is no longer needed, ZQ can assess the contents, confirm facility access rules and clear agreed items so you can close the agreement cleanly.',
    'Share the storage suburb, approximate unit size, corridor or lift access, gate hours, loading-zone location and confirmation that you hold authority over the stored goods.',
    'ZQ cannot cut locks, enter units without the account holder’s written authority or dispose of items subject to facility liens or disputes. Hazardous items are excluded.',
    'Do I need to be present at the storage facility?', 'An authorised contact needs to arrange gate entry, unlock the unit and confirm what stays or leaves before work starts.'],
  ['rental-property-clearance-adelaide', 'Rental property contents clearance', 'Agree a handover scope with the authorised party.',
    'Distinguish rubbish, landlord fixtures and belongings that may still belong to a tenant. A handover date does not override the authority to remove items.',
    'Identify who can instruct the work, confirm the condition of the property and list items that must stay before agreement.',
    'End-of-lease cleaning can be added to the written scope. Repairs and disposal of abandoned belongings are not assumed in a clearance scope.',
    'Can a property manager request an assessment?', 'Yes. Assessment is separate from authorisation to dispose of belongings; verify applicable obligations first.'],
  ['commercial-clearance-adelaide', 'Office and commercial clear-outs', 'Plan office clear-outs around the building and business.',
    'A commercial scope separates furniture, IT equipment and records from fit-out demolition and any landlord reinstatement obligations.',
    'Confirm loading dock and lift access, handover requirements, furniture inventory and which assets are to be retained.',
    'Secure data destruction, fixed electrical disconnection and warehouse or hazardous waste work are not standard inclusions.',
    'What happens to computers and records?', 'Set them aside for your organisation’s authorised IT or records process unless a separate compliant scope is agreed.'],
  ['rubbish-removal-adelaide', 'Household rubbish and junk removal', 'Start with the waste type, not just the pile size.',
    'For household rubbish and junk removal, the amount of general material is only one factor. Destination, weight and mixed waste can change the scope.',
    'Describe the materials, access, estimated pile size and any appliances, mattresses or heavy items separately.',
    'Commercial building waste, unknown liquids and hazardous materials are not standard household rubbish removal.',
    'What if I cannot estimate the volume?', 'Choose “not sure” in the enquiry form and describe what is present without moving or opening anything unsafe.'],
  ['pre-sale-property-clearance-adelaide', 'Pre-sale property clearance', 'Work backwards from photos, inspections and handover.',
    'The agent may need some furniture to stay for photos or staging. Put those decisions into the scope before setting a clearance date.',
    'Confirm items to keep for staging, the agent’s access arrangements and the date each part of the property must be ready.',
    'Cleaning can be added to the written scope. Repairs and staging are not included, and clearance does not guarantee a settlement timeline.',
    'Can clearance be staged?', 'An assessment can note what must stay until later and separate that work from the initial scope.'],
];

const serviceDetails = {
  'deceased-estate-clearance-adelaide': {
    description: 'Deceased estate clearance in Adelaide for executors, families and lawyers. Protect keepsakes, optional donation & cleaning. Written quote.',
    question: 'Can an interstate executor arrange an assessment?',
    answer: 'Start by identifying the authorised contact and a local person who can provide access. Leave any items with unresolved instructions outside the agreed scope.',
    related: ['downsizing-services-adelaide', 'aged-care-clearance-adelaide', 'pre-sale-property-clearance-adelaide', 'clearance-partnerships'],
    pricingAnchor: '#estate-clearance-cost',
  },
  'downsizing-services-adelaide': {
    title: 'Downsizing Assistance Adelaide',
    description: 'Downsizing assistance and clearance in Adelaide: prepare a keep list, check retirement living access and separate belongings to clear from items for the move.',
    question: 'Do I need a complete inventory before asking about downsizing?',
    answer: 'No. Start with items that must go with you, measurements of larger pieces and any access limits at the old or new property.',
    related: ['aged-care-clearance-adelaide', 'deceased-estate-clearance-adelaide', 'pre-sale-property-clearance-adelaide', 'furniture-disposal-adelaide'],
  },
  'aged-care-clearance-adelaide': {
    fullTitle: 'Aged Care Clearance Adelaide | ZQ Property Clearance',
    description: 'Calm aged care and retirement village clearance in Adelaide. Sort keepsakes, separate furniture moving from clearance, and agree a written scope.',
    question: 'Can we clear only part of the family home while rooms are being sorted?',
    answer: 'Yes. Nominate the ready rooms or items first and leave undecided spaces outside the initial scope until the family confirms instructions.',
    related: ['downsizing-services-adelaide', 'deceased-estate-clearance-adelaide', 'pre-sale-property-clearance-adelaide', 'clearance-partnerships'],
  },
  'furniture-disposal-adelaide': {
    fullTitle: 'Unwanted Furniture Disposal Adelaide | ZQ Clearance',
    description: 'Unwanted furniture disposal in Adelaide, from one sofa to several pieces. Describe indoor access and compare council collection before requesting an assessment.',
    question: 'Do I need to move furniture outside first?',
    answer: 'No. Start by explaining where it sits and what the path out looks like. Leave any lift, stair or dismantling decisions for the assessment.',
    related: ['white-goods-removal-adelaide', 'garage-clearance-adelaide', 'downsizing-services-adelaide', 'rubbish-removal-adelaide'],
  },
  'white-goods-removal-adelaide': {
    fullTitle: 'White Goods & Appliance Removal Adelaide | ZQ Clearance',
    description: 'Assessed white goods removal in Adelaide for disconnected fridges, freezers, washers and dryers. No electrical or plumbing disconnection performed.',
    question: 'Do you recycle unwanted fridges and washing machines?',
    answer: 'Clean, working units may be offered for charity donation with your permission where accepted. Otherwise items go to an approved SA recycling or disposal facility.',
    related: ['furniture-disposal-adelaide', 'rubbish-removal-adelaide', 'garage-clearance-adelaide', 'storage-unit-clearance-adelaide'],
  },
  'garage-clearance-adelaide': {
    description: 'Plan garage and shed clearance in Adelaide. Separate keep items, note shelves and bulky equipment, and flag materials that need assessment.',
    question: 'What can stay in the garage?',
    answer: 'List tools, shelving or stored items to retain and identify a keep area where practical. Flag unknown containers without opening or moving them.',
    related: ['rubbish-removal-adelaide', 'storage-unit-clearance-adelaide', 'pre-sale-property-clearance-adelaide', 'furniture-disposal-adelaide'],
  },
  'storage-unit-clearance-adelaide': {
    fullTitle: 'Storage Unit Clearance Adelaide | ZQ Property Clearance',
    description: 'Self-storage unit clearance in Adelaide before ending a lease. Share facility access, unit size and authority details for a written fixed-price quote.',
    question: 'What if I want to keep some boxes from my storage unit?',
    answer: 'Mark keep boxes clearly before collection or move them first. Only items approved for removal on the written scope will leave the unit.',
    related: ['furniture-disposal-adelaide', 'garage-clearance-adelaide', 'rubbish-removal-adelaide', 'white-goods-removal-adelaide'],
  },
  'rental-property-clearance-adelaide': {
    title: 'Rental Property Clearance Adelaide',
    description: 'Rental property contents clearance in Adelaide, planned with the person authorised to instruct. Distinguish belongings, fixtures and end-of-lease tasks.',
    question: 'Can cleaning be included?',
    answer: 'Yes. End-of-lease cleaning can be added to the written quote so the property is ready for handover. Repairs are not included and need to be arranged separately.',
    related: ['clearance-partnerships', 'pre-sale-property-clearance-adelaide', 'rubbish-removal-adelaide', 'furniture-disposal-adelaide'],
  },
  'commercial-clearance-adelaide': {
    title: 'Commercial Clearance Adelaide',
    description: 'Office and commercial clear-outs in Adelaide: list unwanted office furniture, verify asset ownership, and scope dock, lift and return-of-keys access.',
    question: 'Can an office clear-out be staged?',
    answer: 'Flag workstations needed until close of trade, any areas in use and building access windows. Sequence the scope before agreeing a price.',
    related: ['clearance-partnerships', 'furniture-disposal-adelaide', 'white-goods-removal-adelaide', 'rubbish-removal-adelaide'],
  },
  'rubbish-removal-adelaide': {
    title: 'Rubbish and Junk Removal Adelaide',
    description: 'Household rubbish and junk removal in Adelaide. Describe the waste and loading access, and identify usable items for donation where possible.',
    question: 'Is this a skip bin or council collection?',
    answer: 'No. We assess household contents removal and carrying access before quoting. Check your council if an eligible kerbside collection could suit.',
    related: ['garage-clearance-adelaide', 'furniture-disposal-adelaide', 'white-goods-removal-adelaide', 'storage-unit-clearance-adelaide'],
  },
  'pre-sale-property-clearance-adelaide': {
    title: 'Presale Property Clearance Adelaide',
    description: 'Plan pre-sale property clearance in Adelaide around photography and inspections. Agree what stays for staging and who approves each stage.',
    question: 'What should stay for staging?',
    answer: 'Ask the agent to identify furniture or fixtures needed for photography and inspections. Separate those from the items to clear now in the written scope.',
    related: ['deceased-estate-clearance-adelaide', 'aged-care-clearance-adelaide', 'clearance-partnerships', 'rental-property-clearance-adelaide'],
  },
};

const regionalHubs = [
  {
    slug: 'house-clearance-northern-suburbs-adelaide',
    label: 'House Clearance Northern Suburbs Adelaide',
    fullTitle: 'House Clearance Northern Suburbs Adelaide | ZQ Clearance',
    description: 'Property and house clearance across Northern Adelaide including Elizabeth, Salisbury, Munno Para, Andrews Farm, Modbury and Gawler. Assessed written quotes.',
    areaServed: 'Northern suburbs of Adelaide, South Australia',
    eyebrow: 'Northern Adelaide clearance',
    h1: 'House clearance in Adelaide’s northern suburbs',
    lead: 'Operating from our base in Andrews Farm SA 5114, ZQ Property Clearance assesses full houses, single rooms, garages, sheds, estates and rental handovers across the City of Playford, City of Salisbury, City of Tea Tree Gully and Town of Gawler.',
    suburbsNote: 'Elizabeth, Salisbury, Munno Para, Andrews Farm, Blakeview, Craigmore, Smithfield, Paralowie, Mawson Lakes, Modbury, Golden Grove, Tea Tree Gully and Gawler.',
    housingCopy: `<p>Northern Adelaide properties frequently combine separate family homes, double garages, rear sheds, storage units and rental townhouses. Clear access notes make a substantial difference to every written quote:</p>
<ul>
  <li><strong>Driveways, side gates and sheds:</strong> Note roller-door clearance, locked gates and whether heavy shelving, timber or workshop contents sit behind the main house.</li>
  <li><strong>Rental and end-of-lease handovers:</strong> Suburbs around Elizabeth, Salisbury and Munno Para include higher shares of rental properties—confirm who holds legal authority to instruct removal and separate landlord fixtures from tenant belongings.</li>
  <li><strong>Apartments and town-centre units:</strong> Around Mawson Lakes, Modbury and central Salisbury, share lift bookings, shared-driveway parking and stair flights early.</li>
  <li><strong>Keeping items locally:</strong> If furniture stays in the family and travels to another northern suburb, arrange a separate moving brief rather than mixing kept belongings into a clearance load.</li>
</ul>`,
    movingLinks: [
      ['/removalists-northern-adelaide/', 'Northern Adelaide removals hub'],
      ['/removalists-elizabeth/', 'Elizabeth removalists'],
      ['/removalists-salisbury/', 'Salisbury removalists'],
      ['/removalists-munno-para/', 'Munno Para removalists'],
      ['/removalists-andrews-farm/', 'Andrews Farm removalists'],
      ['/removalists-gawler/', 'Gawler removalists'],
      ['/removalists-mawson-lakes/', 'Mawson Lakes removalists'],
      ['/removalists-modbury/', 'Modbury removalists'],
    ],
    faqs: [
      ['Which northern suburbs do you assess for house clearance?', 'We assess enquiries across Playford, Salisbury, Tea Tree Gully and Gawler—including Andrews Farm, Elizabeth, Munno Para, Salisbury, Mawson Lakes, Modbury, Golden Grove and Gawler. Include your suburb to confirm availability and access.'],
      ['Can a garage or shed be cleared at the same time as a house?', 'Yes, provided the garage or shed is listed in the written scope. Leave unlabelled tins, fuel, gas cylinders, batteries and suspected asbestos untouched and disclose them before assessment.'],
      ['Do you handle northern Adelaide rental handovers?', 'Yes, with written instruction from the authorised party. Check SA renting rules before requesting disposal of any leftover tenant items.'],
    ],
  },
  {
    slug: 'house-clearance-southern-suburbs-adelaide',
    label: 'House Clearance Southern Suburbs Adelaide',
    fullTitle: 'House Clearance Southern Suburbs Adelaide | ZQ Clearance',
    description: 'House and property clearance across Southern and Coastal Adelaide including Marion, Glenelg, Brighton, Mitcham, Woodcroft and Unley. Assessed fixed quotes.',
    areaServed: 'Southern and coastal suburbs of Adelaide, South Australia',
    eyebrow: 'Southern Adelaide clearance',
    h1: 'House clearance in Adelaide’s southern and coastal suburbs',
    lead: 'From beachside apartments near Glenelg and Brighton to long-held family homes across Marion, Mitcham, Unley and Woodcroft, ZQ Property Clearance assesses every room, garage and access constraint before issuing a written fixed-price quote.',
    suburbsNote: 'Marion, Glenelg, Brighton, Mitcham, Woodcroft, Morphett Vale, Noarlunga, Unley, Hyde Park, Malvern and Goodwood.',
    housingCopy: `<p>Southern and coastal Adelaide clearances bring distinct access and property layouts that we review before confirming a written scope:</p>
<ul>
  <li><strong>Coastal apartments and units:</strong> Around Glenelg and Brighton, note strata move-out rules, shared corridors, lift dimensions, narrow turns and where a vehicle can legally park near Jetty Road or esplanade streets.</li>
  <li><strong>Long-held family homes and downsizing:</strong> Across Marion, Mitcham, Unley and Woodcroft, families often need calm sorting for <a href="/deceased-estate-clearance-adelaide/">deceased estates</a>, <a href="/downsizing-services-adelaide/">downsizing</a> or <a href="/aged-care-clearance-adelaide/">aged care transitions</a>—keep lists and staged visits keep everyone aligned.</li>
  <li><strong>Sloping blocks and garages:</strong> Foothills and southern streets often involve driveway grades, steps or long carry paths from rear sheds to legal street parking.</li>
  <li><strong>Pre-sale preparation:</strong> Coordinate clearance dates with your selling agent so staging pieces stay safe before listing photography and open inspections.</li>
</ul>`,
    movingLinks: [
      ['/removalists-southern-adelaide/', 'Southern Adelaide removals hub'],
      ['/removalists-marion/', 'Marion removalists'],
      ['/removalists-glenelg/', 'Glenelg removalists'],
      ['/removalists-brighton/', 'Brighton removalists'],
      ['/removalists-mitcham/', 'Mitcham removalists'],
      ['/removalists-woodcroft/', 'Woodcroft removalists'],
    ],
    faqs: [
      ['Can you clear an upstairs coastal apartment in Glenelg or Brighton?', 'Yes. Share the floor level, lift booking rules, corridor turns and closest legal loading space so we can assess access safely before quoting.'],
      ['Can southern Adelaide families stage a downsizing or estate clearance?', 'Yes. Mark rooms ready now separately from rooms still being sorted, and agree written approval before each stage begins.'],
      ['Is cleaning available after clearing a southern suburbs property?', 'Yes. Optional post-clearance cleaning can be added to your written fixed-price quote when requested.'],
    ],
  },
  {
    slug: 'property-clearance-adelaide-hills',
    label: 'Adelaide Hills Property Clearance',
    fullTitle: 'Adelaide Hills Property Clearance | ZQ Property Clearance',
    description: 'Property, house, estate and shed clearance for Mount Barker and the Adelaide Hills. Steep driveways, narrow turns and outbuildings assessed before quoting.',
    areaServed: 'Adelaide Hills and Mount Barker, South Australia',
    eyebrow: 'Adelaide Hills clearance',
    h1: 'Property and house clearance in the Adelaide Hills',
    lead: 'Properties in Mount Barker and the Adelaide Hills often combine larger blocks, outbuildings, workshops and steeper driveways. ZQ Property Clearance reviews your real access, wet-weather safety and scope before giving a written fixed-price quote.',
    suburbsNote: 'Mount Barker and surrounding Adelaide Hills localities—include your exact suburb so we can confirm clearance availability and vehicle access.',
    housingCopy: `<p>Hills properties rarely behave like flat metro homes. Including practical site details in your first brief keeps assessment accurate and safe:</p>
<ul>
  <li><strong>Steep driveways and turning circles:</strong> Let us know whether a vehicle can safely turn around on site, reverse down a lane or park at the road frontage, plus the carry distance from truck to doorway.</li>
  <li><strong>Wet-weather and unsealed access:</strong> Gravel tracks, sloped lawns and shaded steps can become slippery during rain. Mention weather-sensitive paths when planning timing.</li>
  <li><strong>Sheds, workshops and outbuildings:</strong> Hills homes often have larger sheds holding tools, shelving and stored household items. Leave unlabelled tins, fuel, gas cylinders, batteries and suspected asbestos untouched and disclose them safely.</li>
  <li><strong>Estate and downsizing support:</strong> Work from a clear keep list so retained furniture, documents and family heirlooms stay separate from cleared contents.</li>
</ul>`,
    movingLinks: [
      ['/removalists-adelaide-hills/', 'Adelaide Hills removals hub'],
      ['/removalists-mount-barker/', 'Mount Barker removalists'],
    ],
    faqs: [
      ['What access details help most for an Adelaide Hills clearance?', 'Note the suburb, driveway steepness, surface type (paved or gravel), turning room for a truck, steps, outbuildings in scope and any seasonal weather considerations.'],
      ['Can ZQ clear both a Hills house and detached shed?', 'Yes, when both areas are listed in the written scope. Restricted materials such as fuel, chemicals, gas cylinders and suspected asbestos are excluded and must be left undisturbed.'],
      ['Do you quote Adelaide Hills clearances using moving rates?', 'No. Every property clearance is assessed individually on contents, labour, access, travel and disposal, then quoted as a written fixed price.'],
    ],
  },
];

const serviceBySlug = new Map([...services, ['clearance-partnerships', 'Partner referrals', 'Plan an authorised referral for a client or property.']].map(entry => [entry[0], entry]));
const serviceByRoute = {
  '/property-clearance-adelaide/': 'full',
  '/deceased-estate-clearance-adelaide/': 'estate',
  '/downsizing-services-adelaide/': 'downsizing',
  '/aged-care-clearance-adelaide/': 'aged-care',
  '/furniture-disposal-adelaide/': 'furniture',
  '/white-goods-removal-adelaide/': 'white-goods',
  '/garage-clearance-adelaide/': 'garage-shed',
  '/storage-unit-clearance-adelaide/': 'storage-unit',
  '/rubbish-removal-adelaide/': 'rubbish',
  '/rental-property-clearance-adelaide/': 'rental',
  '/commercial-clearance-adelaide/': 'commercial',
  '/pre-sale-property-clearance-adelaide/': 'pre-sale',
};
const launchServiceSlugs = new Set(services.filter(([slug]) => Object.hasOwn(serviceByRoute, `/${slug}/`)).map(([slug]) => slug));
const regionalHubSlugs = new Set(regionalHubs.map(entry => entry.slug));
const assessmentHref = pathname => {
  const service = serviceByRoute[pathname];
  return service !== 'full' && service && Object.hasOwn(clearanceServiceData.clearanceServices, service) ? quote + '?service=' + service : quote;
};
const primaryServices = services.filter(([slug]) => launchServiceSlugs.has(slug));
const indexableSlugs = new Set([
  'property-clearance-adelaide',
  ...primaryServices.map(([slug]) => slug),
  ...regionalHubSlugs,
  pricingSlug,
]);
const launchSlugs = new Set([...indexableSlugs, 'get-clearance-quote', 'clearance-partnerships', 'clearance-restricted-items']);

const escape = (value) => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const route = (slug) => `/${slug}/`;
const link = (href, text) => `<a href="${href}">${escape(text)}</a>`;
const button = (href, text, variant = 'primary') =>
  `<a class="zq-v2-button zq-v2-button-${variant}" href="${href}">${escape(text)}</a>`;
const calmServices = new Set([
  'deceased-estate-clearance-adelaide',
  'downsizing-services-adelaide',
  'aged-care-clearance-adelaide',
  'rental-property-clearance-adelaide',
]);
const serviceIconPaths = {
  'rental-property-clearance-adelaide': 'M3 10 12 3l9 7v11H3z M9 21v-8h6v8',
  'commercial-clearance-adelaide': 'M5 21V3h14v18z M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-5h4v5',
  'rubbish-removal-adelaide': 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  'pre-sale-property-clearance-adelaide': 'M14 10a5 5 0 1 0-4 4l7 7h4v-4z M7 7h1',
  'deceased-estate-clearance-adelaide': 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7',
  'downsizing-services-adelaide': 'M4 6h16v14H4z M3 3h18v3H3z M9 12h6 M12 9v6',
  'aged-care-clearance-adelaide': 'M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 5.5-7 10-7 10z',
  'furniture-disposal-adelaide': 'M5 12V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4 M5 18H3v-5a2 2 0 0 1 4 0v1h10v-1a2 2 0 0 1 4 0v5h-2 M5 18h14 M5 18v2 M19 18v2',
  'white-goods-removal-adelaide': 'M6 3h12v18H6z M6 9h12 M9 6h.01 M9 13v3',
  'garage-clearance-adelaide': 'M3 10 12 4l9 6v10H3z M6 20v-8h12v8 M6 16h12',
  'storage-unit-clearance-adelaide': 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',
};
const serviceCards = (entries = services) => entries.map(([slug, name, tagline]) => {
  const path = serviceIconPaths[slug] || 'M4 4h16v16H4z M8 12h8m-4-4v8';
  const icon = `<span class="zqh-icon" data-service="${escape(slug)}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"></path></svg></span>`;
  return `<article class="zqh-service-card clearance-card">${icon}<h3><a href="${route(slug)}">${escape(name)}</a></h3><p>${escape(tagline)}</p></article>`;
}).join('');

function hero(label, title, intro, action = '') {
  return `<section class="zqh-section zqh-dark clearance-hero">
  <div class="container clearance-intro-grid">
    <div><p class="zqh-eyebrow">${escape(label)}</p><h1>${escape(title)}</h1><p class="zqh-lead">${escape(intro)}</p>${action ? `<div class="zqh-actions">${action}</div>` : ''}</div>
  </div>
</section>`;
}

const referralQuote = quote + '?intent=partner';
const quoteProcess = `<ol class="zqh-steps clearance-process"><li><h3>Describe the property</h3><p>Start with the suburb, what needs clearing and any known access limits. Approximate details are enough to start.</p></li>
<li><h3>Confirm the scope</h3><p>Agree which belongings stay, who can give instructions and where items can go.</p></li>
<li><h3>Review the written quote</h3><p>Check the total, inclusions and exclusions. Approve any variation before it is carried out.</p></li></ol>`;

const faq = (question, answer) =>
  `<details data-clearance-faq><summary>${escape(question)}</summary><div><p>${escape(answer)}</p></div></details>`;

function infoSection(title, content, id = '') {
  return `<section class="zqh-section clearance-section"${id ? ` id="${id}"` : ''}><div class="container"><h2>${escape(title)}</h2>${content}</div></section>`;
}

const buyerOverview = (who, included, assessment, pricingNote, nextSteps, guideHref, guideLabel) => infoSection('How this service is scoped and quoted', `<div class="clearance-scope">
  <div>
    <h3>Who it suits &amp; what can be included</h3>
    <p>${who}</p>
    <p>${included}</p>
  </div>
  <div>
    <h3>Requires assessment &amp; how pricing works</h3>
    <p>${assessment}</p>
    <p>${pricingNote} Standard moving rates do not apply automatically to clearance jobs. See ${link(pricing, 'what affects Adelaide clearance cost')} before comparing written quotes.</p>
  </div>
</div>
<p><strong>What happens after you enquire:</strong> ${nextSteps} Helpful reading: ${link(guideHref, guideLabel)} · ${link(clearanceGuidesHubPath, 'All Adelaide clearance guides')}.</p>`);

// Add a pair after consent, anonymisation and public photo approval are recorded privately.
const projectPhotos = [];
const photoPath = /^\/clearance-projects\/[a-z0-9-]+\.webp$/;
function approvedPhotoPair(pair) {
  return pair.approved === true && launchSlugs.has(pair.slug) &&
    [pair.before, pair.after].every(src => typeof src === 'string' && photoPath.test(src)) &&
    pair.before !== pair.after &&
    [pair.label, pair.beforeAlt, pair.afterAlt].every(value => typeof value === 'string' && value.trim());
}

export function clearanceGalleryFiles() {
  return [...new Set(projectPhotos.filter(approvedPhotoPair).flatMap(pair => [pair.before.slice(1), pair.after.slice(1)]))];
}

export function renderClearanceGallery(slug, pairs = projectPhotos) {
  const photos = pairs.filter(pair => pair.slug === slug && approvedPhotoPair(pair));
  if (!photos.length) return '';
  const frame = (src, alt, caption) => `<figure><img src="${src}" alt="${escape(alt)}" width="960" height="720" loading="lazy" decoding="async"><figcaption>${caption}</figcaption></figure>`;
  return infoSection('Before and after clearance', photos.map(pair => `<h3>${escape(pair.label)}</h3><div class="clearance-project-pair">${frame(pair.before, pair.beforeAlt, 'Before clearance')}${frame(pair.after, pair.afterAlt, 'After clearance')}</div>`).join(''));
}

function definition(slug, label, description, body, overrides = {}) {
  const canonical = site + route(slug);
  const title = overrides.title || (slug === pricingSlug ? label : serviceDetails[slug]?.fullTitle || `${serviceDetails[slug]?.title || label} | ZQ Property Clearance`);
  return {
    output: `${slug}/index.html`,
    layout: 'clearance',
    clearanceLabel: label,
    title,
    description,
    canonical,
    robots: 'noindex,nofollow',
    themeColor: '#0a1926',
    ...(overrides.regional ? { clearanceRegional: true, areaServed: overrides.areaServed } : {}),
    ...(body ? { contentHtml: `<main id="main-content" class="zqh clearance-main"${calmServices.has(slug) ? ' data-calm' : ''}>${body}</main>` }
      : { contentFile: 'content/clearance/quote.html' }),
  };
}

export function clearancePreviewPages(env) {
  if (env.ZQ_CLEARANCE_MODE !== 'preview' || ![undefined, '', 'preview', 'development'].includes(env.VERCEL_ENV)) return [];
  return buildClearancePages();
}

export const clearanceNavigation = [
  ['House Clearance Hub', hub],
  ['Deceased Estate Clearances', route('deceased-estate-clearance-adelaide')],
  ['Partial Property Clearances', hub + '#partial-clearance'],
  ['Aged Care Clearance', route('aged-care-clearance-adelaide')],
  ['Senior Downsizing', route('downsizing-services-adelaide')],
  ['Furniture Disposal', route('furniture-disposal-adelaide')],
  ['White Goods Removal', route('white-goods-removal-adelaide')],
  ['Garage & Shed Clearances', route('garage-clearance-adelaide')],
  ['Storage Unit Clearance', route('storage-unit-clearance-adelaide')],
  ['Rubbish Removal', route('rubbish-removal-adelaide')],
  ['Rental Property Clearance', route('rental-property-clearance-adelaide')],
  ['Commercial & Office Clearance', route('commercial-clearance-adelaide')],
  ['Pre-Sale Property Clearance', route('pre-sale-property-clearance-adelaide')],
  ['Clearance Guides', clearanceGuidesHubPath],
  ['Clearance Pricing Guide', pricing],
  ['Request a Clearance Quote', quote],
];

// One stable reference to the site-wide MovingCompany entity, shared by every clearance schema node.
const businessReference = () => ({
  '@type': 'MovingCompany', '@id': site + '/#movingcompany', name: businessIdentity.listingName, url: site + '/',
});

export function clearanceReleasePages(indexing) {
  return buildClearancePages(true).map(page => {
    const slug = page.output.replace(/\/index\.html$/, '');
    const isGuide = Boolean(page.clearanceGuide);
    const indexable = indexing && (indexableSlugs.has(slug) || isGuide);
    const isHub = page.canonical === site + hub;
    const service = isHub || launchServiceSlugs.has(slug) || regionalHubSlugs.has(slug);
    if (isGuide) {
      return {
        ...page,
        clearanceLive: true,
        clearanceService: false,
        robots: indexable ? 'index,follow' : 'noindex,follow',
        jsonLd: indexable ? clearanceGuideReleaseSchema(page, { site, businessReference }).map(block => JSON.stringify(block)) : [],
      };
    }
    const breadcrumbs = [{
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: isHub
        ? [
          { '@type': 'ListItem', position: 1, name: 'Home', item: site + '/' },
          { '@type': 'ListItem', position: 2, name: page.clearanceLabel, item: page.canonical },
        ]
        : [
          { '@type': 'ListItem', position: 1, name: 'Home', item: site + '/' },
          { '@type': 'ListItem', position: 2, name: 'House clearance', item: site + hub },
          { '@type': 'ListItem', position: 3, name: page.clearanceLabel, item: page.canonical },
        ],
    }];
    const areaServed = page.areaServed
      ? { '@type': 'AdministrativeArea', name: page.areaServed }
      : { '@type': 'City', name: 'Adelaide' };
    const schema = indexable ? [{
      '@context': 'https://schema.org', '@type': service ? 'Service' : 'WebPage',
      '@id': page.canonical + (service ? '#service' : '#webpage'),
      name: page.clearanceLabel, description: page.description, url: page.canonical,
      ...(service ? { areaServed, provider: businessReference() } : { publisher: businessReference() }),
    }, ...breadcrumbs] : [];
    return { ...page, clearanceLive: true, clearanceService: service, robots: indexable ? 'index,follow' : 'noindex,follow', jsonLd: schema.map(block => JSON.stringify(block)) };
  });
}

const optionalAddOns = '<p>Property cleaning and storage are optional add-ons listed in the written quote. With your permission, we donate usable items to local charities at no extra cost if the charity accepts them.</p>';
const planningGuidance = {
  'rubbish-removal-adelaide':
    infoSection('Sort the pile before you request an assessment', `<p>Separate unusable household rubbish from clean, usable pieces. Keep the usable items accessible so they can be assessed for donation. Note whether the rubbish sits inside, behind a gate or at the kerb, and flag heavy or unsuitable materials in your brief.</p><p>List bagged household contents and bulky items separately. Mention mattresses, <a href="/white-goods-removal-adelaide/">disconnected fridges, washers or other white goods</a> (include dimensions and whether doorways are tight) or unusually heavy items so we can check handling and disposal before quoting. Leave suspected asbestos, fuel, gas cylinders and unknown liquids untouched and read the ${link(restricted, 'restricted materials guidance')} and our <a href="/clearance-guides/what-can-and-cannot-be-cleared-adelaide/">guide on what can and cannot be cleared in Adelaide</a>.</p>${optionalAddOns}`) +
    buyerOverview(
      'Suits homeowners, tenants and families facing accumulated household clutter, bagged dry rubbish, boxed leftovers or mixed non-hazardous piles across Adelaide.',
      'General household rubbish, broken domestic goods, cardboard, packaging, bagged contents and approved bulky items carried out from inside rooms, yards or garages.',
      'Mixed loads, mattresses, disconnected appliances, dense items and stairs or long carries are assessed individually. Commercial construction waste, soil, concrete and hazardous materials are excluded.',
      'Written fixed-price quotes reflect volume, weight, sorting, carrying access, travel and disposal facility rules—not a tip fee alone.',
      'We review your suburb, waste description and access notes, follow up to clarify restricted or heavy items, and send a written quote before scheduling.',
      '/clearance-guides/what-can-and-cannot-be-cleared-adelaide/',
      'What can and cannot be cleared in Adelaide',
    ),
  'rental-property-clearance-adelaide':
    infoSection('Plan around the final inspection', `<p>List the rooms to clear and agree who is arranging cleaning or repairs separately. If the key handover is close, tell us which spaces can be accessed now and which need to wait.</p><p>Check the condition report for fixtures and supplied furniture that need to stay. For anything that may still belong to a tenant, confirm who can authorise removal before including it in the scope. Book the loading bay or lift with building management if needed, then agree who provides keys and when the property is ready for inspection.</p>
<h3>End-of-lease clearance before returning keys</h3>
<ul>
  <li>Match each cleared room to the agreed list, including any balcony, car space and storage cage. Leave items of uncertain ownership in place for the property manager to review.</li>
  <li>Check that supplied furniture and remotes are still there. Tell the person arranging the final inspection about any outstanding items.</li>
  <li>Allow time for any separately arranged cleaning after the last load leaves. Return keys and access fobs only once everyone who needs entry has finished.</li>
</ul>${optionalAddOns}`) +
    buyerOverview(
      'Suits tenants vacating a rental, landlords preparing between tenancies and property managers coordinating authorised end-of-lease handovers across Adelaide.',
      'Agreed unwanted furniture, bagged rubbish, balconies, courtyards, garages and apartment storage cages, with optional end-of-lease cleaning written separately into the quote.',
      'Leftover tenant belongings require verified legal authority before removal. Repairs, wall patching, carpet treatments and restricted items are outside standard clearance scope.',
      'Every end-of-lease clearance is individually assessed on contents, stairs or lifts, parking, travel and disposal, then quoted as a written fixed price.',
      'We confirm the authorised instruction holder, review the room list and handover date, and issue a written quote for approval before work begins.',
      '/clearance-guides/rental-end-of-lease-clearance-adelaide/',
      'Rental end-of-lease clearance guide',
    ),
  'commercial-clearance-adelaide':
    infoSection('Separate office assets before the clear-out', `<p>Mark leased assets for return and move devices, drives and records into your organisation’s secure process. List which desks or chairs can leave first and which still support staff. Give the assessor the loading dock height, service lift booking windows and the deadline for returning the keys.</p>
<p>Moving to another office? Use the ${link('/adelaide-moving-guides/office-relocation-checklist-adelaide/', 'office relocation checklist')} for equipment that travels. Give the clearance team a separate list of approved items to remove, identified by floor and desk number so two identical desks cannot be mixed up.</p>
<h3>Office furniture clearance and lease-end handovers</h3>
<p>Whether you are decommissioning a small Adelaide studio, clearing unwanted workstations after downsizing floor space or handing commercial premises back to a landlord, write down desk counts, partition types, chair numbers and reception furniture separately from IT assets. Staged clear-outs allow active teams to keep operating while empty zones are cleared inside approved dock windows.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Separating staying, moving and clearing office assets"><table><caption>Separate workplace assets before requesting an assessment</caption><thead><tr><th scope="col">Asset status</th><th scope="col">How to mark it</th><th scope="col">Which service applies</th></tr></thead><tbody>
<tr><th scope="row">Staying on site</th><td>Label clearly as landlord fixture, leased return or incoming-tenant item.</td><td>Left undisturbed; excluded from both moving and clearance quotes.</td></tr>
<tr><th scope="row">Moving to new premises</th><td>Tag with destination floor and desk zone for your business move.</td><td>Quoted separately via <a href="/office-removals-adelaide/">office removalists Adelaide</a>.</td></tr>
<tr><th scope="row">Approved for clearance</th><td>List by count and room/floor after authorised sign-off.</td><td>Assessed for a written fixed-price clearance quote. ZQ does not buy office stock or offset fees.</td></tr>
</tbody></table></div>${optionalAddOns}`) +
    buyerOverview(
      'Suits Adelaide businesses, office managers, clinics, studios and commercial landlords managing unwanted office furniture or end-of-lease premises handovers.',
      'Unwanted desks, office chairs, filing cabinets, meeting tables, freestanding shelving, boxed stationery and agreed break-room items (disconnected appliances listed separately).',
      'Fit-out demolition, structural make-good, electrical disconnection, secure data destruction, records shredding and regulated warehouse waste are excluded unless separately arranged with qualified specialists.',
      'Commercial clear-outs are assessed on asset volume, dismantling, lift or dock bookings, staging windows, travel and approved recycling or disposal routes.',
      'We confirm asset ownership authority, building management access rules and staged deadlines before sending a written fixed-price commercial quote.',
      '/clearance-guides/how-house-clearance-works-adelaide/',
      'How clearance differs from commercial moves',
    ),
  'pre-sale-property-clearance-adelaide':
    infoSection('Set the scope with your selling agent', `<p>Walk the property with the agent before the photo date. Mark staging pieces to retain, identify items that can go before photography, and list anything that needs to stay through the last inspection. If a separate visit is needed, record who will provide access and approve the final scope.</p>
<h3>Pre-sale decluttering and staged clearances</h3>
<p>Many Adelaide vendors clear spare rooms, overflowing cupboards, side passages, garages and sheds before photography, then book a second agreed clearance after open inspections wrap up and before settlement. Listing both stages separately keeps hired stylist furniture, curtains and contract fixtures untouched.</p>${optionalAddOns}`) +
    buyerOverview(
      'Suits Adelaide homeowners, executors, vendors and selling agents preparing houses, townhouses or apartments for photography, open inspections and settlement.',
      'Unwanted household furniture, boxed clutter, garage and shed contents, outdoor settings and agreed pre-settlement leftovers, with optional post-clearance cleaning listed separately.',
      'Styling, staging hire, repairs, painting, landscaping and contract fixture disputes fall outside standard clearance scope. Hazards stay undisturbed.',
      'Pre-sale quotes are assessed per agreed stage—volume, labour, access, travel and disposal—and delivered in writing before work proceeds.',
      'We verify who can approve each list, confirm agent or owner key access and line up dates around photography or inspection windows.',
      '/clearance-guides/prepare-property-for-sale-clearance-adelaide/',
      'Prepare a property for sale clearance guide',
    ),
  'garage-clearance-adelaide':
    infoSection('Planning a garage clearance in Adelaide', `<p>Before a garage clearance, make a keep pile and note shelving, benches, tools and anything heavy or awkward. Describe what you can see from a safe place, and leave unlabelled containers, fuel, gas cylinders and batteries untouched until you have told us about them.</p><p>${link(hub, 'Clearing the house as well? Plan a house clearance')}.</p>`) +
    infoSection('Garage and shed access details', '<p>Access changes the handling time as much as the contents do. Include these in your brief:</p><ul><li>How the space opens: roller door, side gate or a standard door, and anything that is locked.</li><li>Where a vehicle can stop on the driveway or street, and the distance from there to the garage or shed.</li><li>Steps or narrow paths on the way out.</li><li>Shelving, benches and items too heavy to move safely.</li><li>Any area that is not safe to enter, described from where you can see it.</li></ul>') +
    buyerOverview(
      'Suits Adelaide households clearing packed single or double garages, backyard sheds, carports and workshops ahead of a move, sale or renovation.',
      'Stored household boxes, unwanted shelving (freestanding or safely unbolted), outdoor furniture, unused equipment, non-hazardous clutter and approved bulky items.',
      'Fixed structures, shed demolition, landscaping or green-waste work, motor oils, paints, fuels, gas cylinders, batteries and suspected asbestos are excluded or require specialist disposal.',
      'Written fixed-price quotes weigh density, sorting effort, carry distance from rear sheds to legal parking, travel and disposal requirements.',
      'We review your description, ask follow-up questions about locked areas or heavy pieces and issue a written quote before clearing anything.',
      '/clearance-guides/what-can-and-cannot-be-cleared-adelaide/',
      'Accepted and restricted shed items guide',
    ),
  'storage-unit-clearance-adelaide':
    infoSection('Planning a self-storage unit clearance', `<p>Commercial storage facilities operate under strict gate hours, corridor widths, loading-bay limits and account-holder rules. Checking those details before requesting an assessment avoids repeat trips or extra monthly storage renewals.</p>
<ol>
  <li>Confirm that your agreement permits authorised removal and that no lock or account holds block access.</li>
  <li>Check gate operating hours, PIN or swipe-card access, lift dimensions (for upper-level units) and whether the facility allows external trolleys or vehicles inside the loading bay.</li>
  <li>Separate boxes or furniture you want to keep—mark them clearly or collect them beforehand—so only approved clearance items leave.</li>
</ol>${optionalAddOns}`) +
    buyerOverview(
      'Suits Adelaide residents, families, executors and small businesses closing out self-storage units, lockers or overflow storage spaces.',
      'Unwanted household furniture, boxed contents, archived non-sensitive goods, garage overflow and disconnected small appliances inside the unit.',
      'Cutting locks, entering without verified account-holder authority, disputed lien units and hazardous or flammable stored goods are strictly excluded.',
      'Assessed on unit size and density, lift or corridor distance from the loading zone, sorting needs, travel and approved disposal or donation routing.',
      'We confirm facility rules, authorised access contact and your target vacate date before returning a written fixed-price quote.',
      '/clearance-guides/how-house-clearance-works-adelaide/',
      'How house and property clearance works',
    ),
  'downsizing-services-adelaide':
    infoSection('A short downsizing checklist', '<ol><li>Measure doorways and the space at the new home for pieces the resident wants to keep.</li><li>Make separate lists of items going to the new home, offered to family and ready for assessment.</li><li>Confirm lift bookings, loading access and move dates with the building contact.</li><li>Ask about short-term storage for pieces that cannot go to the new home yet, and about cleaning the old home once it is cleared.</li><li>Nominate a contact for keys, lift access and handover. Check which rooms need to be empty by each date.</li><li>Leave undecided belongings on the keep list until the resident or authorised representative gives instructions.</li></ol>') +
    infoSection('Prepare a room-by-room handover list',
      '<p>Start with the room layout and available storage at the new home. For each room in the old home, note what goes to the new address, what a relative will collect, and which items are ready for clearance assessment. Give each collection a contact and date.</p><p>Keep essential items for the first night, such as bedding, chargers and mobility aids, separate from anything marked for clearance. Agree which rooms need to be empty for handover and leave any undecided items off the removal list.</p><p>Moving into a residential aged care facility instead? Read our dedicated <a href="/aged-care-clearance-adelaide/">aged care clearance Adelaide</a> guidance.</p>') +
    buyerOverview(
      'Suits Adelaide residents and adult children helping a household transition from a larger family home into a smaller unit, townhouse or retirement village.',
      'Unwanted surplus furniture, spare-room contents, garages, sheds and boxed household goods remaining after retained pieces are moved, plus optional storage or cleaning.',
      'Valuation, antique sales, buying or selling items and restricted hazardous materials are outside scope. Kept furniture moving to the new home is quoted separately.',
      'Each clearance scope is individually assessed after the keep list is settled—priced in writing for labour, access, travel, sorting and disposal.',
      'We talk through timing, keep lists and destination access, then prepare a clear written quote with no pressure to rush undecided items.',
      '/clearance-guides/downsizing-checklist-adelaide-families/',
      'Downsizing checklist for Adelaide families',
    ),
  'aged-care-clearance-adelaide':
    infoSection('Supporting residential aged care transitions calmly', `<p>Transitioning a parent or loved one into residential aged care or supported retirement living rarely happens on a neat schedule. Families are often balancing care assessments, paperwork, room placement deadlines and decisions about decades of personal belongings.</p>
<ol>
  <li><strong>Prioritise the resident’s comfort items first:</strong> Confirm the facility’s room dimensions, electrical tagging rules and allowed furniture list, and arrange a separate move for those retained pieces.</li>
  <li><strong>Protect documents and memories:</strong> Set aside wills, medical records, photographs, letters, jewellery and keepsakes before any clearance tagging begins.</li>
  <li><strong>Allow family time without pressure:</strong> Leave undecided pieces on a hold list or ask about optional short-term storage until relatives agree.</li>
  <li><strong>Prepare the vacated home:</strong> Once essential items have left, confirm whether remaining contents should be cleared for family handover, rental return or <a href="/pre-sale-property-clearance-adelaide/">pre-sale preparation</a>.</li>
</ol>${optionalAddOns}`) +
    infoSection('Separating moving, clearance and optional add-ons', `<p>Items travelling into the aged care suite or retirement village are quoted separately as a moving job so kept belongings never mix with unwanted contents. Property clearance, optional post-clearance cleaning and optional short-term storage are set out clearly in a separate written clearance quote after assessment.</p>
<div class="clearance-scope" style="margin-top: 1.25rem;">
  <div>
    <h3>Coordinating facility access &amp; scheduling</h3>
    <ul>
      <li>Check resident move-in hours, lift padding rules and loading-bay clearance with the facility before booking.</li>
      <li>Stage the family home clearance in calm phases if relatives live interstate or need extra weekends to collect keepsakes.</li>
      <li>Measure the resident’s new room doorways and floor space before deciding which armchair, bed or tallboy moves across.</li>
    </ul>
  </div>
  <div>
    <h3>Preparing your aged care clearance quote brief</h3>
    <ul>
      <li>Nominate one authorised family contact to approve the keep list and receive the written scope.</li>
      <li>Note the suburb, approximate room count, stairs or access limits and any outbuildings or garages included.</li>
      <li>Flag disconnected appliances, heavy pieces or uncertain shed containers early so nothing unsafe is disturbed.</li>
    </ul>
  </div>
</div>
<p style="margin-top: 1rem;">If you are a retirement village coordinator, aged care provider or social worker making a referral with the family’s permission, see <a href="/clearance-partnerships/">partner referrals</a>. Note: ZQ Removals is a private moving and clearance provider—we do not claim NDIS registration, government funding approvals or approved-provider healthcare status.</p>`) +
    buyerOverview(
      'Suits Adelaide families, adult children, authorised representatives and care coordinators arranging a home clearance alongside a move into residential aged care or retirement living.',
      'Agreed surplus household furniture, whitegoods (disconnected), linen, boxed items, garages and sheds—with optional charity donation, short-term storage or cleaning.',
      'ZQ does not provide medical, legal, financial or estate-valuation advice, and does not buy or sell contents. Restricted items stay undisturbed.',
      'Assessed individually from the rooms in scope, family sorting needs, access conditions, travel and approved disposal or donation arrangements.',
      'One calm point of contact reviews your timeline and authorisation, confirms what stays and sends a written fixed-price quote before any work starts.',
      '/clearance-guides/downsizing-checklist-adelaide-families/',
      'Downsizing and aged care family checklist',
    ),
  'furniture-disposal-adelaide':
    infoSection('Old couch or lounge disposal', '<p>For a worn couch or sofa you want removed, describe the piece and send photos of the item and any tight turns, stairs or lift on the way out. The size, carry and agreed dismantling help determine the handling scope before a price is confirmed.</p><p>Keeping the sofa and sending it to another address? Arrange <a href="/furniture-removalists-adelaide/">furniture pickup and delivery</a> instead.</p>') +
    infoSection('Bulky household items we regularly assess', '<p>Beyond single couches, Adelaide households ask us to clear worn or oversized pieces including corner modular lounges, recliners, mattresses and ensembles, dining tables and chairs, freestanding wardrobes, tallboys, dressers, bookcases, entertainment units, beds and outdoor settings. Need a fridge, freezer, washer or dryer removed instead? Use our dedicated <a href="/white-goods-removal-adelaide/">white goods and appliance removal</a> page.</p>') +
    infoSection('Where unwanted furniture may go', '<p>Usable furniture can be donated to local charities at no extra cost, provided the charity accepts it. Damaged or unsuitable items need an accepted recycling or disposal route. List items such as sofas, tables, chairs, bed frames and cabinets. Note the dimensions, level, tight corners and whether dismantling may be needed before we confirm handling and acceptance.</p>') +
    infoSection('What a furniture disposal quote covers', `<div class="clearance-scope"><div><h3>Listed in the written quote</h3><ul><li>Carrying each agreed item out from where it sits, including the stairs, lifts and corners noted at assessment.</li><li>Any dismantling agreed before the work.</li><li>Donation of usable pieces when a charity accepts them.</li><li>An accepted recycling or disposal route for the rest.</li></ul></div><div><h3>Assessed separately or not included</h3><ul><li>Mattresses, appliances and unusually heavy items.</li><li>Council kerbside collections, which have their own eligibility and set-out rules.</li><li>Buying or selling furniture: ZQ does not buy or sell belongings.</li></ul></div></div>
<div class="table-wrap" tabindex="0" role="region" aria-label="Single furniture piece versus multi-item room load comparison" style="margin-top: 1.25rem;"><table><caption>What differs between a single piece and a room load</caption><thead><tr><th scope="col">Assessment factor</th><th scope="col">Single sofa or bulky piece</th><th scope="col">Several pieces or room load</th></tr></thead><tbody>
<tr><th scope="row">Item details needed</th><td>Type, approximate size and photos if stairs or tight turns apply.</td><td>Room-by-room list, bulky weights and any dismantling needs.</td></tr>
<tr><th scope="row">Handling &amp; access</th><td>Doorway width, lift booking or stair flight count to the truck.</td><td>Sorting kept vs cleared pieces, loading order and multiple carries.</td></tr>
<tr><th scope="row">Destination</th><td>Charity donation if accepted, otherwise recycling or disposal facility.</td><td>Mixed donation, recycling and disposal routing confirmed in writing.</td></tr>
</tbody></table></div>`) +
    buyerOverview(
      'Suits homeowners, renters, downsizers and landlords needing one bulky item or several unwanted pieces carried out from inside a house, unit or garage.',
      'Sofas, modular lounges, beds, mattresses (assessed separately), wardrobes, dining suites, cabinets, desks and outdoor furniture.',
      'Hard-wired appliances, pianos, safes, hazardous materials and buying/selling furniture are excluded or assessed separately.',
      'Written fixed-price quotes reflect item count, weight, dismantling, stairs or lift access, travel and disposal facility rules.',
      'Share the item list, suburb and indoor access notes; we confirm acceptance, donation eligibility and disposal in writing before booking.',
      '/clearance-guides/what-happens-to-unwanted-furniture-adelaide/',
      'What happens to unwanted furniture in Adelaide',
    ),
  'white-goods-removal-adelaide':
    infoSection('Accepted household appliances and mandatory preparation', `<p>White goods require individual assessment because of their weight, doorway clearances and South Australian recycling or disposal rules. Commonly requested items include:</p>
<ul>
  <li>Fridges, bar fridges and chest or upright freezers.</li>
  <li>Front-load and top-load washing machines.</li>
  <li>Electric tumble dryers and freestanding dishwashers.</li>
  <li>Unwanted standalone kitchen appliances such as microwaves (list built-in ovens or cooktops separately).</li>
</ul>
<h3>Required before collection day</h3>
<p>Every appliance must be <strong>disconnected from power, water and gas, completely emptied, defrosted and drained</strong> before our crew arrives. ZQ does not perform electrical, plumbing, gas fitting or refrigerant degassing work. Built-in or hard-wired appliances must be safely disconnected by a licensed tradesperson beforehand.</p>`) +
    infoSection('Recycling and official South Australian guidance', `<p>Working, clean appliances may be offered to local charities with your permission if the charity accepts electrical items. Non-working or unsuitable appliances go to an approved SA recycling or disposal facility. Check <a href="https://www.whichbin.sa.gov.au/" target="_blank" rel="noopener noreferrer">Which Bin SA (whichbin.sa.gov.au)</a> and <a href="https://www.greenindustries.sa.gov.au/" target="_blank" rel="noopener noreferrer">Green Industries SA (greenindustries.sa.gov.au)</a> for council kerbside and state recycling information.</p>${optionalAddOns}`) +
    buyerOverview(
      'Suits Adelaide households, renters, landlords and property managers replacing or clearing unwanted bulky appliances without moving them outside themselves.',
      'Indoor carry-out from kitchens, laundries, garages or upstairs units (subject to stair/lift access), loading and approved recycling, donation or disposal routing.',
      'Electrical, plumbing, gas or refrigerant disconnection is strictly excluded. Unemptied, leaking or defrosting units cannot be loaded safely.',
      'Assessed per appliance, weight, stairs or lift turns, doorway removal needs, travel and approved facility disposal rules—quoted in writing.',
      'List each appliance type, confirm it will be disconnected and emptied, note stairs or narrow doors, and receive a written quote before booking.',
      '/clearance-guides/what-happens-to-unwanted-furniture-adelaide/',
      'Donation, recycling and disposal guide',
    ),
  'deceased-estate-clearance-adelaide':
    infoSection('What happens during an estate clearance?', '<ol><li>Nominate the executor or other authorised contact who can agree the written scope and approve changes.</li><li>Walk through each room with the family’s keep list. Mark documents, photographs, jewellery and keepsakes before assessment.</li><li>Agree a destination for each item that leaves. Set disputed or undecided items aside until the authorised contact gives instructions.</li><li>Confirm who provides keys, when relatives can collect retained belongings and whether the clearance needs to be staged for handover.</li></ol>') +
    infoSection('Deceased estate clean-up, donation and storage', `<p>Usable belongings can be donated to local charities at no extra cost, with the authorised contact’s permission and the charity’s acceptance. Once the agreed contents are cleared, the property can be cleaned ready for sale or handover if cleaning is included in the quote. Belongings the family wants to keep but cannot take yet can go into short-term storage while the estate is settled, or we can quote for <a href="/house-removals-adelaide/">moving the items the family keeps</a>. ZQ does not buy or sell items.</p>`) +
    infoSection('Deceased estate furniture removal: Keep, move, donate or dispose', `<p>Agree who can approve each list before assessment.</p><ul>
<li><strong>Keep:</strong> Record which belongings stay on site or are being held for a decision. Mark their location so they cannot be confused with clearance items.</li>
<li><strong>Move:</strong> List the pieces going to a named person or address and note any stairs, tight turns or dismantling the assessment should cover.</li>
<li><strong>Donate:</strong> Ask the authorised contact to approve donation and keep those pieces separate. A charity must confirm that it accepts them.</li>
<li><strong>Dispose:</strong> List items approved for clearance that cannot be donated. Flag damaged, heavy or restricted items before the quote so handling and acceptance can be assessed.</li>
</ul><p>The written quote should identify what can leave and what stays. A clearance does not include a valuation and does not promise resale proceeds. If the estate arranges a sale separately, leave those pieces off the clearance list.</p><p>${link('/furniture-disposal-adelaide/', 'See where unwanted furniture may go')}.</p>`) +
    infoSection('When family members are coordinating from different places', '<p>Nominate one contact to send the final keep list, arrange local access and confirm the written scope. Agree how family collections will be marked and when they will happen. If a room is still being sorted or relatives need more time, leave it outside the first assessment or discuss a separate visit.</p><p>For example, if two relatives want the dining table, mark it “hold” on the room list and leave it out of the quote. Confirm who will collect it before the keys are due back. If that collection falls through, ask the authorised contact to review the plan rather than assuming the table can go.</p><p>If the property is going on the market once it is empty, <a href="/pre-sale-property-clearance-adelaide/">plan the clearance around photography and inspections</a>.</p>') +
    infoSection('Authorised contact & retained valuables checklist', `<p>ZQ does not provide legal, probate or valuation advice. Before requesting an assessment, confirm these practical items so nothing personal or disputed is included by mistake:</p>
<ul>
  <li><strong>Authority to instruct:</strong> Confirm which executor, administrator, attorney or authorised family representative can approve the written scope and any later additions.</li>
  <li><strong>Documents &amp; valuables set aside:</strong> Remove or lock away wills, titles, bank statements, passports, tax records, cash, jewellery, photographs and sentimental keepsakes before assessment.</li>
  <li><strong>Items with expected resale value:</strong> If the family plans to sell, auction or appraise furniture or collectables separately, leave those pieces off the clearance list. ZQ does not buy goods or promise resale proceeds.</li>
  <li><strong>Retained family items:</strong> Mark any pieces being moved to another address separately for a <a href="/house-removals-adelaide/">residential moving quote</a>.</li>
</ul>`) +
    buyerOverview(
      'Suits executors, families, estate solicitors and interstate representatives clearing a deceased estate property in Adelaide at an unhurried, agreed pace.',
      'Full or partial estate clean-out, room-by-room furniture removal, garages and sheds, optional charity donation, short-term storage and post-clearance cleaning.',
      'Estate valuation, probate administration, dispute resolution, buying or selling contents and hazardous material removal are outside clearance scope.',
      'Every estate clearance is individually assessed—considering volume, sorting, access, staged visits, travel and disposal—and delivered as a written fixed-price quote.',
      'We confirm the authorised contact, local key holder and items held aside, then send a clear written quote before any item is removed.',
      '/clearance-guides/organise-deceased-estate-clearance-adelaide/',
      'How to organise a deceased estate clearance',
    ),
};

const extraServiceFaqs = {
  'pre-sale-property-clearance-adelaide': faq('How do I clear a house before selling?', 'Confirm which furniture or staging pieces stay with your selling agent, clear non-staging rooms before photography, and schedule optional post-clearance cleaning before open inspections or settlement.'),
  'furniture-disposal-adelaide': faq('Can unwanted furniture be collected without dropping it off myself?', 'Yes. We carry agreed items directly from inside your home, unit or garage and handle donation, recycling or disposal, unlike customer drop-off or council kerbside set-out collections.'),
  'garage-clearance-adelaide': faq('How do I prepare for a garage clearance?', 'Mark tools, benches and fixed shelving that must stay, clear a safe walkway where possible, and leave suspected asbestos, fuel, gas cylinders and unlabelled containers untouched until disclosed.'),
  'rental-property-clearance-adelaide': `<details data-clearance-faq><summary>How do landlords arrange property clearance?</summary><div><p>Separate contents clearance from end-of-lease cleaning, confirm who holds legal authority to dispose of any leftover tenant items under <a href="https://www.sa.gov.au/topics/housing/renting-and-letting" target="_blank" rel="noopener noreferrer">South Australian renting rules</a> and <a href="https://www.cbs.sa.gov.au/" target="_blank" rel="noopener noreferrer">Consumer and Business Services</a>, then send the room list and handover date.</p></div></details>`,
  'commercial-clearance-adelaide': `<details data-clearance-faq><summary>Is commercial clearance the same as an office relocation?</summary><div><p>No. Commercial clearance removes unwanted office furniture and clear-out contents, whereas an <a href="/office-removals-adelaide/">office relocation in Adelaide</a> moves equipment and workstations you are keeping to your new premises.</p></div></details>`,
};
const serviceFaqHtml = (slug, question, answer, details) => `${faq(question, answer)}${faq(details.question, details.answer)}${extraServiceFaqs[slug] || ''}`;

function buildClearancePages(live = false) {
  const assessmentLabel = live ? 'Request a clearance assessment' : 'View the enquiry walkthrough';
  const assessmentAction = button(quote, assessmentLabel);
  const houseAssessment = button(assessmentHref(hub), live ? 'Get a house clearance quote' : assessmentLabel);
  const houseCall = live ? button('tel:' + businessIdentity.phone.tel, 'Call ' + businessIdentity.phone.display, 'outline') : '';
  const referralAction = button(referralQuote, live ? 'Request an assessment for a referral' : 'View the referral walkthrough');

  const regionalPages = regionalHubs.map(region => definition(
    region.slug,
    region.label,
    region.description,
    [
      hero(region.eyebrow, region.h1, region.lead, assessmentAction + houseCall),
      infoSection('Suburbs and council areas covered', `<p>${escape(region.suburbsNote)}</p><p>Availability, loading access and travel are confirmed from your exact suburb and written scope. See ${link(hub, 'all Adelaide house clearance options')} or ${link(pricing, 'how clearance quotes are calculated')}.</p>`),
      infoSection('Local property and access considerations', region.housingCopy),
      infoSection('Clearance services available in this corridor', `<div class="zqh-service-grid clearance-grid">${serviceCards(primaryServices.slice(0, 6))}</div><p class="clearance-inline-links">${link('/white-goods-removal-adelaide/', 'White goods removal')}${link('/storage-unit-clearance-adelaide/', 'Storage unit clearance')}${link('/commercial-clearance-adelaide/', 'Commercial clearance')}${link('/clearance-guides/rental-end-of-lease-clearance-adelaide/', 'End-of-lease guide')}${link('/clearance-guides/downsizing-checklist-adelaide-families/', 'Downsizing guide')}${link(clearanceGuidesHubPath, 'All clearance guides')}</p>`),
      infoSection('Assessment before a fixed price', quoteProcess + `<p>ZQ assesses every property clearance separately from published moving rates. Request a written fixed-price quote after sharing your suburb, rooms in scope, access and handover timing.</p>`),
      infoSection('Local moving pages for kept belongings', `<p>Moving furniture you are keeping to another address? Use the matching moving page for published moving rates and a separate moving enquiry:</p><ul>${region.movingLinks.map(([href, text]) => `<li>${link(href, text)}</li>`).join('')}</ul>`),
      infoSection('Common questions', `<div class="zqh-faq-list">${region.faqs.map(([q, a]) => faq(q, a)).join('\n')}</div><div class="zqh-actions">${assessmentAction}${houseCall}</div>`),
    ].join(''),
    { title: region.fullTitle, regional: true, areaServed: region.areaServed },
  ));

  const guidePages = buildClearanceGuidePages({ live, site, button, quote, callButton: houseCall, businessReference });

  return [
    definition(
      'property-clearance-adelaide',
      'House Clearance Adelaide',
      'House clearance in Adelaide for full or partial property clear-outs, estates, downsizing, furniture & sheds. Request a written assessed quote.',
      [
        hero('ZQ Property Clearance', 'House Clearance Adelaide', 'Clear a single room, an entire home or a vacant property. Tell us what stays, what goes and when you need the property ready. ZQ assesses the contents, access and disposal before giving you a written fixed-price quote.', houseAssessment + houseCall),
        infoSection('Find the right clearance', `<p>Whether you need a house clean-out, residential property clearance, household contents removal or help with selected items, choose the option closest to your situation. If you are not sure where to begin, describe the property rather than trying to list every item.</p><div class="zqh-service-grid clearance-grid">${serviceCards(live ? primaryServices : services)}</div>`),
        infoSection('Which service fits your job?', `<div class="table-wrap" tabindex="0" role="region" aria-label="Comparison of moving and clearance services"><table><caption>Compare Adelaide moving, clearance and disposal options</caption><thead><tr><th scope="col">Service</th><th scope="col">Best for</th><th scope="col">How it is quoted</th></tr></thead><tbody>
<tr><th scope="row">Furniture removals</th><td>Moving belongings you are keeping to a new address.</td><td>Separate moving enquiry using published moving rates.</td></tr>
<tr><th scope="row">Full or partial house clearance</th><td>Clearing whole homes, nominated rooms or vacant properties.</td><td>Assessed written fixed-price quote.</td></tr>
<tr><th scope="row">Furniture disposal</th><td>Carrying out unwanted lounges, beds, wardrobes or tables.</td><td>Assessed written fixed-price quote.</td></tr>
<tr><th scope="row">White goods removal</th><td>Disconnected, emptied fridges, washers, dryers and dishwashers.</td><td>Assessed written fixed-price quote.</td></tr>
<tr><th scope="row">Household rubbish removal</th><td>Bagged domestic rubbish, clutter and mixed non-hazardous piles.</td><td>Assessed written fixed-price quote.</td></tr>
<tr><th scope="row">Cleaning or storage add-ons</th><td>Post-clearance cleaning or short-term holding of undecided items.</td><td>Quoted explicitly as optional line items when requested.</td></tr>
</tbody></table></div>`),
        infoSection('Full house clearance or partial?', `<p>For a full house clearance or complete house cleanout, list the rooms, cupboards and outdoor areas to include. A partial clearance can cover a single bedroom, spare room or selected belongings. Mark everything that needs to stay.</p>
<h3>House, garage and shed clearance</h3><p>A garage or shed is included only when the written scope lists it. For outdoor furniture or shed contents, see our <a href="/garage-clearance-adelaide/">garage and shed clearance guidance</a>. Green waste, landscaping and structural demolition are not part of a standard clearance.</p>
<h3>Landlords, property managers and end-of-tenancy handovers</h3><p>Confirm who can authorise removal, which belongings or fixtures must stay and the key handover date. See <a href="/rental-property-clearance-adelaide/">rental property clearance</a> for handover planning.</p><p>${button(quote + '?service=partial', live ? 'Request a partial clearance assessment' : 'Preview a partial clearance enquiry')}</p>`, 'partial-clearance'),
        infoSection('Removalist or clearance service?', `<p>A removalist moves the belongings you are keeping to another address and works from a published moving price list. A clearance removes belongings you no longer want from a property, so it is assessed and quoted for the agreed job. Many properties need both: move what you keep first, then have the rest assessed for clearance. See ${link('/removalists-adelaide-prices/', 'how Adelaide moving prices work')} for the move, or read ${link('/clearance-guides/how-house-clearance-works-adelaide/', 'house clearance versus furniture removals')}.</p>`),
        infoSection('What can be included in a house clearance?', `<p>We assess agreed contents in houses, units, townhouses, apartments and self-storage units. Start with ordinary household items such as sofas, tables, bed frames, boxed belongings or outdoor furniture. List mattresses, appliances and very heavy pieces separately so we can confirm handling and the destination before quoting. Leave anything hazardous or unknown in place and check the ${link(restricted, 'restricted items guidance')}.</p>
<h3>Help us plan a safe way out</h3><p>Tell us where the truck can load. Note stairs, lift bookings, narrow gates and the distance from the property to the loading spot. A large wardrobe or an awkward turn may take more people or time than the room count suggests. Do not try to move heavy items for the assessment.</p>`),
        infoSection('Prepare for a house clearance', '<ol><li>Make a room-by-room list of what stays, what is going to another address and what is ready for clearance. Mark documents, keys, valuables and keepsakes clearly.</li><li>Note any rooms or outbuildings that are not in scope. Leave disputed or undecided belongings off the removal list.</li><li>Confirm who can authorise the scope, provide keys and book any loading bay or lift. Include the handover date, even if timing is still tentative.</li></ol><h3>Photo preparation &amp; access notes (optional for follow-up)</h3><p>Photos are not uploaded on our initial enquiry form, but taking 3&ndash;5 quick phone photos of the fullest rooms, heavy items, stairs, lift doors or narrow gates makes follow-up assessment much faster if requested. Contents clearance covers removing agreed items from the property; optional post-clearance cleaning is scoped separately in your written quote if you need the space swept or cleaned for handover.</p>'),
        infoSection('A room-by-room example for your assessment', `<p>Use one line per space. Start with the room, then note what stays, what leaves and anything that affects access. For example:</p>
<ul>
  <li><strong>Lounge:</strong> Keep the bookcase. Assess a three-seat sofa for removal. The front steps lead to a narrow gate.</li>
  <li><strong>Bedroom:</strong> Leave the wardrobe and its contents untouched until the family decides. A relative will collect the bed frame before handover.</li>
  <li><strong>Garage:</strong> Clear the loose boxes only. The shelving belongs to the landlord and stays in place.</li>
</ul>
<p>If the bed frame is still there on the day, leave it off the clearance list unless the authorised contact agrees to a change in writing. Use our <a href="/property-clearance-adelaide/#clearance-planner">property clearance preparation planner</a> to organise a room-by-room brief, or for a family handover see ${link('/deceased-estate-clearance-adelaide/', 'how to separate keepsakes and family collections')}.</p>`, 'clearance-brief'),
        infoSection('From first brief to a fixed quote', `${quoteProcess}<p>We use the brief to assess crew size, expected labour time, the vehicle and whether disposal charges apply. Moving rates do not apply automatically to clearance work. For homes with a handover deadline, say when keys are due back and whether someone can provide access before then. Ask which disposal charges are included in the written scope; a dumping fee is not the total cost of clearing the property. See ${link(pricing, 'how Adelaide house clearance quotes are calculated')} before comparing written quotes.</p><div class="zqh-actions">${houseAssessment}${houseCall}</div>`),
        infoSection('Clear, donate, clean and store', '<p>Make a written keep list before anything is removed. With your permission, usable furniture and household items are donated to local charities at no extra cost, provided the charity accepts them. Items that cannot be donated go to an accepted recycling or disposal route.</p><p>Property cleaning can be added to your quote so the home is left ready for sale, inspection or handover. Short-term storage is available for belongings that need to wait, such as items the family has not decided on or furniture for a smaller home.</p>'),
        infoSection('Adelaide clearance regions and planning guides', `<div class="clearance-scope">
<div><h3>Regional clearance hubs</h3><ul>
  <li>${link('/house-clearance-northern-suburbs-adelaide/', 'Northern suburbs house clearance')} (Playford, Salisbury, Tea Tree Gully &amp; Gawler)</li>
  <li>${link('/house-clearance-southern-suburbs-adelaide/', 'Southern suburbs house clearance')} (Marion, Glenelg, Brighton, Mitcham &amp; Unley)</li>
  <li>${link('/property-clearance-adelaide-hills/', 'Adelaide Hills property clearance')} (Mount Barker &amp; surrounding Hills)</li>
</ul><p>Our Adelaide service-area listings cover ${businessIdentity.serviceAreas.filter(area => area === 'Adelaide CBD' || area.endsWith(' suburbs')).map(escape).join(', ')}. See our <a href="/removalists-adelaide/">Adelaide coverage</a> and include your suburb so we can confirm clearance availability and access.</p></div>
<div><h3>Helpful clearance guides</h3><ul>
  <li>${link('/clearance-guides/how-house-clearance-works-adelaide/', 'How house clearance works in Adelaide')}</li>
  <li>${link('/clearance-guides/house-clearance-checklist-adelaide/', 'Room-by-room house clearance checklist')}</li>
  <li>${link('/clearance-guides/what-happens-to-unwanted-furniture-adelaide/', 'What happens to unwanted furniture?')}</li>
  <li>${link('/clearance-guides/what-can-and-cannot-be-cleared-adelaide/', 'What can and cannot be cleared?')}</li>
  <li>${link('/clearance-guides/organise-deceased-estate-clearance-adelaide/', 'How to organise a deceased estate clearance')}</li>
  <li>${link('/clearance-guides/prepare-property-for-sale-clearance-adelaide/', 'Preparing a property for sale clearance')}</li>
  <li>${link('/clearance-guides/rental-end-of-lease-clearance-adelaide/', 'Rental end-of-lease clearance planning')}</li>
  <li>${link('/clearance-guides/downsizing-checklist-adelaide-families/', 'Downsizing checklist for Adelaide families')}</li>
  <li>${link(clearanceGuidesHubPath, 'Browse all Adelaide clearance guides')}</li>
</ul></div>
</div>`),
        renderClearanceGallery('property-clearance-adelaide'),
        infoSection('Common questions', `<div class="zqh-faq-list">
${faq('What is involved in a house clearance?', 'We agree which rooms and belongings are in scope, what stays and where items will go. The written quote lists any agreed outdoor areas, cleaning or storage.')}
${faq('How do I organise a house clearance?', 'Start with the property suburb, access, the rooms or items to clear and your preferred handover date. Mark what must stay and request an assessment.')}
${faq('Does the council do house clearance?', 'Council hard rubbish collections are limited and may suit eligible items you can put out for collection. For a property clearance, we assess the agreed contents, indoor access and handling. Check with your council for its collection limits.')}
${faq('How is a fixed price worked out?', 'Volume, access, safe handling, sorting and disposal are assessed before a written quote. The amount is based on the agreed clearance scope.')}
<details data-clearance-faq><summary>What should I leave out of a clearance?</summary><div><p>Flag hazardous or unknown materials before assessment. Read the ${link(restricted, 'restricted items guidance')}.</p></div></details>
${faq('Can you clean the property after the clearance?', 'Yes. Ask for cleaning to be included in your written quote and the property can be cleaned once the agreed contents are removed.')}
${faq('Do you buy furniture or sell items for us?', 'No. ZQ does not buy or sell belongings. Usable items can be donated, and the rest is recycled or disposed of.')}
${faq('What happens to belongings left after moving?', 'Move everything you are keeping first, then list the remaining furniture, boxes or outdoor items for a clearance assessment. Usable pieces can be donated with your permission, and the rest is routed to recycling or disposal.')}
${faq('What information is needed for a clearance quote?', 'Share your suburb, property type and approximate size, full or partial clearance scope, access details such as stairs, lifts or parking, preferred date, items to keep, items to remove, and any restricted or heavy items. Photos are not uploaded on the initial enquiry form.')}
</div>
<p>${link(pricing, 'What affects a clearance price?')} · ${link(partners, 'Clearance partnerships')}</p><div class="zqh-actions">${houseAssessment}${houseCall}</div>`),
      ].join(''),
      { title: 'House Clearance Adelaide | Property Clear-Outs | ZQ' },
    ),
    ...(live ? primaryServices : services).map(([slug, name, , intro, inclusions, exclusions, question, answer]) => {
      const details = serviceDetails[slug];
      const serviceAssessment = button(assessmentHref(route(slug)), assessmentLabel);
      return definition(slug, `${name} Adelaide`, details.description, [
        hero('ZQ Property Clearance', `${name} in Adelaide`, intro, serviceAssessment + houseCall),
        infoSection('What to include in your brief', `<div class="clearance-scope"><div><h3>Tell us about</h3><p>${escape(inclusions)}</p></div><div><h3>Not automatically included</h3><p>${escape(exclusions)}</p></div></div>`),
        infoSection('Assessment before a fixed price', quoteProcess),
        planningGuidance[slug] || '',
        renderClearanceGallery(slug),
        infoSection('Before work begins', `<div class="zqh-faq-list">${serviceFaqHtml(slug, question, answer, details)}</div>
<p>List your suburb, loading arrangements and any building restrictions. ${link(restricted, 'Check restricted items')} before moving anything unsuitable.</p>`),
        infoSection('Related clearance options', `<div class="zqh-service-grid clearance-grid">${serviceCards(details.related.filter(rel => !live || launchSlugs.has(rel)).map(rel => serviceBySlug.get(rel)).filter(Boolean))}</div><p class="clearance-inline-links">${link(hub, 'Compare all property clearance options')}${link(pricing + (details.pricingAnchor || ''), details.pricingAnchor ? 'What affects the cost of estate clearance?' : slug === 'commercial-clearance-adelaide' ? 'Read the pricing guide' : 'What affects house clearance costs in Adelaide')}${link(clearanceGuidesHubPath, 'Read clearance guides')}</p>`),
      ].join(''));
    }),
    ...regionalPages,
    ...guidePages,
    definition(pricingSlug, 'How Much Does a House Clearance Cost in Adelaide?', 'How much does a house clearance cost in Adelaide? Compare house clearance prices, volume, stairs, travel, cleaning and disposal for written quotes.', [
      hero('Clearance pricing guide', 'How Much Does a House Clearance Cost in Adelaide?', 'A house clearance is priced for the agreed job, not by the standard moving rate or the tip fee alone. Send your property details for an assessed, written fixed-price quote.', assessmentAction + houseCall),
      // TODO: confirm with owner when a public clearance tariff is approved.
      infoSection('The main cost drivers', `<dl class="clearance-costs">
<div><dt>Contents and weight</dt><dd>A few pieces are different from several dense rooms or an adjoining shed. Note bulky, heavy or unusually dense items separately.</dd></div>
<div><dt>Crew, labour and vehicle</dt><dd>The amount to sort, dismantle, carry and load determines the labour time and number of workers. The vehicle depends on volume, weight and where it can safely load.</dd></div>
<div><dt>Access and handling</dt><dd>Stairs, a booked service lift or a long carry to the truck can change the work even when two homes hold similar contents.</dd></div>
<div><dt>Disposal fee</dt><dd>Every clearance job carries a $140 disposal (dump) fee, GST included. Labour, travel and any special handling are assessed for your job and set out in the written quote.</dd></div>
<div><dt>Travel and destinations</dt><dd>Tell us the property suburb and where retained items need to go. Travel, the material type and volume and any special handling are assessed for your job.</dd></div>
<div><dt>Sorting and retained belongings</dt><dd>Clearing an agreed room is different from sorting mixed belongings and keeping documents, furniture or keepsakes separate.</dd></div>
<div><dt>Destinations and add-ons</dt><dd>Item type and acceptance rules can affect disposal. Donating usable items costs nothing extra. Cleaning and storage are optional add-ons listed in the written quote.</dd></div>
</dl>`),
      infoSection('What changes pricing across different clearance jobs', `<div class="table-wrap" tabindex="0" role="region" aria-label="Cost factors by Adelaide clearance job type"><table><caption>How scope affects different property clearance enquiries</caption><thead><tr><th scope="col">Clearance type</th><th scope="col">Primary factors reviewed</th><th scope="col">Common optional or separate items</th></tr></thead><tbody>
<tr><th scope="row">Single furniture or lounge</th><td>Dimensions, carry path, stairs, lift booking and agreed dismantling.</td><td>Charity donation if accepted; mattresses assessed separately.</td></tr>
<tr><th scope="row">White goods &amp; appliances</th><td>Weight, doorway turns, stairs and confirmed disconnection.</td><td>No electrical, plumbing or refrigerant work performed.</td></tr>
<tr><th scope="row">Partial room clearance</th><td>Keeping adjacent furniture untouched, volume and parking distance.</td><td>Additional rooms require a revised written quote.</td></tr>
<tr><th scope="row">Full house clearance</th><td>Room count, cupboards, density, access, travel and disposal.</td><td>Optional cleaning or short-term storage listed separately.</td></tr>
<tr><th scope="row">Garage or shed clearance</th><td>Density, sorting, shelving, carry distance and excluded hazards.</td><td>Unlabelled chemicals, fuel and asbestos excluded.</td></tr>
<tr><th scope="row">Storage unit clearance</th><td>Gate hours, upper-level lifts, corridor length and authority check.</td><td>Kept boxes moved separately beforehand.</td></tr>
<tr><th scope="row">Rental or pre-sale clearance</th><td>Handover or photography dates, staged visits and fixture protection.</td><td>End-of-lease cleaning optional; repairs excluded.</td></tr>
<tr><th scope="row">Commercial clear-outs</th><td>Desk count, dock height, lift bookings and after-hours windows.</td><td>Data destruction, demolition and make-good excluded.</td></tr>
</tbody></table></div>
<div class="zqh-actions" style="margin-top: 1.25rem;">${assessmentAction}${houseCall}</div>`),
      infoSection('Single room vs full house clearance', '<p>A single room or bulky item job focuses on carry distance, stairs, lifts and whether dismantling or donation applies. A full house clearance adds room-by-room sorting, cupboard contents, outbuildings, kept-item protection and multiple loading trips. That is why every enquiry is assessed from your actual scope and access rather than priced by bedroom count alone.</p>'),
      infoSection('Planning the clearance itself?', `<p>This guide explains cost. For what a clearance includes, how to separate items to keep and what to prepare before an assessment, see ${link(hub, 'house clearance in Adelaide')}. Clearing for a particular reason? Read about ${link(route('pre-sale-property-clearance-adelaide'), 'pre-sale clearance')}, ${link(route('rental-property-clearance-adelaide'), 'rental handovers')}, ${link(route('aged-care-clearance-adelaide'), 'aged care transitions')}, ${link(route('storage-unit-clearance-adelaide'), 'storage units')}, ${link(route('white-goods-removal-adelaide'), 'white goods removal')} or ${link(route('commercial-clearance-adelaide'), 'office and commercial clear-outs')}.</p>`),
      infoSection('Two clearances can need different quotes', '<p>A sofa and table beside a driveway may need a short carry and straightforward loading. Similar pieces in an upstairs unit may need a booked lift, measured turns or agreed dismantling. For a full property, a shed with mixed contents adds a separate sorting and handling decision. Give us the details for each area rather than guessing from the number of bedrooms.</p><p>A disposal fee alone is not the total clearance price. Ask whether the written total includes sorting, carrying, transport and disposal, and what would change if a charity could not accept a piece of furniture.</p>'),
      infoSection('What affects deceased estate clearance cost?', `<p>Ask whether the estate needs one agreed clearance or staged visits around family decisions, an auction or property handover. Write down who can approve changes, which belongings must stay and how any agreed donation or disposal is handled.</p><p>${link('/deceased-estate-clearance-adelaide/', 'Read the estate clearance planning guide')} or ${link(hub, 'see what a house clearance covers')}.</p>`, 'estate-clearance-cost'),
      infoSection('What to check in your written fixed-price quote', '<ul><li>Rooms, outdoor areas and estimated volume, plus any bulky items that need extra handling.</li><li>Labour and access requirements, including stairs, lifts and the route to the truck.</li><li>Travel and agreed destinations for retained items, donation or disposal.</li><li>Optional cleaning or storage, exclusions, applicable GST and how changes will be approved.</li></ul>'),
      infoSection('Not part of a standard clearance', `<ul>
<li>Repairs, specialist work and items listed in the ${link(restricted, 'restricted items guidance')} are not included. Flag uncertain materials before assessment and leave them undisturbed.</li>
<li>Cleaning and storage are optional; check that the written quote includes them if you need them.</li>
<li>Rooms or belongings outside the written scope stay out of the job unless you approve a revised quote.</li>
</ul>`),
      infoSection('Questions to ask before accepting', `<p>Check what is included, what is specifically excluded, the total payable including applicable GST, and what needs written approval if the work changes.</p><div class="zqh-faq-list">${faq('Can I get a binding price immediately?', 'No. The first step is to confirm the scope. A phone conversation or online enquiry is not a binding price.')}${faq('What if I need to add a room after accepting?', 'Ask for a revised written scope and price before the extra room is cleared. Use the same process if the belongings or access conditions change.')}<details data-clearance-faq><summary>What items require individual assessment?</summary><div><p>Mattresses, fridges and whitegoods, pianos, safes, tyres, unusually heavy pieces and building materials need individual assessment for handling and destination rules. See ${link(restricted, 'restricted and separately assessed items')}.</p></div></details>${faq('Why is there no starting price table for full house clearances?', 'Two homes with the same bedroom count can hold vastly different volumes, access constraints, stairs and mixed materials. Assessing each property avoids misleading headline figures.')}</div><p>${link(clearanceGuidesHubPath, 'Read our Adelaide clearance guides')} for preparation checklists.</p><div class="zqh-actions">${assessmentAction}${houseCall}</div>`),
    ].join('')),
    definition('clearance-restricted-items', 'Restricted clearance items', 'See what must be excluded or assessed separately before a property clearance.', [
      hero('Safe assessment', 'Restricted items and hazards', 'Tell the assessor about unusual materials before anyone moves, opens or transports them.'),
      infoSection('Excluded from standard clearance', '<p>Standard clearance does not include asbestos or suspected asbestos, unknown or flammable chemicals, fuel, pressurised cylinders, sharps, medical or biological waste, ammunition or explosives, or structural demolition. Leave suspected hazards undisturbed.</p>'),
      infoSection('Tell us about these before the assessment', '<p>Mention batteries, mattresses, fridges and other whitegoods or refrigerant-containing units, appliances, pianos, safes, tyres, unusually heavy items and building materials. Whether an item can be taken depends on what it is, the access to it and an approved place for it to go. Some may be excluded.</p>'),
      infoSection('If you find something unsafe', '<p>Do not move, open, sweep up or break it. Keep people away from the area and describe it to us from a safe distance. For suspected asbestos, contact a licensed asbestos specialist. Anything excluded needs to be handled separately by someone qualified to take it.</p>'),
      infoSection('Official South Australian disposal and safety resources', '<p>Check South Australian government guidance before disturbing suspected hazards or setting out regulated household waste:</p><ul><li><a href="https://www.asbestos.sa.gov.au/" target="_blank" rel="noopener noreferrer">Asbestos in South Australia (asbestos.sa.gov.au)</a> for identification, safety and licensed removal rules.</li><li><a href="https://www.whichbin.sa.gov.au/" target="_blank" rel="noopener noreferrer">Which Bin SA (whichbin.sa.gov.au)</a> for council kerbside rules and household hazardous waste drop-off locations.</li><li><a href="https://www.greenindustries.sa.gov.au/" target="_blank" rel="noopener noreferrer">Green Industries SA (greenindustries.sa.gov.au)</a> for state recycling and resource recovery programs.</li></ul>'),
      infoSection('Belongings you want to keep', `<p>List documents, valuables, keepsakes and anything else that stays, and keep them apart from items for removal where you can. Nothing marked to keep is removed without your written agreement.</p><p>${link('/garage-clearance-adelaide/', 'Checking a garage or shed first')} · ${link('/deceased-estate-clearance-adelaide/', 'Planning a deceased estate clearance')} · ${link('/clearance-guides/what-can-and-cannot-be-cleared-adelaide/', 'Read the full clearance safety guide')}</p>${assessmentAction}`),
    ].join('')),
    definition('clearance-partnerships', 'Adelaide Clearance Partnerships', 'Plan an authorised Adelaide clearance referral for property professionals, estate representatives, retirement providers and auction houses.', [
      hero('Professional referrals', 'Clearance referrals for Adelaide partners', 'For property handovers, estate work and downsizing referrals, start with who can instruct the clearance and what must stay.', referralAction),
      infoSection('Who this referral pathway is for', `<div class="clearance-scope">
<div><h3>Property and estates</h3><p>Real estate agents, property managers, estate solicitors and executors: identify the approving contact and any dates for photography, settlement or handover.</p></div>
<div><h3>Downsizing and retained assets</h3><p>Retirement villages, aged care facilities, professional organisers and auction houses: separate items the owner will keep, items listed for auction and items to assess for clearance.</p></div>
</div>`),
      infoSection('Prepare an authorised referral', `<ol class="zqh-steps clearance-process">
<li><h3>Ask permission to refer</h3><p>Agree whether the person wants to make contact directly or nominate you to coordinate.</p></li>
<li><h3>Describe the handover</h3><p>Note suburb, access, occupancy, settlement or vacant possession date, items to keep and known exclusions. Confirm who holds the keys and whether work must be staged around photography or inspections.</p></li>
<li><h3>Confirm who can approve</h3><p>Identify who can agree scope changes and who should receive the fixed quotation.</p></li>
</ol><p>Do not share household photos, keys or private documents in an initial enquiry. Use your own contact details when sending a referral.</p>`),
      infoSection('Before making a referral', `<p>${live ? 'We’ll confirm who can instruct the work and agree an assessment before issuing a written quotation. Mention any handover date when you first enquire.' : 'This is a review of the referral workflow. Partner intake is not open, and the walkthrough does not submit an enquiry.'}</p>${referralAction}`),
    ].join('')),
    definition('get-clearance-quote', live ? 'Request a clearance assessment' : 'Clearance enquiry walkthrough', live
      ? 'Request an assessed fixed-price clearance quotation for your Adelaide property.'
      : 'Explore the information needed for a property clearance assessment. This review form does not send enquiries.'),
  ];
}

export function clearanceQuickAction(page) {
  if (page.canonical === site + quote) return undefined;
  if (page.canonical === site + partners) {
    return { href: referralQuote, label: page.clearanceLive ? 'Refer a clearance' : 'Referral walkthrough' };
  }
  return { href: assessmentHref(new URL(page.canonical).pathname), label: page.clearanceLive ? 'Request assessment' : 'Enquiry walkthrough' };
}

export function renderClearanceShell(content, page) {
  const walkthrough = page.canonical === site + quote;
  const fields = clearanceWeb3FormsFields()
    .map(({ name, value }) => `<input type="hidden" name="${name}" value="${escape(value)}">`).join('');
  const published = page.clearanceLive && walkthrough
    ? content.replace(/\s*<p data-clearance-preview>[^<]*<\/p>/, '')
      .replace('<form data-clearance-enquiry method="post">', `<form data-clearance-enquiry method="post" action="${web3formsEndpoint}">${fields}<input type="checkbox" name="botcheck" hidden tabindex="-1" autocomplete="off">`)
      .replaceAll(' disabled data-clearance-private', '')
      .replace(' data-clearance-submit disabled hidden', ' data-clearance-submit')
    : content;
  const crumbs = page.clearanceGuide && !page.clearanceGuideHub
    ? `
    <nav class="clearance-crumbs" aria-label="Breadcrumb"><ol>
      <li>${link('/', 'Home')}</li><li>${link(hub, 'House clearance')}</li><li>${link(clearanceGuidesHubPath, 'Clearance guides')}</li><li aria-current="page">${escape(page.clearanceLabel)}</li>
    </ol></nav>`
    : page.canonical === site + hub
      ? `
    <nav class="clearance-crumbs" aria-label="Breadcrumb"><ol>
      <li>${link('/', 'Home')}</li><li aria-current="page">${escape(page.clearanceLabel)}</li>
    </ol></nav>`
      : `
    <nav class="clearance-crumbs" aria-label="Breadcrumb"><ol>
      <li>${link('/', 'Home')}</li><li>${link(hub, 'House clearance')}</li><li aria-current="page">${escape(page.clearanceLabel)}</li>
    </ol></nav>`;
  const notice = page.clearanceLive ? '' : '<p class="clearance-preview-note">Service preview. The enquiry walkthrough does not send requests.</p>';
  const referenceLinks = `<div class="container clearance-reference-links"><nav aria-label="Clearance information">${link(clearanceGuidesHubPath, 'Clearance guides')}${link(restricted, 'Restricted items')}${link(partners, 'Partner referrals')}</nav></div>`;
  const options = Object.entries(clearanceServiceData.clearanceServices)
    .map(([value, label]) => `<option value="${escape(value)}">${escape(label)}</option>`).join('\n              ');
  return (walkthrough ? published.replace('<!-- clearance-service-options -->', options) : published)
    .replace(/<main\b[^>]*>/, opening => opening + `<div class="clearance-context"><div class="container">${notice}${crumbs}</div></div>`)
    .replace('</main>', referenceLinks + '</main>') +
    (walkthrough ? '<script type="module" src="/clearance-quote.mjs"></script>' : '');
}
