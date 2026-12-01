import { businessIdentity } from './business.mjs';

const hub = '/property-clearance-adelaide/';
const quote = '/get-clearance-quote/';
const restricted = '/clearance-restricted-items/';
const site = businessIdentity.siteUrl;

const services = [
  ['house-clearance-adelaide', 'House clearance', 'Clear a home, one room or the whole property.',
    'Start with the rooms, buildings and belongings in scope. An occupied home, an empty property and a house with a full garage need different plans.',
    'List the rooms to clear, identify what stays and tell us about stairs, parking and the handover date.',
    'A garage, outdoor waste, property cleaning or storage is included only when the written scope lists it.',
    'Do all rooms need to be cleared?', 'No. A partial clearance can be assessed against just the rooms and items you specify.'],
  ['deceased-estate-clearance-adelaide', 'Deceased estate clearance', 'Make a plan for the belongings that matter.',
    'After a bereavement, deciding what to keep can take time. Start with the family member or estate representative authorised to instruct the work, and leave undecided belongings out of the scope.',
    'Identify documents, photographs, jewellery and keepsakes early. Record what should stay and who can approve removal.',
    'A clearance does not decide estate ownership, promise resale proceeds or give authority to dispose of disputed belongings.',
    'What if the family has not decided what to keep?', 'Leave undecided items out of scope and agree a clear way to mark them before any work.'],
  ['downsizing-services-adelaide', 'Senior downsizing', 'Work from a keep list, not a deadline alone.',
    'A move into a smaller home is easier to scope once you know what can fit and which items the next home can accept.',
    'Prepare a keep list, measure larger items and note the retirement village or building’s lift, booking or loading requirements.',
    'The move, clearance, cleaning and storage can be combined in one written scope. Usable items are donated only with your permission and if the charity accepts them.',
    'Can I plan the move and clearance separately?', 'Yes. Make a destination inventory first, then list items to assess for clearance.'],
  ['furniture-disposal-adelaide', 'Furniture disposal', 'Assess single items or a small group of bulky pieces.',
    'A pickup from the driveway is different from carrying large furniture out of a flat. Tell us where the furniture is and who can authorise removal.',
    'Supply item types, dimensions if known, stairs or lift access and whether any item needs dismantling.',
    'Mattresses, appliances and unusually heavy items need separate assessment. Local council collections may suit eligible kerbside loads.',
    'Is a council collection the same as furniture carry-out?', 'No. Council eligibility, dates and accepted items vary, and collections usually have set-out requirements.'],
  ['garage-clearance-adelaide', 'Garage and shed clearance', 'Separate usable belongings from difficult waste.',
    'Sheds and garages often hold a mix of tools, timber, shelving and items with unknown contents. A complete inventory is not required to start, but hazards must be disclosed.',
    'Make a keep pile, identify contents from a safe distance and tell us about access, locked spaces and items too heavy to move safely.',
    'Do not disturb suspected asbestos, unidentified chemicals, fuel, gas cylinders or batteries. Building demolition is not in standard clearance scope.',
    'Should I open containers to identify their contents?', 'No. If a label is missing or the contents are unknown, leave the container untouched and disclose it before assessment.'],
  ['rental-property-clearance-adelaide', 'Rental property clearance', 'Agree a handover scope with the authorised party.',
    'Distinguish rubbish, landlord fixtures and belongings that may still belong to a tenant. A handover date does not override the authority to remove items.',
    'Identify who can instruct the work, confirm the condition of the property and list items that must stay before agreement.',
    'End-of-lease cleaning can be added to the written scope. Repairs and disposal of abandoned belongings are not assumed in a clearance scope.',
    'Can a property manager request an assessment?', 'Yes. Assessment is separate from authorisation to dispose of belongings; verify applicable obligations first.'],
  ['commercial-clearance-adelaide', 'Commercial and office clearance', 'Plan office clear-outs around the building and business.',
    'A commercial scope separates furniture, IT equipment and records from fit-out demolition and any landlord reinstatement obligations.',
    'Confirm loading dock and lift access, handover requirements, furniture inventory and which assets are to be retained.',
    'Secure data destruction, fixed electrical disconnection and warehouse or hazardous waste work are not standard inclusions.',
    'What happens to computers and records?', 'Set them aside for your organisation’s authorised IT or records process unless a separate compliant scope is agreed.'],
  ['rubbish-removal-adelaide', 'Rubbish removal', 'Start with the waste type, not just the pile size.',
    'The amount of general household material is only one factor. Destination, weight and mixed waste can change the scope.',
    'Describe the materials, access, estimated pile size and any appliances, mattresses or heavy items separately.',
    'Commercial building waste, unknown liquids and hazardous materials are not standard household rubbish removal.',
    'What if I cannot estimate the volume?', 'Choose “not sure” in the enquiry form and describe what is present without moving or opening anything unsafe.'],
  ['pre-sale-property-clearance-adelaide', 'Pre-sale property clearance', 'Work backwards from photos, inspections and handover.',
    'The agent may need some furniture to stay for photos or staging. Put those decisions into the scope before setting a clearance date.',
    'Confirm items to keep for staging, the agent’s access arrangements and the date each part of the property must be ready.',
    'Cleaning can be added to the written scope. Repairs and staging are not included, and clearance does not guarantee a settlement timeline.',
    'Can clearance be staged?', 'An assessment can note what must stay until later and separate that work from the initial scope.'],
];

const pricing = '/house-clearance-prices-adelaide/';
const partners = '/clearance-partnerships/';

const serviceDetails = {
  'house-clearance-adelaide': {
    description: 'Plan a full or partial house clearance in Adelaide. Compare room scope, access and retained belongings before a written fixed-price quote.',
    question: 'What if only one room needs clearing?',
    answer: 'List the room and items to remove, then identify the clear path to the truck. Bedrooms, sheds and outdoor areas are not automatically included.',
    related: ['deceased-estate-clearance-adelaide', 'pre-sale-property-clearance-adelaide', 'furniture-disposal-adelaide'],
  },
  'deceased-estate-clearance-adelaide': {
    description: 'Adelaide deceased estate clearance planning for executors and families. Agree what stays, who can instruct and what a fixed quote includes.',
    question: 'Can an interstate executor arrange an assessment?',
    answer: 'Start by identifying the authorised contact and a local person who can provide access. Leave any items with unresolved instructions outside the agreed scope.',
    related: ['house-clearance-adelaide', 'downsizing-services-adelaide', 'clearance-partnerships'],
    pricingAnchor: '#estate-clearance-cost',
  },
  'downsizing-services-adelaide': {
    description: 'Senior downsizing in Adelaide: prepare a keep list, check retirement living access and separate belongings for clearance from items for the move.',
    question: 'Do I need a complete inventory before asking about downsizing?',
    answer: 'No. Start with items that must go with you, measurements of larger pieces and any access limits at the old or new property.',
    related: ['furniture-disposal-adelaide', 'house-clearance-adelaide', 'clearance-partnerships'],
  },
  'furniture-disposal-adelaide': {
    description: 'Assess unwanted furniture removal in Adelaide, from a single item to several pieces. Check indoor access and compare eligible council collection.',
    question: 'Do I need to move furniture outside first?',
    answer: 'No. Start by explaining where it sits and what the path out looks like. Leave any lift, stair or dismantling decisions for the assessment.',
    related: ['garage-clearance-adelaide', 'downsizing-services-adelaide', 'rubbish-removal-adelaide'],
  },
  'garage-clearance-adelaide': {
    description: 'Plan garage and shed clearance in Adelaide. Separate keep items, note shelves and bulky equipment, and flag materials that need assessment.',
    question: 'What can stay in the garage?',
    answer: 'List tools, shelving or stored items to retain and identify a keep area where practical. Flag unknown containers without opening or moving them.',
    related: ['rubbish-removal-adelaide', 'pre-sale-property-clearance-adelaide', 'furniture-disposal-adelaide'],
  },
  'rental-property-clearance-adelaide': {
    description: 'Plan Adelaide rental handover clearance with the person authorised to instruct. Distinguish belongings, fixtures and end-of-lease tasks.',
    question: 'Can cleaning be included?',
    answer: 'Yes. End-of-lease cleaning can be added to the written quote so the property is ready for handover. Repairs are not included and need to be arranged separately.',
    related: ['clearance-partnerships', 'pre-sale-property-clearance-adelaide', 'commercial-clearance-adelaide'],
  },
  'commercial-clearance-adelaide': {
    title: 'Commercial Clearance Adelaide',
    description: 'Plan an Adelaide office clear-out: list unwanted office furniture, verify asset ownership, and scope dock, lift and return-of-keys access.',
    question: 'Can an office clear-out be staged?',
    answer: 'Flag workstations needed until close of trade, any areas in use and building access windows. Sequence the scope before agreeing a price.',
    related: ['clearance-partnerships', 'furniture-disposal-adelaide', 'rubbish-removal-adelaide'],
  },
  'rubbish-removal-adelaide': {
    description: 'Plan household rubbish removal in Adelaide. Describe the waste and loading access, and identify usable items for donation where possible.',
    question: 'Is this a skip bin or council collection?',
    answer: 'No. We assess household contents removal and carrying access before quoting. Check your council if an eligible kerbside collection could suit.',
    related: ['garage-clearance-adelaide', 'furniture-disposal-adelaide', 'house-clearance-adelaide'],
  },
  'pre-sale-property-clearance-adelaide': {
    title: 'Presale Property Clearance Adelaide',
    description: 'Plan pre-sale property clearance in Adelaide around photography and inspections. Agree what stays for staging and who approves each stage.',
    question: 'What should stay for staging?',
    answer: 'Ask the agent to identify furniture or fixtures needed for photography and inspections. Separate those from the items to clear now in the written scope.',
    related: ['clearance-partnerships', 'house-clearance-adelaide', 'rental-property-clearance-adelaide'],
  },
};

const serviceBySlug = new Map([...services, ['clearance-partnerships', 'Partner referrals', 'Plan an authorised referral for a client or property.']].map(entry => [entry[0], entry]));
const launchServiceSlugs = new Set([
  'house-clearance-adelaide', 'deceased-estate-clearance-adelaide', 'downsizing-services-adelaide',
  'furniture-disposal-adelaide', 'garage-clearance-adelaide', 'rubbish-removal-adelaide',
  'rental-property-clearance-adelaide', 'commercial-clearance-adelaide', 'pre-sale-property-clearance-adelaide',
]);
const primaryServices = services.filter(([slug]) => launchServiceSlugs.has(slug));
const indexableSlugs = new Set([
  'property-clearance-adelaide', ...primaryServices.map(([slug]) => slug), 'house-clearance-prices-adelaide',
]);
const launchSlugs = new Set([...indexableSlugs, 'get-clearance-quote', 'clearance-partnerships', 'clearance-restricted-items']);

const escape = (value) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const route = (slug) => `/${slug}/`;
const link = (href, text) => `<a href="${href}">${escape(text)}</a>`;
const button = (href, text, variant = 'primary') =>
  `<a class="zq-v2-button zq-v2-button-${variant}" href="${href}">${escape(text)}</a>`;
const serviceIconPaths = {
  'house-clearance-adelaide': 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
  'deceased-estate-clearance-adelaide': 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7',
  'downsizing-services-adelaide': 'M4 6h16v14H4z M3 3h18v3H3z M9 12h6 M12 9v6',
  'furniture-disposal-adelaide': 'M5 12V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4 M5 18H3v-5a2 2 0 0 1 4 0v1h10v-1a2 2 0 0 1 4 0v5h-2 M5 18h14 M5 18v2 M19 18v2',
  'garage-clearance-adelaide': 'M3 10 12 4l9 6v10H3z M6 20v-8h12v8 M6 16h12',
};
const serviceCards = (entries = services) => entries.map(([slug, name, tagline]) => {
  const path = serviceIconPaths[slug] || 'M4 4h16v16H4z M8 12h8m-4-4v8';
  const icon = `<span class="zqh-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"></path></svg></span>`;
  return `<article class="zqh-service-card clearance-card">${icon}<h3><a href="${route(slug)}">${escape(name)}</a></h3><p>${escape(tagline)}</p></article>`;
}).join('');

function hero(label, title, intro, action = '', visual = '') {
  return `<section class="zqh-section zqh-dark clearance-hero">
  <div class="container clearance-intro-grid">
    <div><p class="zqh-eyebrow">${escape(label)}</p><h1>${escape(title)}</h1><p class="zqh-lead">${escape(intro)}</p>${action ? `<div class="zqh-actions">${action}</div>` : ''}</div>${visual}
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

function definition(slug, label, description, body) {
  const canonical = site + route(slug);
  return {
    output: `${slug}/index.html`, layout: 'clearance', clearanceLabel: label,
    title: `${serviceDetails[slug]?.title || label} | ZQ Property Clearance`,
    description, canonical, robots: 'noindex,nofollow', themeColor: '#0a1926',
    ...(body ? { contentHtml: `<main id="main-content" class="zqh clearance-main">${body}</main>` }
      : { contentFile: 'content/clearance/quote.html' }),
  };
}

export function clearancePreviewPages(env) {
  if (env.ZQ_CLEARANCE_MODE !== 'preview' || ![undefined, '', 'preview', 'development'].includes(env.VERCEL_ENV)) return [];
  return buildClearancePages();
}

export const clearanceNavigation = [
  ['House Clearances', route('house-clearance-adelaide')],
  ['Deceased Estate Clearances', route('deceased-estate-clearance-adelaide')],
  ['Partial Property Clearances', hub + '#partial-clearance'],
  ['Furniture Disposal', route('furniture-disposal-adelaide')],
  ['Senior Downsizing', route('downsizing-services-adelaide')],
  ['Garage & Shed Clearances', route('garage-clearance-adelaide')],
  ['Rubbish Removal', route('rubbish-removal-adelaide')],
  ['Rental Property Clearance', route('rental-property-clearance-adelaide')],
  ['Commercial & Office Clearance', route('commercial-clearance-adelaide')],
  ['Pre-Sale Property Clearance', route('pre-sale-property-clearance-adelaide')],
  ['Clearance Pricing Guide', route('house-clearance-prices-adelaide')],
  ['Request a Clearance Quote', quote],
];

export function renderClearanceHome(mode) {
  if (mode === 'off') return '';
  // Feature four familiar starting points and link to the full nine-service hub.
  const cards = primaryServices.slice(0, 4);
  return `<section class="zqh-section clearance-launch" id="property-clearance" aria-labelledby="clearance-launch-title">
  <div class="container">
    <div class="clearance-intro-grid">
      <div>
        ${mode === 'live' ? '' : '<p class="clearance-launch-note">Property clearance preview · Availability subject to approval</p>'}
        <p class="zqh-eyebrow">ZQ Property Clearance</p>
        <h2 id="clearance-launch-title">Complete Property Clearance in Adelaide</h2>
        <p class="zqh-lead">Get help with full and partial house clearances, deceased estates, furniture disposal and senior downsizing, with usable items donated and optional cleaning and storage. We assess what stays, what goes and how the property can be accessed before providing a written fixed-price quotation.</p>
        <div class="zqh-actions">${button(quote, mode === 'live' ? 'Request a clearance assessment' : 'Preview the clearance enquiry')}${button(hub, 'Explore property clearance', 'outline')}</div>
      </div>
      <figure class="clearance-visual"><img src="/clearance-plan.svg" width="760" height="560" loading="lazy" decoding="async" alt="Sample floor plan marking what to keep, what to assess for removal and where to check access"><figcaption>Illustrative assessment plan for a sample property.</figcaption></figure>
    </div>
    <div class="zqh-service-grid clearance-home-cards">${serviceCards(cards)}</div>
  </div>
</section>`;
}

export function clearanceReleasePages(indexing) {
  return buildClearancePages(true).map(page => {
    const slug = page.output.split('/')[0];
    const indexable = indexing && indexableSlugs.has(slug);
    const service = launchServiceSlugs.has(slug);
    const breadcrumbs = ['property-clearance-adelaide', 'get-clearance-quote'].includes(slug) ? [] : [{
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Property clearance', item: site + hub },
        { '@type': 'ListItem', position: 2, name: page.clearanceLabel, item: page.canonical },
      ],
    }];
    const schema = indexable ? [{
      '@context': 'https://schema.org', '@type': service ? 'Service' : 'WebPage',
      '@id': page.canonical + (service ? '#service' : '#webpage'),
      name: page.clearanceLabel, description: page.description, url: page.canonical,
      ...(service ? { areaServed: { '@type': 'City', name: 'Adelaide' }, provider: {
        '@type': 'MovingCompany', '@id': site + '/#organization', name: businessIdentity.listingName, url: site + '/',
      } } : {}),
    }, ...breadcrumbs] : [];
    return { ...page, clearanceLive: true, clearanceService: service, robots: indexable ? 'index,follow' : 'noindex,follow', jsonLd: schema.map(block => JSON.stringify(block)) };
  });
}

const optionalAddOns = '<p>Property cleaning and storage are optional add-ons listed in the written quote. With your permission, we donate usable items to local charities at no extra cost if the charity accepts them.</p>';
const planningGuidance = {
  'rubbish-removal-adelaide': infoSection('Sort the pile before you request an assessment', `<p>Separate unusable household rubbish from clean, usable pieces. Keep the usable items accessible so they can be assessed for donation. Note whether the rubbish sits inside, behind a gate or at the kerb, and flag heavy or unsuitable materials in your brief.</p>${optionalAddOns}`),
  'rental-property-clearance-adelaide': infoSection('Plan around the final inspection', `<p>Check the condition report for fixtures and supplied furniture that need to stay. For anything that may still belong to a tenant, confirm who can authorise removal before including it in the scope. Book the loading bay or lift with building management if needed, then agree who provides keys and when the property is ready for inspection.</p>${optionalAddOns}`),
  'commercial-clearance-adelaide': infoSection('Separate office assets before the clear-out', `<p>Mark leased assets for return and move devices, drives and records into your organisation’s secure process. List which desks or chairs can leave first and which still support staff. Give the assessor the loading dock height, service lift booking windows and the deadline for returning the keys.</p>${optionalAddOns}`),
  'pre-sale-property-clearance-adelaide': infoSection('Set the scope with your selling agent', `<p>Walk the property with the agent before the photo date. Mark staging pieces to retain, identify items that can go before photography, and list anything that needs to stay through the last inspection. If a separate visit is needed, record who will provide access and approve the final scope.</p>${optionalAddOns}`),
  'garage-clearance-adelaide': infoSection('Planning a garage clearance in Adelaide', `<p>Before a garage clearance, make a keep pile and note shelving, benches, tools and anything heavy or awkward. Describe what you can see from a safe place, and leave unlabelled containers, fuel, gas cylinders and batteries untouched until you have told us about them. Tell us how the space is reached: roller door, side gate, driveway, steps and where a vehicle can stop.</p><p>${link('/house-clearance-adelaide/', 'Clearing the house as well? Plan a house clearance')}.</p>`),
  'house-clearance-adelaide': infoSection('Full house clearance or partial?', `<p>For a full house clearance, list every room, cupboard and outdoor area that is in scope, then mark what must stay. For a partial clearance, list only the rooms or belongings to remove. In both cases a garage or shed is included only when the written scope lists it.</p><p>${link('/garage-clearance-adelaide/', 'Plan a garage and shed clearance')}.</p>`) + infoSection('House clearance or rubbish removal?', `<p>For a full or partial property clearance, agree what can leave each room and identify anything that stays. For a small, accessible collection of eligible items, check whether council kerbside collection suits. Stairs, sorting and room-by-room handling can change the scope.</p><p>${link(hub + '#partial-clearance', 'Plan a partial property clearance')}.</p>`),
  'downsizing-services-adelaide': infoSection('A short downsizing checklist', '<ol><li>Measure doorways and the space at the new home for pieces the resident wants to keep.</li><li>Make separate lists of items going to the new home, offered to family and ready for assessment.</li><li>Confirm lift bookings, loading access and move dates with the building contact.</li><li>Ask about short-term storage for pieces that cannot go to the new home yet, and about cleaning the old home once it is cleared.</li><li>Leave undecided belongings on the keep list until the resident or authorised representative gives instructions.</li></ol>'),
  'furniture-disposal-adelaide': infoSection('Where unwanted furniture may go', '<p>Usable furniture can be donated to local charities at no extra cost, provided the charity accepts it. Damaged or unsuitable items need an accepted recycling or disposal route. Tell us about upholstery, heavy or awkward pieces, stairs, and whether dismantling may be needed before agreeing the quote.</p>'),
  'deceased-estate-clearance-adelaide': infoSection('What happens during an estate clearance?', '<p>Agree one point of contact and walk through room by room. Label photographs, paperwork and keepsakes that stay. Record the agreed destinations for other belongings and set aside disputed or undecided items. If the property has a handover deadline, agree whether the work needs to happen in stages.</p>') + infoSection('Deceased estate clean-up, donation and storage', '<p>Usable belongings can be donated to local charities at no extra cost, with the authorised contact’s permission and the charity’s acceptance. Once the agreed contents are cleared, the property can be cleaned ready for sale or handover if cleaning is included in the quote. Belongings the family wants to keep but cannot take yet can go into short-term storage while the estate is settled.</p>') + infoSection('Deceased estate furniture removal', `<p>Sort furniture into separate lists before the assessment: staying for now, going to a named person, being handled for sale by whoever the estate appoints, and to be removed. Confirm who can approve each list, and keep disputed or undecided pieces off the removal list.</p><p>Tell us about large or heavy pieces, stairs and access, so the written fixed-price quotation covers the agreed furniture. A clearance does not include a valuation and does not promise resale proceeds.</p><p>${link('/furniture-disposal-adelaide/', 'See where unwanted furniture may go')}.</p>`),
};

function buildClearancePages(live = false) {
  const assessmentAction = button(quote, live ? 'Request a clearance assessment' : 'View the enquiry walkthrough');
  const referralAction = button(referralQuote, live ? 'Request an assessment for a referral' : 'View the referral walkthrough');
  const visual = `<figure class="clearance-visual">
    <img src="/clearance-plan.svg" width="760" height="560" fetchpriority="high" alt="Sample floor plan marking what to keep, what to assess for removal and where to check access">
    <figcaption>Illustrative floor plan. Not a ZQ project.</figcaption></figure>`;
  return [
    definition('property-clearance-adelaide', 'Property Clearance Adelaide', 'Property clearance in Adelaide for houses, deceased estates and downsizing. Usable items donated, optional cleaning and storage, written fixed-price quote.', [
      hero('Professional house & deceased estate clearances', 'Property clearance in Adelaide', 'From a few pieces of furniture to an entire property, decide what stays and what goes. An assessment sets the scope for a written fixed-price quote.', assessmentAction, visual),
      infoSection('Find the right clearance', `<p>Choose the option closest to your situation. If you are not sure where to begin, describe the property rather than trying to list every item.</p><div class="zqh-service-grid clearance-grid">${serviceCards(live ? primaryServices : services)}</div>`),
      infoSection('Partial property clearance', `<p>Clear a room, a garage or a selected group of belongings. List the areas that are in scope and mark anything that must stay. For a sale or handover, confirm with the agent which pieces are needed for staging, who can approve changes and when access is available.</p>${assessmentAction}`, 'partial-clearance'),
      infoSection('From first brief to a fixed quote', quoteProcess),
      infoSection('Clear, donate, clean and store', '<p>Make a written keep list before anything is removed. With your permission, usable furniture and household items are donated to local charities at no extra cost, provided the charity accepts them. Items that cannot be donated go to an accepted recycling or disposal route.</p><p>Property cleaning can be added to your quote so the home is left ready for sale, inspection or handover. Short-term storage is available for belongings that need to wait, such as items the family has not decided on or furniture for a smaller home.</p>'),
      infoSection('Where to start in Adelaide', '<p>Supply the suburb so coverage and access can be checked. City loading zones, shared lifts, long driveways and narrow streets can affect scope. Published removals coverage does not confirm clearance availability.</p>'),
      renderClearanceGallery('property-clearance-adelaide'),
      infoSection('Common questions', `<div class="zqh-faq-list">
${faq('How is a fixed price worked out?', 'Volume, access, safe handling, sorting and disposal are assessed before a written quote. Removalist hourly rates are not used as clearance prices.')}
<details data-clearance-faq><summary>What should I leave out of a clearance?</summary><div><p>Flag hazardous or unknown materials before assessment. Read the ${link(restricted, 'restricted items guidance')}.</p></div></details>
${faq('Can you clean the property after the clearance?', 'Yes. Ask for cleaning to be included in your written quote and the property can be cleaned once the agreed contents are removed.')}
${faq('Do you buy furniture or sell items for us?', 'No. ZQ does not buy or sell belongings. Usable items can be donated, and the rest is recycled or disposed of.')}
</div>
<p>${link('/house-clearance-prices-adelaide/', 'What affects a clearance price?')} · ${link('/clearance-partnerships/', 'Clearance partnerships')}</p>${assessmentAction}`),
    ].join('')),
    ...(live ? primaryServices : services).map(([slug, name, , intro, inclusions, exclusions, question, answer]) => {
      const details = serviceDetails[slug];
      return definition(slug, `${name} Adelaide`, details.description, [
        hero('ZQ Property Clearance', `${name} in Adelaide`, intro, assessmentAction),
        infoSection('What to include in your brief', `<div class="clearance-scope"><div><h3>Tell us about</h3><p>${escape(inclusions)}</p></div><div><h3>Not automatically included</h3><p>${escape(exclusions)}</p></div></div>`),
        infoSection('Assessment before a fixed price', quoteProcess),
        planningGuidance[slug] || '',
        renderClearanceGallery(slug),
        infoSection('Before work begins', `<div class="zqh-faq-list">${faq(question, answer)}${faq(details.question, details.answer)}</div>
<p>List your suburb, loading arrangements and any building restrictions. ${link(restricted, 'Check restricted items')} before moving anything unsuitable.</p>`),
        infoSection('Related clearance options', `<div class="zqh-service-grid clearance-grid">${serviceCards(details.related.filter(slug => !live || launchSlugs.has(slug)).map(slug => serviceBySlug.get(slug)))}</div><p class="clearance-inline-links">${link(hub, 'Compare all property clearance options')}${link(pricing + (details.pricingAnchor || ''), details.pricingAnchor ? 'What affects the cost of estate clearance?' : 'Read the pricing guide')}</p>`),
      ].join(''));
    }),
    definition('house-clearance-prices-adelaide', 'House Clearance Cost Adelaide', 'See what affects house and deceased estate clearance costs in Adelaide, from access and sorting to disposal and written quote inclusions.', [
      hero('Fixed-price quotation', 'What affects an Adelaide house clearance price?', 'A fixed price comes after the property, access and belongings are assessed. Bedroom count alone does not tell you what a job involves.', assessmentAction),
      infoSection('The main cost drivers', `<dl class="clearance-costs">
<div><dt>Contents and weight</dt><dd>A few pieces are different from several dense rooms or an adjoining shed. Note bulky, heavy or unusually dense items separately.</dd></div>
<div><dt>Access and handling</dt><dd>Stairs, a booked service lift or a long carry to the truck can change the work even when two homes hold similar contents.</dd></div>
<div><dt>Sorting and retained belongings</dt><dd>Clearing an agreed room is different from sorting mixed belongings and keeping documents, furniture or keepsakes separate.</dd></div>
<div><dt>Destinations and add-ons</dt><dd>Item type and acceptance rules can affect disposal. Donating usable items costs nothing extra. Cleaning and storage are optional add-ons listed in the written quote. Repairs and specialist services are not part of a standard clearance.</dd></div>
</dl>`),
      infoSection('What affects deceased estate clearance cost?', `<p>Ask whether the estate needs one agreed clearance or staged visits around family decisions, an auction or property handover. Write down who can approve changes, which belongings must stay and how any agreed donation or disposal is handled.</p><p>${link('/deceased-estate-clearance-adelaide/', 'Read the estate clearance planning guide')}</p>`, 'estate-clearance-cost'),
      infoSection('Questions to ask before accepting', `<p>Check what is included, what is specifically excluded, the total payable including applicable GST, and what needs written approval if the work changes.</p><div class="zqh-faq-list">${faq('Can I get a binding price immediately?', 'No. The first step is to confirm the scope. A phone conversation or online enquiry is not a binding price.')}${faq('What if I need to add a room after accepting?', 'Ask for a revised written scope and price before the extra room is cleared. Use the same process if the belongings or access conditions change.')}</div>${assessmentAction}`),
    ].join('')),
    definition('clearance-restricted-items', 'Restricted clearance items', 'See what must be excluded or assessed separately before a property clearance.', [
      hero('Safe assessment', 'Restricted items and hazards', 'Tell the assessor about unusual materials before anyone moves, opens or transports them.'),
      infoSection('Excluded from standard clearance', '<p>Standard clearance does not include asbestos or suspected asbestos, unknown or flammable chemicals, fuel, pressurised cylinders, sharps, medical or biological waste, ammunition or explosives, or structural demolition. Leave suspected hazards undisturbed.</p>'),
      infoSection('Tell us about these before the assessment', '<p>Mention batteries, mattresses, fridges and other whitegoods or refrigerant-containing units, appliances, pianos, safes, tyres, unusually heavy items and building materials. Whether an item can be taken depends on what it is, the access to it and an approved place for it to go. Some may be excluded.</p>'),
      infoSection('If you find something unsafe', '<p>Do not move, open, sweep up or break it. Keep people away from the area and describe it to us from a safe distance. For suspected asbestos, contact a licensed asbestos specialist. Anything excluded needs to be handled separately by someone qualified to take it.</p>'),
      infoSection('Belongings you want to keep', `<p>List documents, valuables, keepsakes and anything else that stays, and keep them apart from items for removal where you can. Nothing marked to keep is removed without your written agreement.</p><p>${link('/garage-clearance-adelaide/', 'Checking a garage or shed first')} · ${link('/deceased-estate-clearance-adelaide/', 'Planning a deceased estate clearance')}</p>${assessmentAction}`),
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
  return { href: quote, label: page.clearanceLive ? 'Request assessment' : 'Enquiry walkthrough' };
}

export function renderClearanceShell(content, page) {
  const walkthrough = page.canonical === site + quote;
  // Preserve the existing live form activation and local walkthrough.
  const published = page.clearanceLive && walkthrough
    ? content.replace(/\s*<p data-clearance-preview>[^<]*<\/p>/, '').replace('data-clearance-enquiry method', 'data-clearance-enquiry data-clearance-live method')
    : content;
  const crumbs = page.canonical === site + hub ? '' : `
    <nav class="clearance-crumbs" aria-label="Breadcrumb"><ol>
      <li>${link(hub, 'Property clearance')}</li><li aria-current="page">${escape(page.clearanceLabel)}</li>
    </ol></nav>`;
  const notice = page.clearanceLive ? '' : '<p class="clearance-preview-note">Service preview. The enquiry walkthrough does not send requests.</p>';
  const referenceLinks = `<div class="container clearance-reference-links"><nav aria-label="Clearance information">${link(restricted, 'Restricted items')}${link(partners, 'Partner referrals')}</nav></div>`;
  return published
    .replace(/<main\b[^>]*>/, opening => opening + (notice || crumbs ? `<div class="clearance-context"><div class="container">${notice}${crumbs}</div></div>` : ''))
    .replace('</main>', referenceLinks + '</main>') +
    (walkthrough ? '<script type="module" src="/clearance-quote.mjs"></script>' : '');
}
