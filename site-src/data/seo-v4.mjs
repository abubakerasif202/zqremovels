import { readFileSync } from 'node:fs';
import nodePath from 'node:path';
import { fileURLToPath } from 'node:url';
import { zqGuideIntentProfiles, zqGuidePages } from './zq-blog-guides.mjs';
import { getGuideTopicContent } from './guide-topic-content.mjs';
import { withArticle } from './indefinite-article.mjs';
import { zqGuideLinkProfiles, zqServiceLinkProfiles } from './zq-internal-links.mjs';
import {
  zqServiceAeoProfiles,
  zqServiceFactorCards,
  zqServiceHighlights,
  zqServiceIntentProfiles,
  zqServicePages,
  zqServiceSitemapOutputs,
} from './zq-services.mjs';
import { companyAreaServed,
  buildPostalAddressSchema,
  businessIdentity,
  businessIdentifiers,
  businessUrl,
  formatMoney,
  isIndividuallyAssessedPath,
  movingRates,
  ratesCopyForPath,
  ratePackages,
} from './business.mjs';
import { zqSuburbGeoData } from './zq-suburbs.mjs';
import { calculateMovingEstimate, callOutHours, minimumBookingHours } from './pricing-math.mjs';

export { businessIdentifiers };

const SITE_URL = businessIdentity.siteUrl;
const BUSINESS_NAME = businessIdentity.name;
const PHONE = businessIdentity.phone.display;
const DEFAULT_OG_IMAGE = businessUrl(businessIdentity.defaultOgImagePath);
const DEFAULT_LOGO = businessUrl(businessIdentity.defaultLogoPath);

export { zqServiceSitemapOutputs };

function toAbsoluteUrl(pathname) {
  return pathname.startsWith('http') ? pathname : `${SITE_URL}${pathname}`;
}

function cleanVisibleTitle(value = '') {
  return String(value || '')
    .replace(/\s*\|.*$/i, '')
    .trim();
}

function toVisibleText(value = '') {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map((entry) => toVisibleText(entry)).filter(Boolean).join(', ');
  }
  if (typeof value === 'object') {
    return (
      value.label ||
      value.title ||
      value.copy ||
      value.factor ||
      value.heading ||
      value.name ||
      value.text ||
      ''
    );
  }
  return '';
}

export function normalizeInternalHref(href = '') {
  const value = String(href || '').trim();

  if (
    !value ||
    value.startsWith('#') ||
    value.startsWith('tel:') ||
    value.startsWith('mailto:') ||
    value.startsWith('http://') ||
    value.startsWith('https://')
  ) {
    return value;
  }

  if (value.startsWith('//')) {
    return value;
  }

  if (value.startsWith('/')) {
    const normalizedPath = value.replace(/\/{2,}/g, '/');
    const canonicalAliases = {
      '/office-relocation-adelaide/': '/office-removals-adelaide/',
      '/services/office-removals-adelaide/': '/office-removals-adelaide/',
      '/services/house-removals-adelaide/': '/house-removals-adelaide/',
      '/services/packing-services-adelaide/': '/packing-services-adelaide/',
      '/services/interstate-removals-adelaide/': '/interstate-removals-adelaide/',
      '/services/interstate-removalists-adelaide/': '/interstate-removals-adelaide/',
      '/services/apartment-removals-adelaide/': '/apartment-removalists-adelaide/',
      '/services/furniture-removals-adelaide/': '/furniture-removalists-adelaide/',
      '/furniture-removals-adelaide/': '/furniture-removalists-adelaide/',
      '/movers-and-packers-adelaide/': '/adelaide-movers-and-packers/',
      '/affordable-removalists-adelaide/': '/cheap-removalists-adelaide/',
      '/office-removalists-adelaide/': '/office-removals-adelaide/',
      '/local-removalists-adelaide/': '/removalists-adelaide/',
      '/services/local-removals-adelaide/': '/removalists-adelaide/',
      '/services/furniture-bulky-item-removalists-adelaide/': '/furniture-removalists-adelaide/',
      '/services/adelaide-cbd-apartment-removalists/': '/apartment-removalists-adelaide/',
      '/adelaide-moving-guides/moving-house-adelaide-checklist/': '/adelaide-moving-guides/moving-house-checklist-adelaide/',
    };
    return canonicalAliases[normalizedPath] || normalizedPath;
  }

  return `/${value.replace(/^\.\/+/, '').replace(/\/{2,}/g, '/')}`;
}

export const seoConfig = {
  siteUrl: SITE_URL,
  businessName: BUSINESS_NAME,
  phone: PHONE,
  serviceAreas: businessIdentity.serviceAreas,
  socialProfiles: businessIdentity.socialProfiles,
  defaultOgImage: DEFAULT_OG_IMAGE,
  defaultLogo: DEFAULT_LOGO,
  robots: 'index,follow,max-image-preview:large',
  titleTemplate: '%s | ZQ Removals',
  titleMaxLength: 68,
  descriptionMaxLength: 160,
};

const localBusinessSchema = {
  '@context': 'https://schema.org',
  '@type': 'MovingCompany',
  '@id': `${SITE_URL}/#movingcompany`,
  name: businessIdentity.listingName,
  alternateName: BUSINESS_NAME,
  url: `${SITE_URL}/`,
  telephone: PHONE,
  email: businessIdentity.email,
  image: DEFAULT_OG_IMAGE,
  logo: DEFAULT_LOGO,
  description: 'Adelaide removalists for house, apartment and office moves, with furniture and property access reviewed before booking.',
  hasMap: businessIdentity.mapsUrl,
  sameAs: seoConfig.socialProfiles,
  taxID: businessIdentity.abn.machine,
  identifier: {
    '@type': 'PropertyValue',
    name: 'ABN',
    value: businessIdentity.abn.machine,
  },
  address: buildPostalAddressSchema(),
  areaServed: companyAreaServed,
  knowsAbout: [
    'House Removals',
    'Apartment Moving',
    'Office Relocation',
    'Furniture Protection',
    'Interstate Removals',
    'Packing Services',
  ],
  brand: {
    '@type': 'Brand',
    name: 'ZQ Removals',
  },
  contactPoint: [
    {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: PHONE,
      email: businessIdentity.email,
      areaServed: seoConfig.serviceAreas,
      availableLanguage: ['en'],
      url: `${SITE_URL}/contact-us/`,
    },
  ],
};

const interstateRouteData = [
  ['adelaide-to-brisbane-removals', 'Brisbane', 'Adelaide to Brisbane', 'approx. 2,000km via Sturt Hwy and Newell Hwy', 'A20 / A39'],
  ['adelaide-to-canberra-removals', 'Canberra', 'Adelaide to Canberra', 'approx. 1,160km via Sturt Hwy and Hume Hwy', 'A20 / M31'],
  ['adelaide-to-perth-removals', 'Perth', 'Adelaide to Perth', 'approx. 2,700km via Eyre Hwy', 'A1'],
  ['adelaide-to-sydney-removalists', 'Sydney NSW', 'Adelaide to Sydney', 'approx. 1,375km via Sturt Hwy and Hume Hwy', 'A20 / M31'],
  ['adelaide-to-melbourne-removalists', 'Melbourne VIC', 'Adelaide to Melbourne', 'approx. 730km via Western Hwy', 'A8'],
  ['adelaide-to-western-sydney-removalists', 'Western Sydney NSW', 'Adelaide to Western Sydney', 'approx. 1,320km via Sturt Hwy and Hume Hwy', 'A20 / M31'],
  ['adelaide-to-smithfield-nsw-removalists', 'Smithfield NSW', 'Adelaide to Smithfield NSW', 'approx. 1,335km via Sturt Hwy and Hume Hwy', 'A20 / M31'],
  ['sydney-to-adelaide-removalists', 'Adelaide', 'Sydney to Adelaide', 'approx. 1,375km via Hume Hwy and Sturt Hwy', 'M31 / A20'],
  ['melbourne-to-adelaide-removalists', 'Adelaide', 'Melbourne to Adelaide', 'approx. 730km via Western Hwy', 'A8'],
];

const interstateRouteProfilesV7 = {
  'adelaide-to-sydney-removalists': {
    titleSuffix: 'Removalists | Interstate | ZQ',
    description:
      'Adelaide to Sydney removalists with pickup access checks, packing options, route timing, and Sydney delivery planning reviewed before quoting.',
    destinationLabel: 'Sydney NSW',
    intro:
      'This route is for customers moving from Adelaide to Sydney who need an interstate removals plan built around Adelaide pickup details and destination access in NSW.',
    destinationPlanning:
      'Confirm the Sydney loading zone and any strata or lift booking. If you travel separately, name who will have keys and can accept delivery. Ask when the delivery window will be confirmed before booking your own travel.',
  },
  'adelaide-to-melbourne-removalists': {
    titleSuffix: 'Removalists | ZQ Removals',
    description:
      'Adelaide to Melbourne removalists for interstate moves starting in Adelaide, with access, packing, timing, and Melbourne delivery notes scoped before booking.',
    destinationLabel: 'Melbourne VIC',
    intro:
      'This route is for Adelaide customers relocating to Melbourne who want a quote based on inventory, property access, packing needs, and delivery conditions at the Victorian end.',
    destinationPlanning:
      'Give us the Melbourne loading bay hours and lift booking deadline. If the lift must be reserved before arrival is confirmed, ask what window to request and what happens if arrival moves outside it.',
  },
  'adelaide-to-brisbane-removals': {
    titleSuffix: 'Removalists | Interstate Movers',
    description:
      'Adelaide to Brisbane removalists with route-based planning, packing support, and Brisbane delivery access reviewed before quoting.',
    destinationLabel: 'Brisbane',
    intro:
      'This route is for Adelaide customers relocating to Brisbane who want a quote based on inventory, property access, packing needs, and delivery conditions at the Queensland end.',
    destinationPlanning:
      'Brisbane delivery planning should cover building access, loading restrictions, lift bookings, inner-city timing, and suburban carry distance without claiming a Queensland base.',
  },
  // Keyword map 2026-12-03: these slugs end in "-removals", which defaulted the title and H1 to "Removals"
  // although searchers use "removalists". Only the title wording and description change.
  'adelaide-to-perth-removals': {
    titleSuffix: 'Removalists | Interstate Movers',
    description:
      'Adelaide to Perth removalists with inventory review, packing notes, pickup access checks and Perth delivery planning before quoting.',
  },
  'adelaide-to-canberra-removals': {
    titleSuffix: 'Removalists | Interstate Movers',
    description:
      'Adelaide to Canberra removalists with inventory review, packing notes, pickup access checks and Canberra delivery planning before quoting.',
  },
  'adelaide-to-western-sydney-removalists': {
    titleSuffix: 'Removalists | ZQ Removals',
    description:
      'Adelaide to Western Sydney removalists with access, inventory, and destination handover details reviewed before quoting.',
    destinationLabel: 'Western Sydney NSW',
    intro:
      'This route is for Adelaide pickups heading into Western Sydney where the destination may be a house, townhouse, apartment, warehouse-adjacent property, or mixed residential-commercial address.',
    destinationPlanning:
      'Western Sydney delivery planning should cover driveway access, estate streets, industrial-adjacent loading areas, apartment lifts, parking rules, and delivery windows without presenting a NSW base.',
  },
  'adelaide-to-smithfield-nsw-removalists': {
    titleSuffix: 'Removalists | ZQ Removals',
    description:
      'Adelaide to Smithfield NSW removalists for interstate moves from Adelaide, clearly separated from Smithfield SA and Smithfield Plains local Adelaide searches.',
    destinationLabel: 'Smithfield NSW',
    intro:
      'This page is specifically for interstate removals from Adelaide to Smithfield NSW. It is not a Smithfield SA or Smithfield Plains local Adelaide suburb page.',
    destinationPlanning:
      'Smithfield NSW delivery planning should cover Western Sydney access, parking, warehouse-adjacent streets, house or townhouse entries, and handover timing without claiming a local NSW base.',
    disambiguation:
      'Smithfield NSW is a Western Sydney destination. For local northern Adelaide routes near Smithfield SA or Smithfield Plains, use the Adelaide suburb and northern Adelaide pages instead.',
  },
  'sydney-to-adelaide-removalists': {
    titleSuffix: 'Removalists | ZQ Removals',
    description:
      'Sydney to Adelaide removalists with pickup access in Sydney, route timing, and Adelaide delivery planning reviewed before quoting.',
    destinationLabel: 'Adelaide',
    intro:
      'This route is for customers moving from Sydney to Adelaide who need an interstate removals plan built around Sydney pickup details and Adelaide delivery access.',
    destinationPlanning:
      'Adelaide delivery planning covers local suburb access, driveway clearances, and timing windows across metro Adelaide.',
  },
  'melbourne-to-adelaide-removalists': {
    titleSuffix: 'Removalists | ZQ Removals',
    description:
      'Melbourne to Adelaide removalists with pickup access in Melbourne, route timing, and Adelaide delivery planning reviewed before quoting.',
    destinationLabel: 'Adelaide',
    intro:
      'This route is for customers moving from Melbourne to Adelaide who need an interstate removals plan built around Melbourne pickup details and Adelaide delivery access.',
    destinationPlanning:
      'Adelaide delivery planning covers local suburb access, driveway clearances, and timing windows across metro Adelaide.',
  },
};

const hyperlocalProfilesV7 = {
  'glenelg': {
    council: 'City of Holdfast Bay',
    context: 'Anzac Highway, Moseley Square, beachside apartments, and parking pressure',
    access: 'Glenelg moves need parking notes because apartment entries and shared frontage can slow the first load.',
    roads: 'Anzac Highway is the main corridor to flag when timing or demand may affect the booking window.',
    properties: 'Common property types include beachside apartments, townhouses, older homes, and mixed-use addresses.',
  },
  'salisbury': {
    council: 'City of Salisbury',
    context: 'Main North Road, Northern Expressway, and mixed residential access',
    access: 'Salisbury jobs should capture driveway position, unit access, and garage inventory before quoting.',
    roads: 'Main North Road and the Northern Expressway can shape timing when the route heads north or joins a broader Adelaide move.',
    properties: 'Common property types include family homes, townhouses, units, and small office inventory.',
  },
  'adelaide-cbd': {
    council: 'City of Adelaide',
    context: 'loading zones and apartment towers',
    access: 'CBD moves require loading-zone and lift bookings.',
    properties: 'Common types include towers and offices.',
  },
  'marion': {
    council: 'City of Marion',
    context: 'Marion Road, South Road, and mixed house or unit moves',
    access: 'Marion moves should note shared unit access, townhouse stairs, driveway position, and office inventory.',
    roads: 'Marion Road and South Road are the main references to include when timing or truck positioning may affect the day.',
    properties: 'Common property types include family homes, units, clinics, townhouses, and mixed addresses.',
  },
  'norwood': {
    council: 'City of Norwood Payneham & St Peters',
    context: 'The Parade, tighter streets, older homes, and careful furniture access',
    access: 'Norwood moves should capture kerbside stopping options, narrower entries, stairs, older-home layouts, and careful furniture handling needs.',
    roads: 'The Parade is the key local reference when timing, retail activity, or tighter street access could affect loading.',
    properties: 'Common property types include older homes, terrace-style properties, apartments, townhouses, shopfront-adjacent spaces, and small offices.',
  },
  'queens-park': {
    council: 'Waverley Council (Sydney)',
    context: 'Queens Park NSW, Centennial Park, and Darley Road access corridors for moves connecting with Adelaide',
    access: 'Queens Park moves require planning for narrow tree-lined streets, tight terrace entries, and timed parking constraints.',
    roads: 'Darley Road and Carrington Road are key local arteries to plan around for transport flow.',
    properties: 'Common property types include Victorian terrace houses, semi-detached homes, and low-rise apartments.',
  },
};

const imageAssets = {
  homepage: {
    path: '/media/home-local-hero-branded.webp',
    url: toAbsoluteUrl('/media/home-local-hero-branded.webp'),
    alt: 'ZQ Removals branded Adelaide moving scene with premium local coverage',
    title: 'Adelaide Removalists Near Me | 5-Star Local Movers | ZQ Removals',
    caption: 'Premium Adelaide removals with clear moving planning.',
    width: 768,
    height: 406,
  },
  suburb: {
    path: '/media/zq-local-premium.webp',
    url: toAbsoluteUrl('/media/zq-local-premium.webp'),
    alt: 'ZQ Removals Adelaide suburb moving coverage image',
    title: 'Adelaide suburb removals',
    caption: 'Suburb-specific moving support across Adelaide.',
    width: 1200,
    height: 900,
  },
  guide: {
    path: '/media/zq-service-premium.webp',
    url: toAbsoluteUrl('/media/zq-service-premium.webp'),
    alt: 'ZQ Removals Adelaide moving guide planning image',
    title: 'Adelaide moving guide',
    caption: 'Planning resources for Adelaide removals and packing.',
    width: 1200,
    height: 900,
  },
  operations: {
    path: '/media/zq-operations-premium.webp',
    url: toAbsoluteUrl('/media/zq-operations-premium.webp'),
    alt: 'ZQ Removals commercial and operations planning image',
    title: 'Adelaide office and operations relocations',
    caption: 'Operational Adelaide moves with structured access and timing.',
    width: 1200,
    height: 900,
  },
  interstate: {
    path: '/media/zq-interstate-premium.webp',
    url: toAbsoluteUrl('/media/zq-interstate-premium.webp'),
    alt: 'ZQ Removals interstate route planning image',
    title: 'Interstate and staged Adelaide removals',
    caption: 'Longer Adelaide routes with staged delivery and route planning.',
    width: 1200,
    height: 900,
  },
};

const generatedPageImageAssignments = {
  suburb: {
    default: imageAssets.suburb,
    CBD: imageAssets.operations,
    'CBD fringe': imageAssets.operations,
    coastal: imageAssets.suburb,
    'southern coastal': imageAssets.interstate,
    southern: imageAssets.suburb,
    northern: imageAssets.homepage,
    'northern fringe': imageAssets.homepage,
    eastern: imageAssets.suburb,
    'inner east': imageAssets.suburb,
    'inner north': imageAssets.homepage,
    'inner south': imageAssets.suburb,
    'north-adelaide': imageAssets.operations,
    'north-eastern': imageAssets.homepage,
    'west-north': imageAssets.homepage,
    western: imageAssets.suburb,
    'south-west': imageAssets.operations,
    hills: imageAssets.interstate,
    'eastern hills': imageAssets.interstate,
  },
  guide: {
    default: imageAssets.guide,
  },
  commercial: {
    'cheap-removalists-adelaide': imageAssets.homepage,
    'same-day-removalists-adelaide': imageAssets.homepage,
    'last-minute-removalists-adelaide': imageAssets.homepage,
    'apartment-removalists-adelaide': imageAssets.guide,
    'office-relocation-adelaide': imageAssets.operations,
    'storage-friendly-removals-adelaide': imageAssets.interstate,
  },
};

export function mergePagesByOutput(...pageGroups) {
  const merged = new Map();
  for (const page of pageGroups.flat().filter(Boolean)) {
    merged.set(normalizePageOutput(page.output), page);
  }
  return [...merged.values()];
}

export function buildTitle(partial, variant = 'brand') {
  const cleanedPartial = cleanupSeoPhraseRepeats(partial);
  if (variant !== 'quote' && cleanedPartial.includes('|')) return clampText(cleanedPartial, seoConfig.titleMaxLength);
  if (variant === 'quote' && partial.includes('|')) {
    const branded = cleanedPartial.trim().endsWith('ZQ Removals') ? cleanedPartial : `${cleanedPartial} | ZQ Removals`;
    return clampText(cleanupSeoPhraseRepeats(branded), seoConfig.titleMaxLength);
  }

  const templates = {
    brand: `${cleanedPartial} | ZQ Removals`,
    quote: `${cleanedPartial} | Moving Quote | ZQ Removals`,
    local: `${cleanedPartial} | Local Adelaide Removalists`,
    interstate: `${cleanedPartial} | Direct Interstate Moving`,
    urgent: `${cleanedPartial} | Urgent & Last Minute Movers`,
    experts: `${cleanedPartial} | Professional Local Experts`,
    fast: `${cleanedPartial} | Fast & Clear Pricing`,
  };

  return clampText(cleanupSeoPhraseRepeats(templates[variant] || templates.brand), seoConfig.titleMaxLength);
}

export function buildDescription(text) {
  return clampText(cleanupSeoPhraseRepeats(text), seoConfig.descriptionMaxLength);
}

export function buildCanonical(pathname) {
  let path = pathname;
  if (!path.endsWith('/') && !path.includes('.') && !path.includes('#')) {
    path += '/';
  }
  return new URL(path, SITE_URL).toString();
}

export function buildOGTags({ title, description, url, image = DEFAULT_OG_IMAGE, type = 'website' }) {
  return {
    ogType: type,
    ogTitle: title,
    ogDescription: description,
    ogUrl: url,
    ogImage: image,
  };
}

export function buildTwitterTags({ title, description, image = DEFAULT_OG_IMAGE }) {
  return {
    twitterCard: 'summary_large_image',
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: image,
  };
}

export function buildLocalBusinessSchema() {
  return structuredClone(localBusinessSchema);
}

export function buildServiceSchema({ id, name, serviceType, areaServed, description }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${id}#service`,
    name,
    serviceType,
    provider: { '@id': `${SITE_URL}/#movingcompany` },
    areaServed,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'AUD',
      description,
    },
  };
}

function buildBreadcrumbSchema(items, id) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${id}#breadcrumbs`,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildFAQSchema(items, id) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${id}#faq`,
    mainEntity: items.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

export function buildImageObjectSchema({ id, url, name, caption }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ImageObject',
    '@id': `${id}#image`,
    contentUrl: url,
    url,
    name,
    caption,
  };
}

export function getRouteCoverageReport() {
  return getGeneratedPages()
    .filter((page) => page.generatedKind === 'suburb')
    .map((page) => {
      const slug = page.output.replace(/^removalists-/, '').replace(/\/index\.html$/, '');
      const suburb = getSuburbData(slug);
      const clusterKey = normalizeClusterKey(suburb?.clusterKey || 'northern');
      const supportProfile = getClusterSupportProfile(clusterKey);
      const faqPool = getFaqPool(clusterKey);
      const siblings = getSuburbPeerLinks(slug, clusterKey).map((item) => item.href);
      const guideLinks = supportProfile.guides.map((item) => item.href);
      const hubPaths = supportProfile.hubs.map((item) => item.href);

      return {
        slug,
        suburb: suburb?.suburb || slug,
        region: suburb?.region || 'Adelaide',
        clusterKey,
        canonical: page.canonical,
        hubPaths,
        siblingPaths: siblings,
        guidePaths: guideLinks,
        faqTopics: faqPool.map((item) => item.question),
        traceableFrom: [
          ...hubPaths,
          ...siblings.slice(0, 3),
          ...supportProfile.services.slice(0, 2).map((item) => item.href),
        ].filter(Boolean),
      };
    });
}

export function getSuburbLinkProfile(slug) {
  const suburb = getSuburbData(slug);
  if (!suburb) {
    return null;
  }

  const clusterKey = normalizeClusterKey(suburb.clusterKey);
  const template = clusterTemplates[clusterKey] || clusterTemplates.northern;

  return {
    slug,
    suburb: suburb.suburb,
    region: suburb.region,
    clusterKey,
    hasOffice: Boolean(suburb.intents?.hasOffice),
    peers: getSuburbPeerLinks(slug, clusterKey, template.nearby, 4),
    support: getClusterSupportProfile(clusterKey),
  };
}

export function getSuburbDataset() {
  return suburbData.map(([slug, suburb, region, clusterKey, logisticsLabel]) => ({
    slug,
    suburb,
    region,
    clusterKey,
    logisticsLabel,
  }));
}

// Broad Adelaide regions used to group live suburb pages. Each registry cluster key belongs to
// exactly one group, so the Adelaide hub directory and the nearby-suburb fallback share one map.
const SUBURB_DIRECTORY_GROUPS = [
  { key: 'city', label: 'Adelaide city', clusters: ['CBD', 'CBD fringe'] },
  {
    key: 'north',
    label: 'Northern suburbs',
    clusters: ['northern', 'northern fringe', 'north-eastern', 'inner north', 'north-adelaide', 'west-north'],
  },
  { key: 'east', label: 'Eastern suburbs and hills', clusters: ['eastern', 'inner east', 'eastern hills', 'hills'] },
  { key: 'south', label: 'Inner south and southern suburbs', clusters: ['inner south', 'southern', 'southern coastal', 'south-west'] },
  { key: 'west', label: 'Western suburbs and coast', clusters: ['western', 'inner west', 'coastal'] },
];

function isLiveSuburbSlug(slug) {
  return !VERIFIED_REDIRECT_SOURCE_PATHS.has(`/removalists-${slug}/`);
}

function getSuburbDirectoryGroupKey(clusterKey) {
  const normalized = normalizeClusterKey(clusterKey);
  return SUBURB_DIRECTORY_GROUPS.find((group) => group.clusters.includes(normalized))?.key;
}

// Live suburb pages (registry suburbs not folded away by a verified redirect) grouped by region.
export function getLiveSuburbDirectory() {
  return SUBURB_DIRECTORY_GROUPS.map(({ key, label, clusters }) => ({
    key,
    label,
    suburbs: suburbData
      .filter(([slug, , , clusterKey]) => clusters.includes(normalizeClusterKey(clusterKey)) && isLiveSuburbSlug(slug))
      .map(([slug, suburb]) => ({ slug, suburb, href: `/removalists-${slug}/` }))
      .sort((a, b) => a.suburb.localeCompare(b.suburb)),
  })).filter((group) => group.suburbs.length > 0);
}

function clampText(value, limit) {
  const text = String(value).trim().replace(/\s+/g, ' ');
  if (text.length <= limit) return text;
  const sentenceBoundary = Math.max(
    text.lastIndexOf('.', limit - 1),
    text.lastIndexOf('?', limit - 1),
    text.lastIndexOf('!', limit - 1),
  );
  if (sentenceBoundary >= Math.max(60, Math.floor(limit * 0.55))) {
    const sentenceCut = text.slice(0, sentenceBoundary + 1).trim();
    if (sentenceCut.length <= limit) {
      return sentenceCut;
    }
  }

  const clipped = text.slice(0, limit);
  const wordBoundary = clipped.lastIndexOf(' ');
  const end = wordBoundary >= Math.floor(limit * 0.7) ? wordBoundary : limit;
  const trimmed = clipped.slice(0, end).replace(/[\s,;:|&-]+$/g, '').trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function cleanupSeoPhraseRepeats(value) {
  const parts = String(value ?? '')
    .replace(/\s+/g, ' ')
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);
  const seenPhraseKeys = new Set();

  return parts
    .map((part) => {
      const dedupedPart = dedupeSeoPhraseInsidePart(part);
      const phraseKey = getDuplicateSeoPhraseKey(dedupedPart);
      if (!phraseKey) return dedupedPart;
      if (!seenPhraseKeys.has(phraseKey)) {
        seenPhraseKeys.add(phraseKey);
        return dedupedPart;
      }

      return dedupedPart
        .replace(/\bLocal Adelaide Removalists\b/gi, 'Local Moving Support')
        .replace(/\bAdelaide Removalists\b/gi, 'Adelaide Movers')
        .replace(/\bRemovalists Adelaide\b/gi, 'Adelaide Movers')
        .replace(/\s{2,}/g, ' ')
        .trim();
    })
    .filter((part, index, items) => part && items.indexOf(part) === index)
    .join(' | ');
}

function dedupeSeoPhraseInsidePart(value) {
  let phraseCount = 0;
  return String(value || '')
    .replace(/\b(Removalists Adelaide|Adelaide Removalists)\b/gi, (match) => {
      phraseCount += 1;
      return phraseCount === 1 ? match : 'Adelaide movers';
    })
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getDuplicateSeoPhraseKey(value) {
  const text = String(value || '').toLowerCase();
  if (/\b(removalists adelaide|adelaide removalists)\b/.test(text)) {
    return 'adelaide-removalists';
  }

  return '';
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeAttribute(value) {
  return escapeHtml(value);
}

function getSuburbData(slug) {
  return suburbDataBySlug.get(slug);
}

function getFaqPool(clusterKey) {
  return faqPools[normalizeClusterKey(clusterKey)] || faqPools.northern;
}

function getSuburbStartHere(slug) {
  const profiles = {
    'adelaide-cbd': {
      eyebrow: 'Planning your move',
      heading: 'When Adelaide CBD is your move origin or destination',
      intro: 'For city jobs that require coordination with building management, lift bookings, or strict loading dock windows.',
      points: [
        'You are moving a CBD apartment or office with service lift rules',
        'Loading is restricted to specific morning or afternoon windows',
        'Concierge or building manager instructions must be followed',
      ],
    },
    'marion': {
      eyebrow: 'Planning your move',
      heading: 'When Marion is your starting point',
      intro: 'If you are moving in the Marion area and want a quote that accounts for unit access, southern corridor traffic, or larger family inventories.',
      points: [
        'You are moving to or from Marion or nearby southern suburbs',
        'The inventory includes a mix of household items and outdoor settings',
        'Access details like stairs or shared driveways need to be planned early',
      ],
    },
    'mawson-lakes': {
      eyebrow: 'Planning your move',
      heading: 'When Mawson Lakes move planning starts here',
      intro: 'For Mawson Lakes moves where multi-level stairs, tight street access, or precinct rules will shape the quote and plan.',
      points: [
        'Moving within the Mawson Lakes residential or university precinct',
        'Handling fragile or modern furniture through tighter internal layouts',
        'Requiring a moving quote based on specific property access',
      ],
    },
    'elizabeth': {
      eyebrow: 'Planning your move',
      heading: 'When Elizabeth is your move origin or destination',
      intro: 'When moving in the Elizabeth area and you want a quote that reflects full household volumes, garage items, or northern access conditions.',
      points: [
        'Moving house or unit in the Elizabeth and northern region',
        'Large inventory including bulky furniture and outdoor settings',
        'Need for a reliable, moving quote with applicable charges explained',
      ],
    },
  };

  return profiles[slug] || {
    eyebrow: 'Planning your move',
    heading: 'When to start your move planning here',
    intro: 'Use this page as a starting point for your move research to ensure your quote reflects local access and inventory requirements.',
    points: [
      'You are moving within this suburb or the surrounding local region',
      'You want a quote based on real access conditions like stairs or parking',
      'You need a reliable, professional crew with local route expertise',
    ],
  };
}

function normalizePageOutput(output) {
  return String(output || '').replace(/\\/g, '/');
}

function getGuideSupportProfile(guideSlug) {
  // Contextual links from guides back to money pages and relevant hubs
  const profiles = {
    'how-to-prepare-furniture-for-moving': {
      services: [
        { href: '/house-removals-adelaide/', label: 'Adelaide house removals' },
        { href: '/packing-services-adelaide/', label: 'packing and protection' },
        { href: '/furniture-removalists-adelaide/', label: 'furniture moving support' },
        { href: '/services/piano-movers-adelaide/', label: 'piano access assessment' },
      ],
      hubs: [{ href: '/removalists-adelaide/', label: 'Adelaide removals hub' }],
    },
    'moving-checklist-adelaide': {
      services: [
        { href: '/house-removals-adelaide/', label: 'request a house removal quote' },
        { href: '/packing-services-adelaide/', label: 'packing and protection support' },
      ],
      hubs: [
        { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
        { href: '/removalists-marion/', label: 'Marion family-home planning' },
      ],
    },
    'removalist-cost-adelaide': {
      services: [
        { href: '/house-removals-adelaide/', label: 'house move hourly pricing' },
        { href: '/furniture-removalists-adelaide/', label: 'furniture moving quotes' },
        { href: '/cheap-removalists-adelaide/', label: 'budget-conscious move quotes' },
      ],
      hubs: [
        { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
        { href: '/removalists-salisbury/', label: 'Salisbury local removals' },
      ],
    },
    'packing-tips-adelaide': {
      services: [
        { href: '/packing-services-adelaide/', label: 'professional packing service' },
        { href: '/house-removals-adelaide/', label: 'house removals in Adelaide' },
      ],
      hubs: [
        { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
        { href: '/removalists-glenelg/', label: 'Glenelg apartment packing' },
      ],
    },
    'office-relocation-preparation-adelaide': {
      services: [
        { href: '/office-relocation-adelaide/', label: 'office relocation service' },
        { href: '/office-removals-adelaide/', label: 'business moving support' },
      ],
      hubs: [
        { href: '/removalists-adelaide-cbd/', label: 'Adelaide CBD office removals' },
      ],
    },
    'apartment-moving-tips-adelaide': {
      services: [
        { href: '/apartment-removalists-adelaide/', label: 'apartment removals support' },
        { href: '/packing-services-adelaide/', label: 'packing for tight spaces' },
      ],
      hubs: [
        { href: '/removalists-adelaide-cbd/', label: 'Adelaide CBD removals' },
        { href: '/removalists-glenelg/', label: 'Glenelg apartment moves' },
      ],
    },
  };

  return profiles[guideSlug] || {
    services: [
      { href: '/house-removals-adelaide/', label: 'Adelaide house removals' },
      { href: '/packing-services-adelaide/', label: 'packing and protection' },
    ],
    hubs: [{ href: '/removalists-adelaide/', label: 'Adelaide removals hub' }],
  };
}

// Order-preserving, case-insensitive de-duplication for schema.org areaServed lists
// (the suburb name and its region label are identical on many suburb pages).
function uniqueAreas(...areas) {
  const seen = new Set();
  return areas.filter((area) => {
    const key = String(area || '').trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Distinct, practical guidance for each interstate quote factor (replaces a repeated generic sentence).
const ROUTE_QUOTE_FACTOR_GUIDANCE = {
  'Inventory volume and truck space': 'List the main furniture, appliances and the number of boxes. Volume drives how much truck space the load needs.',
  'Access at both addresses': 'Mention stairs, lifts, steep driveways, narrow streets and where a truck can park at pick-up and delivery.',
  'Packing and protection scope': 'Say whether you will pack yourself or want packing help, and flag items that need wrapping or extra protection.',
  'Preferred date and route availability': 'Give your preferred pick-up window and any flexibility, so the schedule can be confirmed before you commit.',
  'Heavy, fragile, office, storage, or multi-stop items': 'Point out pianos, safes, fragile pieces, office equipment, storage needs or extra stops so they are planned for.',
};

function normalizeClusterKey(clusterKey) {
  const aliases = {
    'east hills': 'eastern hills',
    'northern growth': 'northern fringe',
  };
  return aliases[clusterKey] || clusterKey;
}

const suburbData = [
  ['adelaide-cbd', 'Adelaide CBD', 'Adelaide CBD', 'CBD', 'lifts and towers', { hasOffice: true, hasPacking: true, hasApartment: true }],
  ['north-adelaide', 'North Adelaide', 'North Adelaide', 'CBD fringe', 'heritage access and parking', { hasPacking: true, hasApartment: true }],
  ['glenelg', 'Glenelg', 'Glenelg', 'coastal', 'beachside apartments, coastal parking and weekend access', { hasOffice: true, hasPacking: true, hasApartment: true }],
  ['marion', 'Marion', 'Marion', 'southern', 'family homes and townhouse access', { hasOffice: true, hasPacking: true }],
  ['salisbury', 'Salisbury', 'Salisbury', 'northern', 'houses, townhouses and units', { hasOffice: true, hasPacking: true }],
  ['elizabeth', 'Elizabeth', 'Elizabeth', 'northern', 'family-home access and staging', { hasPacking: true }],
  ['elizabeth-downs', 'Elizabeth Downs', 'Elizabeth Downs', 'northern', 'larger inventory and driveway access'],
  ['elizabeth-vale', 'Elizabeth Vale', 'Elizabeth Vale', 'northern', 'unit and townhouse access'],
  ['blakeview', 'Blakeview', 'Blakeview', 'northern', 'estate homes and school-run timing'],
  ['gawler', 'Gawler', 'Gawler', 'northern fringe', 'townhouse and family-home staging'],
  ['andrews-farm', 'Andrews Farm', 'Andrews Farm', 'northern', 'new-build and estate moves with driveway access, nearby north-side routes, and moving quote planning'],
  ['mawson-lakes', 'Mawson Lakes', 'Mawson Lakes', 'northern', 'houses, apartments and village access', { hasOffice: true, hasPacking: true, hasApartment: true }],
  ['norwood', 'Norwood', 'Norwood', 'eastern', 'terraces and mixed residential-commercial access', { hasOffice: true, hasPacking: true }],
  ['reynella', 'Reynella', 'Reynella', 'southern', 'family-home and storage-linked moves'],
  ['seaford', 'Seaford', 'Seaford', 'coastal', 'coastal family-home access'],
  ['noarlunga', 'Noarlunga', 'Noarlunga', 'southern coastal', 'storage and corridor planning'],
  ['morphett-vale', 'Morphett Vale', 'Morphett Vale', 'southern', 'garage-heavy and townhouse moves'],
  ['hallett-cove', 'Hallett Cove', 'Hallett Cove', 'coastal', 'hill access and apartment moves', { hasApartment: true }],
  ['glenunga', 'Glenunga', 'Glenunga', 'eastern', 'premium apartment and villa access', { hasApartment: true }],
  ['burnside', 'Burnside', 'Burnside', 'eastern', 'heritage and premium home moves', { hasPacking: true }],
  ['prospect', 'Prospect', 'Prospect', 'inner north', 'houses, units and main-road access', { hasApartment: true, hasPacking: true }],
  ['unley', 'Unley', 'Unley', 'inner south', 'townhouse and villa access', { hasPacking: true }],
  ['goodwood', 'Goodwood', 'Goodwood', 'inner south', 'rail corridor and shared access'],
  ['kensington-gardens', 'Kensington Gardens', 'Kensington Gardens', 'eastern', 'family-home moves'],
  ['stepney', 'Stepney', 'Stepney', 'inner east', 'mixed-use and compact streets', { hasOffice: true }],
  ['trinity-gardens', 'Trinity Gardens', 'Trinity Gardens', 'eastern', 'compact access and family homes'],
  ['fullarton', 'Fullarton', 'Fullarton', 'eastern', 'family homes and unit access'],
  ['st-peters', 'St Peters', 'St Peters', 'eastern', 'houses, apartments and large-furniture planning'],
  ['magill', 'Magill', 'Magill', 'eastern', 'family-home and university-adjacent moves'],
  ['campbelltown', 'Campbelltown', 'Campbelltown', 'eastern', 'home and unit relocations'],
  ['athelstone', 'Athelstone', 'Athelstone', 'eastern hills', 'driveway and slope access'],
  ['modbury', 'Modbury', 'Modbury', 'north-eastern', 'houses, townhouses and Tea Tree Plaza access', { hasOffice: true }],
  ['munno-para', 'Munno Para', 'Munno Para', 'northern growth', 'estate homes and new-build relocations'],
  ['parafield-gardens', 'Parafield Gardens', 'Parafield Gardens', 'northern', 'family homes and wide loads'],
  ['pennington', 'Pennington', 'Pennington', 'western', 'mixed residential and industrial access'],
  ['port-adelaide', 'Port Adelaide', 'Port Adelaide', 'western', 'heritage and dockside access', { hasOffice: true }],
  ['west-lakes', 'West Lakes', 'West Lakes', 'western', 'waterfront homes and unit access', { hasApartment: true }],
  ['henley-beach', 'Henley Beach', 'Henley Beach', 'coastal', 'beachside apartments and homes', { hasApartment: true, hasPacking: true }],
  ['grange', 'Grange', 'Grange', 'coastal', 'coastal homes, townhouses and street parking'],
  ['semaphore', 'Semaphore', 'Semaphore', 'coastal', 'seaside houses, townhouses and Esplanade access', { hasApartment: true }],
  ['brighton', 'Brighton', 'Brighton', 'coastal', 'family homes and apartment access', { hasApartment: true }],
  ['somerton-park', 'Somerton Park', 'Somerton Park', 'coastal', 'coastal villa moves'],
  ['hove', 'Hove', 'Hove', 'coastal', 'apartment and townhouse access'],
  ['seacliff', 'Seacliff', 'Seacliff', 'coastal', 'slope and coastal access'],
  ['blackwood', 'Blackwood', 'Blackwood', 'hills', 'sloped driveways and larger furniture'],
  ['belair', 'Belair', 'Belair', 'hills', 'long driveways and house moves'],
  ['woodcroft', 'Woodcroft', 'Woodcroft', 'southern', 'family homes and storage'],
  ['christies-beach', 'Christies Beach', 'Christies Beach', 'coastal', 'coastal homes and units'],
  ['port-noarlunga', 'Port Noarlunga', 'Port Noarlunga', 'coastal', 'tight beach access and apartments'],
  ['oaklands-park', 'Oaklands Park', 'Oaklands Park', 'southern', 'retail-adjacent and home moves', { hasOffice: true }],
  ['edwardstown', 'Edwardstown', 'Edwardstown', 'south-west', 'mixed commercial and residential access', { hasOffice: true }],
  ['melrose-park', 'Melrose Park', 'Melrose Park', 'south-west', 'family homes and offices', { hasOffice: true }],
  ['findon', 'Findon', 'Findon', 'western', 'family homes and wider driveways'],
  ['seaton', 'Seaton', 'Seaton', 'western', 'coastal-adjacent homes'],
  ['fulham', 'Fulham', 'Fulham', 'western', 'family and apartment moves'],
  ['kidman-park', 'Kidman Park', 'Kidman Park', 'western', 'compact suburban access'],
  ['largs-bay', 'Largs Bay', 'Largs Bay', 'coastal', 'coastal access and parking'],
  ['new-port', 'New Port', 'New Port', 'western', 'apartment and harbour-side moves', { hasApartment: true }],
  ['croydon', 'Croydon', 'Croydon', 'inner west', 'character homes and compact streets'],
  ['kilburn', 'Kilburn', 'Kilburn', 'inner north', 'light industrial and home moves'],
  ['ferryden-park', 'Ferryden Park', 'Ferryden Park', 'west-north', 'mixed-access housing'],
  ['angle-park', 'Angle Park', 'Angle Park', 'west-north', 'corridor and industrial links'],
  ['adelaide-parklands', 'Adelaide Parklands', 'Adelaide Parklands', 'CBD fringe', 'parklands and city access'],
  ['medindie', 'Medindie', 'Medindie', 'north-adelaide', 'larger homes and downsizing moves'],
  ['walkerville', 'Walkerville', 'Walkerville', 'north-adelaide', 'townhouses, units and house moves'],
  ['north-park', 'North Park', 'North Park', 'inner north', 'compact residential streets'],
  ['clearview', 'Clearview', 'Clearview', 'northern', 'family-home access'],
  ['windsor-gardens', 'Windsor Gardens', 'Windsor Gardens', 'north-eastern', 'family homes and river-adjacent access'],
  ['hope-valley', 'Hope Valley', 'Hope Valley', 'north-eastern', 'house and storage moves'],
  ['klemzig', 'Klemzig', 'Klemzig', 'inner east', 'mixed unit and home access'],
  ['west-croydon', 'West Croydon', 'West Croydon', 'inner west', 'compact streets and terraces'],
  ['glandore', 'Glandore', 'Glandore', 'south-west', 'home and office links'],
  ['kings-park', 'Kings Park', 'Kings Park', 'inner west', 'small blocks and townhouse access'],
  ['mitcham', 'Mitcham', 'Mitcham', 'hills', 'premium home and driveway planning', { hasPacking: true }],
  ['urrbrae', 'Urrbrae', 'Urrbrae', 'east hills', 'school zone and house moves'],
  ['clarence-park', 'Clarence Park', 'Clarence Park', 'inner south', 'compact streets and villas'],
  ['west-beach', 'West Beach', 'West Beach', 'coastal', 'coastal homes, units and airport-side access'],
  ['torrensville', 'Torrensville', 'Torrensville', 'western', 'mixed housing and apartments'],
  ['mile-end', 'Mile End', 'Mile End', 'western', 'warehouse and home moves', { hasOffice: true }],
  ['henley-beach-south', 'Henley Beach South', 'Henley Beach South', 'coastal', 'coastal houses and apartment moves', { hasApartment: true }],
  ['albert-park', 'Albert Park', 'Albert Park', 'western', 'family homes and tighter streets'],
  ['birkenhead', 'Birkenhead', 'Birkenhead', 'western', 'port-side access'],
  ['seaton-south', 'Seaton South', 'Seaton South', 'western', 'suburban access and unit moves'],
  ['locksley', 'Locksley', 'Locksley', 'western', 'family-home access'],
  ['woodville', 'Woodville', 'Woodville', 'western', 'mixed housing and wider roads'],
  ['woodville-gardens', 'Woodville Gardens', 'Woodville Gardens', 'western', 'mixed residential access'],
  ['rosemont', 'Rosemont', 'Rosemont', 'north-adelaide', 'premium residences and careful carrying'],
  ['northfield', 'Northfield', 'Northfield', 'northern', 'family homes and garages'],
  ['field-park', 'Field Park', 'Field Park', 'southern', 'house and unit moves'],
  ['st-marys', 'St Marys', 'St Marys', 'southern', 'townhouse and apartment access'],
  ['dudley-park', 'Dudley Park', 'Dudley Park', 'western', 'mixed housing and access'],
  ['glengowrie', 'Glengowrie', 'Glengowrie', 'coastal', 'coastal townhouses and homes'],
  ['somerton-park-west', 'Somerton Park West', 'Somerton Park West', 'coastal', 'beachside streets and apartments', { hasApartment: true }],
  ['victor-harbor-road', 'Victor Harbor Road Corridor', 'Victor Harbor Road Corridor', 'southern coastal', 'route planning and longer corridor moves'],
  ['victor-harbor', 'Victor Harbor', 'Victor Harbor', 'southern coastal', 'coastal access and long-distance timing'],
  ['yatala-vale', 'Yatala Vale', 'Yatala Vale', 'north-eastern', 'larger homes and hill-adjacent access'],
  ['linden-park', 'Linden Park', 'Linden Park', 'eastern', 'houses, townhouses and driveway access'],
  ['glen-osmond', 'Glen Osmond', 'Glen Osmond', 'east hills', 'slope and access planning'],
  ['myrtle-bank', 'Myrtle Bank', 'Myrtle Bank', 'eastern', 'family homes and quiet streets'],
  ['toorak-gardens', 'Toorak Gardens', 'Toorak Gardens', 'eastern', 'premium access and careful handling'],
  ['hyde-park', 'Hyde Park', 'Hyde Park', 'inner south', 'compact streets and premium homes'],
  ['malvern', 'Malvern', 'Malvern', 'inner south', 'villa and townhouse moves'],
  ['unley-park', 'Unley Park', 'Unley Park', 'inner south', 'tighter residential streets and premium homes', { hasPacking: true }],
  ['colonel-light-gardens', 'Colonel Light Gardens', 'Colonel Light Gardens', 'south-west', 'heritage-style homes and access'],
  ['payneham', 'Payneham', 'Payneham', 'eastern', 'family homes and units'],
  ['west-terrace', 'West Terrace', 'West Terrace', 'CBD fringe', 'city edge and mixed-use access'],
  ['south-plympton', 'South Plympton', 'South Plympton', 'south-west', 'home and townhouse access'],
  ['plympton', 'Plympton', 'Plympton', 'south-west', 'apartment and home moves'],
  ['moana', 'Moana', 'Moana', 'coastal', 'coastal family-home access'],
  ['trott-park', 'Trott Park', 'Trott Park', 'southern', 'family homes and storage'],
  ['coromandel-valley', 'Coromandel Valley', 'Coromandel Valley', 'hills', 'hillside homes and access'],
  ['fairview-park', 'Fairview Park', 'Fairview Park', 'north-eastern', 'family homes and storage'],
  ['ridgehaven', 'Ridgehaven', 'Ridgehaven', 'north-eastern', 'family and apartment moves'],
  ['valley-view', 'Valley View', 'Valley View', 'northern', 'garage-heavy and family moves'],
  ['paradise', 'Paradise', 'Paradise', 'north-eastern', 'apartment and family-home access'],
  ['hampstead-gardens', 'Hampstead Gardens', 'Hampstead Gardens', 'inner north', 'compact streets and home moves'],
  ['newton', 'Newton', 'Newton', 'eastern', 'family and townhouse access'],
  ['bridgewater', 'Bridgewater', 'Bridgewater', 'hills', 'hills access and long carry planning'],
  ['seaton-park', 'Seaton Park', 'Seaton Park', 'western', 'quiet residential moves'],
  ['allenby-gardens', 'Allenby Gardens', 'Allenby Gardens', 'western', 'family homes and units'],
  ['rosewater', 'Rosewater', 'Rosewater', 'western', 'mixed housing and access'],
  ['golden-grove', 'Golden Grove', 'Golden Grove', 'north-eastern', 'estate houses and garage inventory'],
  ['tea-tree-gully', 'Tea Tree Gully', 'Tea Tree Gully', 'north-eastern', 'separate houses and driveway checks'],
  ['mount-barker', 'Mount Barker', 'Mount Barker', 'hills', 'long-distance metro and estate access'],
];

const suburbDataBySlug = new Map(
  suburbData.map(([slug, suburb, region, clusterKey, logisticsLabel, intents = {}]) => [
    slug,
    { slug, suburb, region, clusterKey, logisticsLabel, intents },
  ]),
);

const suburbDataByName = new Map(
  suburbData.map(([slug, suburb, region, clusterKey, logisticsLabel, intents = {}]) => [
    suburb,
    { slug, suburb, region, clusterKey, logisticsLabel, intents },
  ]),
);

const suburbSeoOverrides = {
  // Description-only overrides for the batch-3 profiles; titles add clear Adelaide local intent without altering descriptions.
  'munno-para': {
    title: 'Munno Para Removalists | Northern Adelaide | ZQ Removals',
    description: 'Munno Para removalists for houses either side of the Gawler line. Driveway, parking and carry distance planned before your moving quote.',
  },
  'elizabeth': {
    title: 'Removalists Elizabeth | Northern Adelaide Movers | ZQ',
    description: 'Elizabeth removalists for homes, units, townhouses & northern Adelaide moves. Clear GST-inclusive rates and local access planning. Request a quote.',
  },
  'salisbury': {
    title: 'Removalists Salisbury | Northern Adelaide Movers | ZQ',
    description: 'Salisbury removalists for family homes, units, townhouses & local office moves across northern Adelaide. Clear GST-inclusive rates & access planning.',
  },
  'stepney': {
    title: 'Stepney Removalists | Inner-East Adelaide | ZQ Removals',
  },
  'goodwood': {
    title: 'Goodwood Removalists | Inner-South Adelaide | ZQ Removals',
  },
  'allenby-gardens': {
    title: 'Allenby Gardens Removalists | Inner-West | ZQ Removals',
  },
  'woodcroft': {
    title: 'Woodcroft Removalists | Southern Suburbs | ZQ Removals',
  },
  'campbelltown': {
    title: 'Campbelltown Removalists | Eastern Adelaide | ZQ Removals',
  },
  'west-lakes': {
    title: 'West Lakes Removalists | Western Suburbs | ZQ Removals',
  },
  'mitcham': {
    title: 'Mitcham Removalists | Inner-South Adelaide | ZQ Removals',
  },
  'magill': {
    title: 'Magill Removalists | Eastern Adelaide | ZQ Removals',
  },
  'burnside': {
    title: 'Burnside Removalists | Eastern Adelaide | ZQ Removals',
  },
  'marion': {
    title: 'Marion Removalists | Southern Adelaide | ZQ Removals',
  },
  'pennington': {
    title: 'Pennington Removalists | Western Adelaide | ZQ Removals',
  },
  'port-adelaide': {
    title: 'Port Adelaide Removalists | Local Movers | ZQ Removals',
  },
  'gawler': {
    title: 'Gawler Removalists | Local Movers in Gawler SA | ZQ Removals',
    description: 'Gawler removalists for family homes, newer estates & Main North Road moves. Clear GST-inclusive rates and driveway access planning. Request a quote.',
  },
  'grange': {
    title: 'Grange Removalists | Coastal West Adelaide | ZQ Removals',
  },
  'andrews-farm': {
    title: 'Andrews Farm Removalists | Local Movers | ZQ Removals',
  },
  'modbury': {
    title: 'Modbury Removalists | North-East Adelaide | ZQ Removals',
  },
  'st-peters': {
    title: 'St Peters Removalists | Inner-East Movers | ZQ Removals',
  },
  'walkerville': {
    title: 'Walkerville Removalists | Inner-North | ZQ Removals',
  },
  'linden-park': {
    title: 'Linden Park Removalists | Eastern Suburbs | ZQ Removals',
  },
  'west-beach': {
    title: 'West Beach Removalists | Coastal Movers | ZQ Removals',
  },
  'henley-beach': {
    title: 'Henley Beach Removalists | Coastal Movers | ZQ Removals',
  },
  'prospect': {
    title: 'Prospect Removalists | Inner-North Movers | ZQ Removals',
  },
  'semaphore': {
    title: 'Semaphore Removalists | Coastal Port Movers | ZQ Removals',
  },
  'tea-tree-gully': {
    title: 'Tea Tree Gully Removalists | North-East | ZQ Removals',
  },
  'golden-grove': {
    title: 'Golden Grove Removalists | North-East | ZQ Removals',
  },
  'queens-park': {
    title: 'Queens Park Home Movers | Sydney to Adelaide | ZQ Removals',
    description: 'Queens Park NSW home movers for houses, terraces and apartments connecting with Adelaide. Plan access, furniture handling and the interstate route.',
  },
  'norwood': {
    title: 'Removalists Norwood | Local Adelaide Movers',
    description: 'Norwood removalists for homes, apartments and townhouses near The Parade. Plan parking, loading, furniture access and Adelaide CBD connections.',
  },
  'glenelg': {
    title: 'Removalists Glenelg | Professional Adelaide Movers',
    description: 'Glenelg removalists for coastal apartments and homes near Jetty Road and Anzac Highway, with parking, loading and furniture access planned early.',
  },
  'hyde-park': {
    title: 'Hyde Park Removalists | Local Home Movers | ZQ Removals',
    description: `Hyde Park removalists for character homes and street parking. 2 men + truck ${movingRates.twoMenAndTruckInc} per 30 min inc GST. ${movingRates.policyCompact}`,
  },
  'malvern': {
    title: 'Removalists Malvern, Adelaide, SA 5061 | ZQ Removals',
    description: `Malvern, Adelaide, SA 5061 removalists for villas and townhouses. 2 men + truck ${movingRates.twoMenAndTruckInc} per 30 min inc GST. ${movingRates.policyCompact}`,
  },
  'brighton': {
    title: 'Brighton SA Removalists | Local Movers | ZQ Removals',
    description: `Brighton removalists for family homes and apartments. 2 men + truck ${movingRates.twoMenAndTruckInc} per 30 min inc GST. ${movingRates.policyCompact}`,
  },
  'medindie': {
    title: 'Medindie Removalists | Local House Movers | ZQ Removals',
    description: `Medindie removalists for larger homes, with parking and access planned first. 2 men + truck ${movingRates.twoMenAndTruckInc} per 30 min inc GST. ${movingRates.policyCompact}`,
  },
  'colonel-light-gardens': {
    title: 'Colonel Light Gardens Removalists | ZQ Removals',
    description: 'Colonel Light Gardens removalists for heritage-style homes, careful access planning, inventory review, and moving quote scoping.',
  },
  'unley': {
    title: 'Removalists Unley | Villa & Townhouse Movers | ZQ Removals',
    description: 'Unley removalists for character homes, apartments and townhouses near Unley Road. Parking, access and furniture handling are planned before the quote.',
  },
  'mawson-lakes': {
    title: 'Removalists Mawson Lakes | Adelaide Moving Service',
    description: 'Mawson Lakes removalists for apartments, family homes and business moves near Main North Road and Salisbury Highway. Request a transparent quote.',
  },
  'mount-barker': {
    title: 'Removalists Mount Barker | Adelaide Hills Movers',
    description: 'Mount Barker removalists for Adelaide Hills homes and metro-to-Hills moves, with freeway routing, property access and larger inventories planned.',
  },
  'unley-park': {
    title: 'Unley Park Removalists | Local Home Moves | ZQ Removals',
    description: `Unley Park removalists for homes and townhouses. 2 men + truck ${movingRates.twoMenAndTruckInc} per 30 min inc GST. ${movingRates.policyCompact}`,
  },
  'toorak-gardens': {
    title: `Toorak Gardens Removalists | From ${movingRates.smallTruckShort}`,
    description: `Toorak Gardens removalists for premium homes. 2 men + truck ${movingRates.twoMenAndTruckInc} per 30 min inc GST. ${movingRates.policyCompact}`,
  },
  'victor-harbor-road': {
    title: 'Victor Harbor Road Removalists | ZQ Removals',
    description: 'Victor Harbor Road removalists for corridor moves, route timing, access planning, and moving quote review. Get a structured plan today.',
  },
};

const suburbsByClusterKey = suburbData.reduce((map, [slug, suburb, region, clusterKey, logisticsLabel]) => {
  const normalizedKey = normalizeClusterKey(clusterKey);
  const current = map.get(normalizedKey) || [];
  current.push({ slug, suburb, region, clusterKey: normalizedKey, logisticsLabel });
  map.set(normalizedKey, current);
  return map;
}, new Map());

const clusterTemplates = {
  CBD: {
    intro: 'City moves in {suburb} usually depend on lift windows, loading docks, parking, and the exact handover time.',
    logistics: ['service lifts', 'loading docks', 'timed parking'],
    nearby: ['Adelaide CBD', 'North Adelaide', 'West Terrace'],
  },
  coastal: {
    intro: '{suburb} moves often need coastal access planning because parking, humidity, and apartment entries can slow the day.',
    logistics: ['coastal parking', 'apartment entries', 'weather-aware wrapping'],
    nearby: ['Glenelg', 'Brighton', 'Somerton Park'],
  },
  'southern coastal': {
    intro: '{suburb} works best with a route plan that covers storage, beachside access, and the final carry path.',
    logistics: ['storage stops', 'beachside access', 'carry distance'],
    nearby: ['Noarlunga', 'Christies Beach', 'Seaford'],
  },
  southern: {
    intro: '{suburb} moves often combine family homes, garages, and townhouse access that rewards tighter sequencing.',
    logistics: ['garage-heavy loads', 'driveway setup', 'split-level homes'],
    nearby: ['Marion', 'Reynella', 'Morphett Vale'],
  },
  northern: {
    intro: '{suburb} moves usually work best when access, parking, and the room order are mapped before the truck arrives.',
    logistics: ['driveway access', 'family inventory', 'street parking'],
    nearby: ['Salisbury', 'Elizabeth', 'Blakeview'],
  },
  'northern fringe': {
    intro: '{suburb} relocations often involve bigger homes, sheds, and broader inventory than an inner-city brief.',
    logistics: ['estate homes', 'garage loads', 'larger furniture'],
    nearby: ['Gawler', 'Blakeview', 'Munno Para'],
  },
  eastern: {
    intro: '{suburb} jobs often include heritage-style homes, apartments, and premium access that need careful sequencing.',
    logistics: ['heritage access', 'apartments', 'narrow streets'],
    nearby: ['Toorak Gardens', 'Norwood', 'Magill', 'Fullarton'],
  },
  'CBD fringe': {
    intro: '{suburb} sits close enough to the city that parking, timing, and mixed-use access can still change the quote.',
    logistics: ['city-edge parking', 'mixed-use access', 'timed loading'],
    nearby: ['Adelaide CBD', 'North Adelaide', 'West Terrace'],
  },
  'inner north': {
    intro: '{suburb} benefits from a move plan that respects character homes, tighter streets, and a stronger loading order.',
    logistics: ['character homes', 'compact streets', 'parking constraints'],
    nearby: ['Prospect', 'North Adelaide', 'Adelaide CBD'],
  },
  'inner south': {
    intro: '{suburb} moves often blend older homes, units, and tight access lanes where the sequence matters more than the distance.',
    logistics: ['older homes', 'units', 'tight lanes'],
    nearby: ['Hyde Park', 'Malvern', 'Unley', 'Goodwood'],
  },
  'north-adelaide': {
    intro: '{suburb} usually needs heritage-aware handling, careful parking, and a clear carry path through the property.',
    logistics: ['heritage homes', 'parking control', 'carry path'],
    nearby: ['Adelaide CBD', 'Walkerville', 'Medindie'],
  },
  'north-eastern': {
    intro: '{suburb} moves often involve family homes and easier truck positioning, but inventory can still be larger than it looks.',
    logistics: ['family homes', 'longer driveways', 'garage inventory'],
    nearby: ['Modbury', 'Paradise', 'Ridgehaven'],
  },
  'west-north': {
    intro: '{suburb} sits in a practical north-west corridor where access, mixed housing, and route timing still matter.',
    logistics: ['mixed housing', 'route timing', 'access notes'],
    nearby: ['Ferryden Park', 'Angle Park', 'Rosewater'],
  },
  western: {
    intro: '{suburb} moves often benefit from a clean loading plan because homes, units, and coastal-adjacent streets can vary block by block.',
    logistics: ['varied streets', 'homes and units', 'parking pressure'],
    nearby: ['Seaton', 'Findon', 'West Lakes'],
  },
  'south-west': {
    intro: '{suburb} is best handled with a move brief that captures both household inventory and any office or commercial element.',
    logistics: ['mixed commercial access', 'townhouses', 'household inventory'],
    nearby: ['Edwardstown', 'Plympton', 'Melrose Park'],
  },
  hills: {
    intro: '{suburb} moves usually need slope-aware access planning, extra care for bulky furniture, and tighter load sequencing.',
    logistics: ['slopes', 'long driveways', 'heavy furniture'],
    nearby: ['Blackwood', 'Belair', 'Coromandel Valley'],
  },
  'eastern hills': {
    intro: '{suburb} combines eastern-suburb access with slope and driveway constraints that can change the move duration.',
    logistics: ['slope access', 'driveways', 'larger items'],
    nearby: ['Athelstone', 'Magill', 'Burnside'],
  },
  'inner east': {
    intro: '{suburb} typically suits a premium, access-aware move plan where inventory and street position both matter.',
    logistics: ['compact streets', 'premium homes', 'short carries'],
    nearby: ['Norwood', 'Fullarton', 'Stepney'],
  },
};

const faqPools = {
  CBD: [
    {
      question: 'How do CBD lift bookings affect move timing?',
      answer:
        'CBD jobs are usually timed around service-lift windows, loading access, and any required concierge coordination so the crew can work inside the building rules.',
    },
    {
      question: 'Can you handle office and apartment moves in the same CBD corridor?',
      answer:
        'Yes. CBD routes often mix apartments and offices, so the plan is built around the access type at each stop rather than treating the suburb as a generic move.',
    },
    {
      question: 'What should I confirm before a city move?',
      answer:
        'Confirm the lift booking, loading zone, entry instructions, and any time restrictions before the day so the schedule reflects the actual site access.',
    },
  ],
  coastal: [
    {
      question: 'Why do coastal suburbs need a different moving brief?',
      answer:
        'Coastal suburbs often involve parking pressure, shared entries, and more fragile handling conditions, so the move is planned around access and protection first.',
    },
    {
      question: 'Do you help with apartment and townhouse moves near the beach?',
      answer:
        'Yes. Coastal apartment and townhouse jobs are a fit when the brief includes entry points, lift access, and any long carry that could affect labour time.',
    },
    {
      question: 'Should I mention weather exposure on a coastal move?',
      answer:
        'Yes. Salt air, wind, and exposed loading can influence wrapping and staging, so it helps to mention those conditions when requesting a quote.',
    },
  ],
  'southern coastal': [
    {
      question: 'What makes southern coastal routes different from inland suburbs?',
      answer:
        'Southern coastal routes can involve longer corridor timing, storage stops, and beachside access points that affect the order of the day.',
    },
    {
      question: 'Can storage be included on the same southern coastal run?',
      answer:
        'Yes. If the route passes through storage or includes a short-term hold, the sequence can be built into the move brief from the start.',
    },
    {
      question: 'What should I tell you about access near the coast?',
      answer:
        'Tell us about parking, stairs, lift use, and carry distance so the job can be matched to the right labour and vehicle setup.',
    },
  ],
  southern: [
    {
      question: 'How do you plan family-home moves in southern Adelaide?',
      answer:
        'Southern Adelaide family-home moves are usually scoped around garages, larger furniture, and driveway setup so the load can be sequenced efficiently.',
    },
    {
      question: 'Are townhouse and split-level moves common in the south?',
      answer:
        'Yes. Those moves need clear item ordering and access notes because stairs, split levels, and mixed rooms can change the labour profile quickly.',
    },
    {
      question: 'Can packing be added to a southern Adelaide quote?',
      answer:
        'Yes. Packing is often added when the move has fragile items, mixed room contents, or a tighter delivery schedule that benefits from more preparation.',
    },
  ],
  northern: [
    {
      question: 'What should I include in a northern Adelaide move brief?',
      answer:
        'Include driveway access, street parking, garage items, and whether the property is a family home, unit, or estate-style build so the plan is realistic.',
    },
    {
      question: 'Do northern suburbs usually need bigger trucks or more labour?',
      answer:
        'Sometimes. Larger homes, garages, and estate layouts can increase load size, so the number of movers and the truck setup depend on the inventory.',
    },
    {
      question: 'Can you help with storage-linked northern moves?',
      answer:
        'Yes. Storage-linked moves are common in the north and are easier to handle when the pickup, storage stop, and final delivery are all mapped upfront.',
    },
  ],
  'northern fringe': [
    {
      question: 'Why do fringe northern suburbs need extra planning?',
      answer:
        'Fringe northern suburbs often combine larger homes, sheds, and broader loads, so the quote should reflect the full inventory and access path.',
    },
    {
      question: 'Can the route include Gawler or other outer-north stops?',
      answer:
        'Yes. Outer-north routes can be planned as a broader corridor move if the pickup, any storage stop, and the delivery order are known early.',
    },
    {
      question: 'What information helps most for a fringe suburb quote?',
      answer:
        'Share item volume, driveway width, distance to the truck, and whether any bulky furniture or shed items need extra handling.',
    },
  ],
  eastern: [
    {
      question: 'What is the main risk in eastern Adelaide moves?',
      answer:
        'Eastern moves often hinge on access detail such as heritage entries, narrow streets, and apartment coordination rather than travel distance.',
    },
    {
      question: 'Do eastern suburbs usually suit premium handling?',
      answer:
        'Yes. Many eastern jobs include better-finished homes and tighter stair or corridor handling, so the move brief should reflect that care level.',
    },
    {
      question: 'Should I mention large furniture for eastern suburbs?',
      answer:
        'Yes. Large furniture, fragile pieces, and tight internal routes can change the labour and protection plan more than the postcode itself.',
    },
  ],
  'CBD fringe': [
    {
      question: 'How is CBD-fringe access different from the city centre?',
      answer:
        'CBD-fringe jobs can still have parking limits, mixed-use entries, and time windows that need to be confirmed even when the route is not fully central.',
    },
    {
      question: 'Do fringe routes often link to offices or apartments?',
      answer:
        'Yes. Fringe routes frequently combine apartments, smaller commercial spaces, and residential streets, so the page is built around mixed access conditions.',
    },
    {
      question: 'Can I use a CBD-fringe page for a staged move?',
      answer:
        'Yes. It works well when the brief needs partial delivery, an office element, or a city-edge quote that depends on access and timing.',
    },
  ],
  'inner north': [
    {
      question: 'Why do inner-north suburbs need compact-street planning?',
      answer:
        'Inner-north streets can be narrow, parking-sensitive, and character-home heavy, so the crew benefits from a clearer loading order and timing note.',
    },
    {
      question: 'Are terraces and apartments both common in the inner north?',
      answer:
        'Yes. Mixed housing is common, which is why the suburb brief should include stairs, corridor widths, and any larger furniture items early.',
    },
    {
      question: 'Can inner-north moves link back to the Adelaide hub?',
      answer:
        'Yes. Inner-north pages should still connect to the broader Adelaide removals hub and the supporting planning guides for better route coverage.',
    },
  ],
  'inner south': [
    {
      question: 'What should be checked for inner-south access?',
      answer:
        'Check stairs, lane width, parking pressure, and whether the property is a villa, townhouse, or older home before the move date.',
    },
    {
      question: 'Do inner-south jobs often include smaller access points?',
      answer:
        'Yes. Inner-south moves frequently need more careful sequencing because the distance to the truck can matter almost as much as the suburb itself.',
    },
    {
      question: 'Is packing useful for inner-south home moves?',
      answer:
        'Often yes. Packing can reduce damage risk and help the team move through tight access points more cleanly on the day.',
    },
  ],
  'north-adelaide': [
    {
      question: 'What should I confirm for North Adelaide heritage moves?',
      answer:
        'Confirm parking control, entry width, and the carry path so heritage properties can be moved without delays or avoidable handling issues.',
    },
    {
      question: 'Do North Adelaide jobs suit careful premium handling?',
      answer:
        'Yes. The area often needs a more deliberate plan because the properties, streets, and parking conditions reward precise sequencing.',
    },
    {
      question: 'Can North Adelaide quotes include nearby city routes?',
      answer:
        'Yes. North Adelaide can be quoted with CBD or fringe routes when the move includes city access, apartments, or office-adjacent stops.',
    },
  ],
  'north-eastern': [
    {
      question: 'What do north-eastern suburbs need most from a move brief?',
      answer:
        'They usually need driveway access, garage inventory, and family-home item counts so the truck and labour plan are aligned before booking.',
    },
    {
      question: 'Are storage and family-home moves both common in the north-east?',
      answer:
        'Yes. North-eastern suburbs often mix storage stops, family homes, and larger furniture, which makes the route plan more important than a generic quote.',
    },
    {
      question: 'Should I mention driveway length in the north-east?',
      answer:
        'Yes. Longer driveways can change carry time and labour, so they are worth mentioning whenever you request a north-eastern suburb quote.',
    },
  ],
  'west-north': [
    {
      question: 'What stands out about west-north move planning?',
      answer:
        'West-north routes often combine residential streets with mixed-use or corridor traffic, so timing and access notes help keep the quote accurate.',
    },
    {
      question: 'Do west-north suburbs need parking checks?',
      answer:
        'Usually yes. Parking can be the main variable because many west-north suburbs mix homes, light industrial areas, and broader street layouts.',
    },
    {
      question: 'Can I use the west-north cluster for a broader northern job?',
      answer:
        'Yes. It works as a planning cluster when the route touches multiple nearby suburbs and the access profile is similar across the stops.',
    },
  ],
  western: [
    {
      question: 'Why do western suburbs need a separate access cluster?',
      answer:
        'Western suburbs often combine homes, units, and coastal-adjacent streets, so the job can change quickly depending on the exact street and frontage.',
    },
    {
      question: 'Do western pages support both family homes and apartments?',
      answer:
        'Yes. The western cluster is designed to cover both household and apartment-style access so the content stays relevant to the actual move.',
    },
    {
      question: 'Can I link western suburb pages back to Adelaide removals?',
      answer:
        'Yes. Western pages should still route back to the Adelaide removals hub, sibling suburbs, and the matching planning guides.',
    },
  ],
  'south-west': [
    {
      question: 'What should be captured for a south-west Adelaide move?',
      answer:
        'Capture whether the job is residential, commercial, or mixed-use, because the south-west corridor often blends those move types.',
    },
    {
      question: 'Do Plympton and Edwardstown style jobs need special planning?',
      answer:
        'Yes. South-west jobs can shift from homes to offices or mixed-use properties, so the quote should reflect the whole access profile.',
    },
    {
      question: 'Can the south-west cluster support office relocations?',
      answer:
        'Yes. The cluster is useful when the route includes office prep, mixed inventory, or a local commercial component that affects timing.',
    },
  ],
  hills: [
    {
      question: 'Why do hills suburbs need slope-aware planning?',
      answer:
        'Hills suburbs often involve driveways, slopes, and longer carries, so the move is planned around access and item handling rather than distance alone.',
    },
    {
      question: 'Should I mention heavy furniture for hills suburbs?',
      answer:
        'Yes. Heavy furniture and awkward access can change the labour requirements significantly on hills moves.',
    },
    {
      question: 'Can hills pages link to packing and damage-prevention guides?',
      answer:
        'Yes. Hills routes benefit from support guides that cover wrapping, loading order, and how to reduce risk on steep access.',
    },
  ],
  'eastern hills': [
    {
      question: 'How are eastern-hills moves different from flat eastern suburbs?',
      answer:
        'Eastern-hills moves add slope, driveway, and carry-distance variables, so the quote needs more access detail than a standard eastern route.',
    },
    {
      question: 'Do I need to mention larger furniture for the hills?',
      answer:
        'Yes. Larger pieces can be harder to manage on sloped or angled access, so they should be listed up front.',
    },
    {
      question: 'Can eastern-hills moves still link into the Adelaide hub?',
      answer:
        'Yes. They should still flow back into the Adelaide hub and the planning guides for suburb-to-suburb discoverability.',
    },
  ],
  'inner east': [
    {
      question: 'What should be included for an inner-east quote?',
      answer:
        'Include parking, carry distance, item fragility, and any premium-handling concerns so the brief reflects the actual job size.',
    },
    {
      question: 'Do inner-east moves often need careful furniture placement?',
      answer:
        'Yes. Inner-east moves usually benefit from more deliberate placement because homes, units, and street access can be tighter.',
    },
    {
      question: 'Can inner-east pages support related guide links?',
      answer:
        'Yes. They should link to planning and packing guides that help convert the suburb visit into a booking-ready enquiry.',
    },
  ],
};

const seoV5GuideProfiles = {
  'moving-cost-adelaide-2026': {
    title: 'Moving Cost Adelaide 2026',
    topic: 'moving cost Adelaide 2026',
    primaryKeyword: 'moving cost Adelaide 2026',
    searchIntent: 'pricing education before requesting a removalist quote',
    uniqueAngle: 'explains the quote factors that change the final scope without inventing fixed public prices',
  },
  'how-to-choose-removalists-adelaide': {
    title: 'How to Choose Removalists Adelaide',
    topic: 'choosing Adelaide removalists',
    primaryKeyword: 'how to choose removalists Adelaide',
    searchIntent: 'comparison research before selecting a removalist',
    uniqueAngle: 'focuses on access review, inventory clarity, written scope, and practical moving requirements',
  },
  'fixed-price-vs-hourly-removalists-adelaide': {
    title: 'Planning Adelaide moving costs Removalists Adelaide',
    topic: 'fixed quote versus hourly removalists',
    primaryKeyword: 'moving cost planning removalists Adelaide',
    searchIntent: 'quote model comparison',
    uniqueAngle: 'compares pricing risk when traffic, lifts, stairs, parking, or extra inventory change the day',
  },
  'apartment-moving-checklist-adelaide': {
    title: 'Apartment Moving Checklist Adelaide',
    topic: 'apartment moving checklist',
    primaryKeyword: 'apartment moving checklist Adelaide',
    searchIntent: 'apartment move preparation',
    uniqueAngle: 'turns lift bookings, loading zones, strata rules, and corridor protection into a moving checklist',
  },
  'packing-fragile-items-adelaide': {
    title: 'Packing Fragile Items Adelaide',
    topic: 'packing fragile items',
    primaryKeyword: 'packing fragile items Adelaide',
    searchIntent: 'fragile packing preparation',
    uniqueAngle: 'separates fragile item categories, wrapping needs, carton quality, and load-order risks',
  },
  'last-minute-moving-adelaide': {
    title: 'Last Minute Moving Adelaide',
    topic: 'last minute moving',
    primaryKeyword: 'last minute moving Adelaide',
    searchIntent: 'urgent moving preparation',
    uniqueAngle: 'keeps short-notice bookings factual by tying availability to route, access, inventory, and crew schedule',
  },
  'removalist-quote-checklist-adelaide': {
    title: 'Removalist Quote Checklist Adelaide',
    topic: 'removalist quote checklist',
    primaryKeyword: 'removalist quote checklist Adelaide',
    searchIntent: 'quote request preparation',
    uniqueAngle: 'lists the exact route, access, inventory, timing, and packing details that improve quote accuracy',
  },
};

const guideTopics = [
  ['moving-checklist-adelaide', 'Moving checklist Adelaide', 'moving checklist', 'article'],
  ['removalist-cost-adelaide', 'Removalist cost Adelaide', 'cost guide', 'article'],
  ['how-to-get-accurate-removalist-quotes-adelaide', 'How to Get Accurate Removalist Quotes Adelaide', 'accurate moving quotes', 'article'],
  ['cheap-vs-fixed-price-removalists-adelaide', 'Affordable moving costs Removalists Adelaide', 'affordable moving costs removals', 'article'],
  ['apartment-moving-tips-adelaide', 'Apartment moving tips Adelaide', 'apartment moves', 'article'],
  ['office-relocation-preparation-adelaide', 'Office relocation preparation Adelaide', 'office preparation', 'article'],
  ['packing-tips-adelaide', 'Packing tips Adelaide', 'packing tips', 'article'],
  ['booking-timing-guide-adelaide', 'Booking timing guide Adelaide', 'booking timing', 'article'],
  ['suburb-move-preparation-adelaide', 'Suburb move preparation Adelaide', 'suburb move prep', 'article'],
  ['removalist-cost-breakdown-adelaide', 'Removalist cost breakdown Adelaide', 'cost breakdown', 'article'],
  ['how-much-do-movers-cost-adelaide', 'How much do movers cost Adelaide', 'mover pricing', 'article'],
  ['cheap-vs-professional-removalists-adelaide', 'Cheap vs professional removalists Adelaide', 'value comparison', 'article'],
  ['hourly-vs-fixed-price-movers-adelaide', 'Moving cost planning movers Adelaide', 'pricing models', 'article'],
  ['moving-house-checklist-adelaide', 'Moving house checklist Adelaide', 'house checklist', 'article'],
  ['last-minute-movers-adelaide-guide', 'Last minute movers Adelaide guide', 'urgent moves', 'article'],
  ['moving-with-stairs-adelaide', 'Moving with stairs Adelaide', 'stairs access', 'article'],
  ['office-relocation-checklist-adelaide-guide', 'Office relocation checklist Adelaide guide', 'office checklist', 'article'],
  ['apartment-loading-zone-guide-adelaide', 'Apartment loading zone guide Adelaide', 'apartment loading zones', 'article'],
  ['furniture-protection-guide-adelaide', 'Furniture protection guide Adelaide', 'furniture protection', 'article'],
  ['packing-timeline-adelaide', 'Packing timeline Adelaide', 'packing timeline', 'article'],
  ['moving-heavy-items-adelaide-guide', 'Moving heavy items Adelaide guide', 'heavy item planning', 'article'],
  ['downsizing-move-adelaide', 'Downsizing move Adelaide', 'downsizing moves', 'article'],
  ['storage-unit-move-adelaide', 'Storage unit move Adelaide', 'storage unit moves', 'article'],
  ['moving-with-kids-adelaide', 'Moving with kids Adelaide', 'family move planning', 'article'],
  ['moving-fragile-items-adelaide', 'Moving fragile items Adelaide', 'fragile item planning', 'article'],
  ['end-of-lease-moving-adelaide', 'End of lease moving Adelaide', 'end of lease moves', 'article'],
  ['settlement-day-moving-adelaide', 'Settlement day moving Adelaide', 'settlement day moves', 'article'],
  ['weekend-vs-weekday-moving-adelaide', 'Weekend vs weekday moving Adelaide', 'move timing comparison', 'article'],
  ['interstate-removal-checklist-adelaide-guide', 'Interstate removal checklist Adelaide guide', 'interstate checklist', 'article'],
  ['small-office-move-adelaide', 'Small office move Adelaide', 'small office moves', 'article'],
  ['coastal-suburb-moving-adelaide', 'Coastal suburb moving Adelaide', 'coastal suburb moves', 'article'],
  ['northern-suburbs-moving-adelaide', 'Northern suburbs moving Adelaide', 'northern suburb moves', 'article'],
  ['southern-suburbs-moving-adelaide', 'Southern suburbs moving Adelaide', 'southern suburb moves', 'article'],
  ...Object.entries(seoV5GuideProfiles).map(([slug, profile]) => [
    slug,
    profile.title,
    profile.topic,
    'article',
  ]),
  ...zqGuidePages.map(({ slug, title, topic, type = 'article', basePath = 'adelaide-moving-guides' }) => [
    slug,
    title,
    topic,
    type,
    basePath,
  ]),
];

const semrushQuoteFaqItems = [
  {
    question: 'How much do cheap removalists cost in Adelaide?',
    answer: `ZQ Removals' published rates start at ${movingRates.smallTruck} for the small truck (crew confirmed in your quote). Large-truck packages are ${movingRates.twoMenAndTruck} for 2 men and a truck, or ${movingRates.threeMenAndTruck} for 3 men and a truck. ${movingRates.travelCharge} Access, inventory, packing and timing can affect the work required.`,
  },
  {
    question: 'How do access and inventory affect moving costs?',
    answer: 'A moving quote can make budgeting clearer when your Adelaide move scope is accurate. Hourly pricing may suit a simple, flexible job, but time can change with access or delays. Compare inclusions, access assumptions, furniture handling, packing scope, and any stated exclusions before choosing.',
  },
  {
    question: 'What affects an Adelaide removalist quote?',
    answer: 'An Adelaide removalist quote is shaped by pickup and delivery addresses, property type, inventory volume, stairs, lifts, parking, carry distance, large or fragile furniture, packing support, route distance, and timing. Sharing a clear brief helps the quote reflect the work required.',
  },
  {
    question: 'Do removalists charge extra for stairs?',
    answer: 'Stairs can affect an Adelaide moving quote because they change carry time, handling effort, and the way heavier items are moved safely. Tell the removalist about stairs, lifts, parking distance, tight entries, and bulky furniture before a price is confirmed so the scope is clear.',
  },
  {
    question: 'How do I avoid surprise moving costs?',
    answer: 'Before approving an Adelaide quote, provide both addresses, room or item list, stairs and lift notes, parking and loading access, heavy furniture, packing needs, timing constraints, and any storage stop. Ask for the included scope and flag changes before move day rather than relying on assumptions.',
  },
];

const cheapRemovalistsFaqItems = semrushQuoteFaqItems.filter(
  ({ question }) => question !== 'How do access and inventory affect moving costs?',
);

const affordableRemovalistsFaqItems = [
  ...semrushQuoteFaqItems,
  {
    question: 'How much do removalists cost in Adelaide?',
    answer: `ZQ Removals publishes three packages. ${movingRates.summary} Home size, inventory, access and packing needs affect the time required.`,
  },
  {
    question: 'What is the cheapest way to move house in Adelaide?',
    answer: 'Packing boxes before move day, arranging close legal parking, dismantling suitable furniture and providing an accurate inventory can reduce handling time and help keep an hourly move efficient.',
  },
  {
    question: 'Are cheap removalists reliable?',
    answer: 'Compare the stated labour rate, applicable travel or call-out charge, access assumptions, equipment and written inclusions. ZQ Removals publishes its current hourly rates and asks customers to confirm move-specific cover details before booking.',
  },
  {
    question: 'Do Adelaide removalists provide packing?',
    answer: 'Yes. Most professional Adelaide removalists offer full or partial packing services. ZQ Removals provides optional packing and unpacking support, utilizing heavy-duty materials, bubble wrap, and customized boxes to protect your items during transit.',
  },
];

const commercialPages = [
  {
    slug: 'cheap-removalists-adelaide',
    title: 'Cheap & Affordable Removalists Adelaide | ZQ Removals',
    description:
      `Plan an affordable Adelaide move. Compare ZQ crew rates and get practical tips to reduce moving time. ${movingRates.policyCompact}`,
    canonical: '/cheap-removalists-adelaide/',
    type: 'money',
    hero: 'Affordable pricing works best when access, inventory, and timing are scoped clearly before the truck is booked.',
    sections: [
      'Cheap does not need to mean careless. The best low-cost Adelaide move is one where the brief is precise enough to avoid rework, waiting time, and last-minute scope changes.',
      `ZQ Removals' published rates start at ${movingRates.smallTruck} for the small truck, with the crew confirmed in your quote. Large-truck packages are ${movingRates.twoMenAndTruck} for 2 men and a truck, or ${movingRates.threeMenAndTruck} for 3 men and a truck. ${movingRates.travelCharge}`,
    ],
    faq: cheapRemovalistsFaqItems,
  },
  {
    slug: 'affordable-removalists-adelaide',
    title: 'Affordable Removalists Adelaide | Moving Quote',
    description:
      'Affordable Removalists Adelaide with a Moving Quote and Local Adelaide support. Call 0433 819 989 for careful house, furniture, apartment, and office moves.',
    canonical: '/affordable-removalists-adelaide/',
    type: 'money',
    hero: 'Affordable moving should still feel organised, careful, and predictable. We scope Adelaide moves around access, inventory, timing, and handling so the quote is clear before move day.',
    sections: [
      'Affordable removalists Adelaide searches often come from people who want price control without taking a risk on careless operators. ZQ Removals keeps the premium service standard while building the quote around the details that can reduce waste.',
      'A detailed moving enquiry helps estimate the work involved: truck access, stairs, lifts, item list, packing, and timing windows all sit inside the quote conversation.',
    ],
    faq: affordableRemovalistsFaqItems,
  },
  {
    slug: 'removalist-cost-adelaide',
    title: 'Removalist Cost Adelaide | Moving Quote Guide | ZQ Removals',
    description:
      'Understand removalist cost in Adelaide, what affects your quote, and how moving can help understand applicable charges.',
    canonical: '/removalist-cost-adelaide/',
    type: 'money',
    hero: 'Removalist cost in Adelaide depends on the real move brief: access, inventory, truck size, labour, distance, packing, timing, and any heavy or fragile items.',
    sections: [
      'No useful Adelaide removalist cost page should pretend every move has the same price. A small unit with lift access, a family home with garage stock, and an office move with after-hours dock access all need different labour and timing assumptions.',
      'ZQ Removals uses detailed moving enquiries to reduce hourly surprises. The aim is to review the details first, then provide a clear quote that reflects the actual route and handling requirements.',
    ],
    faq: semrushQuoteFaqItems,
  },
  {
    slug: 'moving-quotes-adelaide',
    title: 'Moving Quotes Adelaide | Request a Quote | ZQ Removals',
    description:
      'Request a moving quote in Adelaide for house, furniture, office, apartment and same-day moves. Clear moving options from ZQ Removals.',
    canonical: '/moving-quotes-adelaide/',
    type: 'money',
    hero: 'A useful Adelaide moving quote starts with the details that change the job: route, inventory, access, timing, packing, and the level of furniture protection needed.',
    sections: [
      'Include both addresses, your furniture list, date and access details when requesting an Adelaide moving quote.',
      'ZQ Removals keeps the quote path simple: call for urgent bookings or send the form with pickup and delivery suburbs, property types, item list, preferred date, and any access notes.',
    ],
    faq: semrushQuoteFaqItems,
  },
  {
    slug: 'same-day-removalists-adelaide',
    title: 'Same Day Removalists Adelaide | Urgent & Emergency Movers',
    description:
      'Searching for same day removalists Adelaide? ZQ Removals provides urgent moving support for homes and apartments. Fast response subject to schedule availability.',
    canonical: '/same-day-removalists-adelaide/',
    type: 'money',
    hero: 'Need to move today? Call ZQ Removals with both suburbs, your key handover time and the largest items. We check truck and crew availability and access before confirming a booking.',
    sections: [
      'If settlement or a lift booking has changed, tell us when keys and loading access are available at both ends. Flag stairs, long carries and any item that needs special handling.',
      'Indicate what is packed and what must move today. If the whole inventory cannot move in the available window, tell us which items have priority when we review the scope.',
      'Same-day work depends on a truck and crew being free in your window. Tell us the earliest and latest times you can move, because a wider window gives more room when we check the schedule. Nothing is booked until we confirm it with you.',
      'We take enquiries 24 hours a day, 7 days a week, including weekends and after hours. Whether a same-day, weekend or after-hours job can go ahead depends on crew and truck availability, so it is subject to availability and confirmed with you on the call. Pricing for these jobs is quoted for your move, so ask when you call.',
      'Access decides how long the job takes. Give us the parking or loading zone at both addresses, any lift booking times, the number of stairs and the carry distance from the truck to the door.',
    ],
    processSteps: [
      {
        title: 'Before you call',
        copy: 'Have these details ready so the first call is short.',
        points: [
          'Pickup and delivery suburbs',
          'The latest time you can move today',
          'The largest and heaviest items',
          'What is packed and what is not',
        ],
      },
      {
        title: 'On the call',
        copy: 'We check crew and truck availability against your window, then go through the access and inventory.',
        points: [
          'Stairs, lifts and parking at both ends',
          'Items that need special handling',
          'Which items must move today if time is short',
        ],
      },
      {
        title: 'Before the booking is confirmed',
        copy: 'Same-day bookings stay subject to availability. A booking is confirmed only after the schedule and access have been checked.',
        points: [
          'Crew and truck confirmed with you',
          'Access at both addresses checked',
          'Use the quote form instead if the move can wait',
        ],
      },
    ],
    faq: [
      {
        question: 'My mover cancelled. Can you help today?',
        answer:
          'Call with the pickup and delivery suburbs, your largest items, the stairs or loading access at both addresses, and the latest time you need to move. Have photos of bulky items or tricky access ready if you can. Availability depends on our current schedule. We confirm only after checking the inventory, access, truck and crew availability.',
      },
      {
        question: 'What is the fastest way to get a same-day quote?',
        answer:
          'Call us directly or submit your move brief with full details including pickup and delivery suburbs, property types, and a list of any heavy or bulky items.',
      },
      {
        question: 'What information do you need for an urgent moving quote?',
        answer:
          'Pickup and delivery suburbs, property types, the latest time you can move, stairs or lifts at each end, parking or loading access, and a list of the largest items. Tell us what is already packed.',
      },
      {
        question: 'Is a truck and crew available today?',
        answer:
          'It depends on the day. Call 0433 819 989 to check current crew availability. Same-day bookings stay subject to availability, and the truck and crew are confirmed only after your access and inventory have been checked.',
      },
      {
        question: 'Do I need a full furniture inventory for a same-day move?',
        answer:
          'A short list is enough to start: beds, sofas, wardrobes, whitegoods, tables and any heavy or fragile items, plus a rough count of boxes. Heavy items that were not mentioned on the call can delay the move.',
      },
      {
        question: 'What should I prepare before I call?',
        answer:
          'Write down both addresses, the access at each end and your largest items. Pack and label loose items if you can, and decide which items must move today in case the whole load does not fit the window.',
      },
    ],
  },
  {
    slug: 'last-minute-removalists-adelaide',
    title: 'Last Minute Removalists Adelaide',
    description:
      'Last-minute Adelaide removalists for short-notice bookings that still need a stable plan, careful handling, and direct communication.',
    canonical: '/last-minute-removalists-adelaide/',
    type: 'money',
    hero: 'Last-minute bookings still need a proper plan. The quickest way to move well is to supply access, inventory, and timing details early.',
    sections: [
      'Last-minute work often means the booking window is small, so the quoting process has to be efficient and factual.',
      'This page helps short-notice customers understand what details are needed for a fast, sensible quote path.',
    ],
    faq: [
      {
        question: 'Do last-minute removalists cost more?',
        answer: 'Sometimes, depending on labour availability, timing, and the complexity of the route. Clear scoping reduces surprises.',
      },
      {
        question: 'What information do you need fastest?',
        answer: 'The addresses, move date, inventory type, access notes, and whether you need packing or heavy-item handling.',
      },
    ],
  },
  {
    slug: 'apartment-removalists-adelaide',
    title: 'Apartment Removalists Adelaide | Unit & High-Rise Moving',
    description:
      'Apartment removalists Adelaide for units, towers and townhouses. Lift bookings, loading zones, careful furniture handling and moving quotes.',
    canonical: '/apartment-removalists-adelaide/',
    type: 'money',
    hero: 'Apartment removals in Adelaide require specialized planning for service lift bookings, loading zone access, and shared corridor sequencing.',
    sections: [
      'If your service lift is booked from 9 to 11 am, check whether the loading bay is available for the same two hours. Ask the building manager about vehicle height limits, who opens the bay and whether lift protection is required. Send the confirmed times and access details for both buildings with your quote request.',
      'We plan for the specific logistics of high-rise and unit living, including stair carries and long corridors, ensuring your furniture is protected and shared spaces are respected.',
      `Smaller apartment moves may suit the small-truck package, which starts at ${movingRates.smallTruck} with the crew confirmed in your quote. Larger loads can use a large truck at ${movingRates.twoMenAndTruck} for 2 movers or ${movingRates.threeMenAndTruck} for 3 movers. ${movingRates.travelCharge}`,
    ],
    faq: [
      {
        question: 'How do I book a lift for my apartment move?',
        answer:
          'Contact your building manager or strata company as early as possible to reserve a dedicated time slot for the service lift, as these are often booked weeks in advance.',
      },
      {
        question: 'Do you handle moves in North Adelaide and Norwood apartments?',
        answer:
          'Yes. We are highly experienced with the specific access challenges of Adelaide’s inner-east and northern apartment clusters, including narrow entries and stairwells.',
      },
    ],
  },
  {
    slug: 'office-relocation-adelaide',
    title: 'Office Relocation Adelaide',
    description:
      'Office relocation services in Adelaide for businesses that need downtime control, access planning, and a staged reset.',
    canonical: '/office-relocation-adelaide/',
    type: 'money',
    hero: 'Office relocations work best when desk reset, IT equipment, dock access, and staff communication are scoped together.',
    sections: [
      'Office moves require more than a truck. They need an operational brief that covers downtime, restart order, and access to the building at both ends.',
      'For an office relocation, include the workstation and furniture list, building access windows and delivery order.',
    ],
    faq: [
      {
        question: 'What matters most in an office relocation?',
        answer: 'Downtime, access, IT handling, and a clear reset order for staff and equipment.',
      },
      {
        question: 'Can office moves be staged after hours?',
        answer: 'Often yes, subject to building access and timing constraints.',
      },
    ],
  },
  {
    slug: 'storage-friendly-removals-adelaide',
    title: 'Storage Friendly Removals Adelaide',
    description:
      'Storage-friendly Adelaide removals for moves that include a storage stop, staged delivery, or a split handover plan.',
    canonical: '/storage-friendly-removals-adelaide/',
    type: 'money',
    hero: 'Storage-friendly moves need an order of operations that handles pickup, storage, and delivery without double handling.',
    sections: [
      'Storage-friendly removals are valuable for renovations, settlement gaps, downsizing, and interstate handovers that need staging.',
      'The page supports searchers who are planning a split move and need a clearer route to storage-aware quoting.',
    ],
    faq: [
      {
        question: 'Can storage be part of the same move?',
        answer: 'Yes. The route can be scoped as pickup, storage stop, and final delivery when that is the most practical plan.',
      },
      {
        question: 'What makes storage moves more complex?',
        answer: 'Extra handling, longer timing windows, and the need to sequence the load so it can be delivered in stages.',
      },
    ],
  },
  {
    slug: 'urgent-movers-adelaide',
    title: 'Urgent Movers Adelaide',
    description:
      'Urgent movers in Adelaide for fast-response relocations. Professional handling, clear hourly pricing, and experienced crews for short-notice moves.',
    canonical: '/urgent-movers-adelaide/',
    type: 'money',
    hero: 'Urgent moves need a fast but disciplined response. We plan the route and access first to ensure a smooth, safe relocation on short notice.',
    sections: [
      'Urgent moving requirements usually come from settlement changes or unexpected property issues. The best way to move quickly is to supply a clear inventory and access brief early.',
      'This page connects high-urgency searchers with a premium-standard Adelaide removalist team that prioritises clear communication and reliable move-day timing.',
    ],
    faq: [
      {
        question: 'How quickly can urgent movers start?',
        answer: 'Depending on availability and the move brief, we can often respond within 24-48 hours. Provide your addresses and inventory early for the fastest confirmation.',
      },
      {
        question: 'What do urgent movers need to know first?',
        answer: 'We need the pickup and delivery addresses, property types (e.g., apartment vs house), and a summary of larger furniture items to allocate the right crew.',
      },
    ],
  },
  {
    slug: 'last-minute-movers-adelaide',
    title: 'Last Minute Movers Adelaide',
    description:
      'Last-minute movers in Adelaide for immediate relocation needs. Get a moving quote and a professional plan for your short-notice Adelaide move.',
    canonical: '/last-minute-movers-adelaide/',
    type: 'money',
    hero: 'Last-minute move planning starts with access and inventory. We provide clear pricing and a stable plan even when the booking window is tight.',
    sections: [
      'Moving at the last minute often feels chaotic, but the operational plan stays the same: protect the furniture, sequence the load, and plan the route.',
      'We support Adelaide customers who need a professional standard and careful handling on short notice, avoiding the risks of rushed or unvetted operators.',
    ],
    faq: [
      {
        question: 'Can you handle last-minute apartment moves?',
        answer: 'Yes, provided the building lift and loading dock windows are confirmed. Coordination with building management is essential for short-notice city moves.',
      },
      {
        question: 'Are last-minute move quotes fixed?',
        answer: `Quotes use your inventory and access details to estimate moving time. Published rates are charged per 30 minutes. ${movingRates.policyFull}`,
      },
    ],
  },
  {
    slug: 'fixed-price-removalists-adelaide',
    title: 'Moving Removalists Adelaide | Manual Review | ZQ Removals',
    description:
      'Searching for hourly pricing removalists Adelaide? ZQ Removals offers manual quote review and upfront pricing for house, office, apartment, bulky item, and interstate moves before moving day.',
    canonical: '/fixed-price-removalists-adelaide/',
    type: 'money',
    hero: 'Moving uses published time-based rates. We manually review the brief and give you a price before moving day, so you understand the scope and applicable charges.',
    sections: [
      'Hourly billing can create financial anxiety when traffic, parking, stairs, or lift delays make the move run longer than expected. An hourly rate gives the customer a clear number before moving day while total cost depends on the moving time and applicable charges.',
      'ZQ Removals manually reviews every brief so the quote reflects the inventory, access path, packing scope, and timing rather than a quick assumption. That is how we avoid hourly slow-walking and hidden moving-day surprises.',
      'This approach suits house, apartment, office, bulky item, and interstate moving when the customer wants a calm, professional move with the scope discussed before booking.',
    ],
    processSteps: [
      {
        title: 'Review the move brief',
        copy: 'Confirm the addresses, property types, access notes, parking, inventory, timing, and any heavy or fragile items before the quote is approved.',
        points: ['Manual quote review before booking', 'Access and inventory checked together', 'No guesswork around scope'],
      },
      {
        title: 'Set the hourly pricing',
        copy: 'Build the quote from the real move details so the scope and applicable charges can be discussed before booking.',
        points: ['Hourly pricing before moving day', 'Transparent inclusions confirmed', 'Clear moving requirements'],
      },
      {
        title: 'Move with certainty',
        copy: 'On the day, the crew follows the agreed plan, protects the furniture, and places items calmly without hidden moving-day surprises.',
        points: ['Careful handling maintained', 'Move-day surprises reduced', 'Professional handover completed'],
      },
    ],
    faq: [
      {
        question: 'How do you calculate an hourly rate?',
        answer:
          'We review your pickup and drop-off suburbs, property types, access details (like stairs or lifts), and your inventory to calculate the total work required.',
      },
      {
        question: 'Are there any hidden fees in your moving quote?',
        answer:
          'The quote should list the included travel, fuel, equipment, access assumptions, and any owner-confirmed insurance details. As long as the inventory and access match the brief, the agreed scope stays clear and applicable charges can be discussed.',
      },
      {
        question: 'Why can moving removals suit Adelaide moves?',
        answer:
          'Transparent pricing helps when traffic, parking, stairs, lifts, or loading windows could otherwise turn an hourly estimate into a moving target.',
      },
      {
        question: 'What details do you need for a moving quote?',
        answer:
          'Pickup and delivery suburbs, property type, access notes, item list, date, packing needs, and any heavy or fragile items.',
      },
      {
        question: 'What does manual quote review mean?',
        answer:
          'Manual quote review means the job is checked by a person before the price is set, so access, inventory, timing, and handling needs are actually considered.',
      },
    ],
  },
  {
    slug: 'budget-removalists-adelaide',
    title: 'Budget Removalists Adelaide | Efficient Planning | ZQ Removals',
    description:
      'Budget removalists Adelaide for customers who want to reduce moving time through preparation, access planning and a clear inventory before booking.',
    canonical: '/budget-removalists-adelaide/',
    type: 'money',
    hero: 'Budget removalists should still protect the furniture, communicate clearly, and quote from a proper move brief rather than a vague low headline rate.',
    sections: [
      'Budget-conscious Adelaide moves work best when unnecessary uncertainty is removed. That means listing the main furniture, explaining access, noting stairs or lifts, and flagging anything heavy or fragile before the quote is approved.',
      'Most savings on an hourly move come from preparation: packed and labelled boxes, dismantled furniture, a clear path to the truck and parking arranged close to the door. Current ZQ rates are listed on the cheap removalists page.',
    ],
    faq: [
      { question: 'Are budget removalists lower quality?', answer: 'They should not be. A budget-friendly move should come from efficient scoping, not poor handling or unclear inclusions.' },
      { question: 'Can I get a budget quote for a house move?', answer: 'Yes. Send the room count, large furniture list, access notes, and date so the team can estimate the crew and time required.' },
      { question: 'What makes budget moving more expensive?', answer: 'Unlisted heavy items, stairs, long carries, poor parking, extra packing, after-hours timing, and unclear inventory can increase the work required.' },
      { question: 'Do budget removalists move apartments?', answer: 'Yes, provided lift bookings, loading zones, stairs, and corridor access are included in the quote brief.' },
      { question: 'How do I avoid surprise costs?', answer: 'Confirm the hourly rate, minimum charge, access, inventory, packing and timing details before booking.' },
    ],
  },
  {
    slug: 'cheap-vs-fixed-price-removalists-adelaide',
    title: 'Affordable moving costs Movers Adelaide | Value Comparison',
    description:
      'Compare cheap removalists Adelaide vs moving movers. Learn why the cheapest hourly rate can become expensive and how to find the best value for your move.',
    canonical: '/cheap-vs-fixed-price-removalists-adelaide/',
    type: 'money',
    hero: 'Choosing between a cheap hourly rate and a moving quote? Understand the hidden costs of "budget" movers and how to ensure your move stays on budget.',
    sections: [
      'A low hourly rate often masks the true cost of an Adelaide move. If a team lacks experience or equipment, a "cheap" job can take twice as long, ending up more expensive than a professional moving quote.',
      'ZQ Removals positions itself as the Adelaide removalist. By planning the move properly and discussing the moving details, we help you understand the work and charges.',
    ],
    faq: [
      {
        question: 'Why is moving better than cheap hourly rates?',
        answer:
          'A detailed quote should account for crew pace, traffic, access, and the supplied move brief before booking.',
      },
      {
        question: 'What are the hidden costs of cheap movers?',
        answer:
          'Common hidden costs include depot-to-depot travel fees, fuel surcharges, stairs fees, unclear cover wording, and unlisted access conditions.',
      },
    ],
  },
  {
    slug: 'movers-and-packers-adelaide',
    title: 'Movers and Packers Adelaide | Packing & Moving',
    description: 'Movers and packers Adelaide for professional home packing, unpacking, and moving services. Get a moving quote with verified local packing crews.',
    canonical: '/movers-and-packers-adelaide/',
    type: 'money',
    hero: 'Packing and moving should be handled together for maximum safety. We offer full packing, unpacking, materials supply, and moving transport in Adelaide.',
    sections: [
      'Hiring movers and packers in Adelaide simplifies your relocation by placing the loading, packing, and transit under a single coordinated team. ZQ Removals uses trained local crews who handle fragile glass, kitchenware, heavy books, and clothing with systematic care.',
      'Our moving packing and moving plans cover high-quality moving boxes, bubble wrap, tape, and protective blankets. The plan is scoped before move day so you know exactly how many boxes, packers, and hours are allocated to your budget.',
    ],
    faq: [
      {
        question: 'Do you provide the packing boxes and materials?',
        answer: 'Yes. Our movers and packers service includes all required heavy-duty boxes, bubble wrap, wrapping paper, and tape. We bring everything needed to protect your items.'
      },
      {
        question: 'Can I pack some items myself and have ZQ Removals pack the rest?',
        answer: 'Yes, absolutely. We can provide a split packing plan where you handle non-fragile items and our professional packers handle the kitchenware, artwork, and electronics.'
      }
    ]
  },
  {
    slug: 'small-removals-adelaide',
    title: 'Small Removals Adelaide | Single Item Movers',
    description: 'Small removals Adelaide for apartments, study rooms, single heavy items, and small loads. Safe handling, access planning, and transparent hourly rates.',
    canonical: '/small-removals-adelaide/',
    type: 'money',
    hero: 'Small moves still deserve professional care. We provide small removals, studio apartment moves, and single-item transport in Adelaide with clear moving quote.',
    sections: [
      'Not every relocation needs a massive truck or a large crew. Small removals in Adelaide cover studio apartments, single room relocations, student moves, and large retail pick-ups like heavy couches or whitegoods.',
      'We treat small moves with the same level of route planning and inventory check as full houses. By reviewing access constraints, lift times, and parking zones upfront, we prevent delays and keep prices fair.',
    ],
    faq: [
      {
        question: 'Do you have a minimum charge for small moves?',
        answer: `We quote for the specific items and access conditions. ${movingRates.policyFull} If your move is individually assessed, ask for the charging basis in writing.`
      },
      {
        question: 'Can you move a single heavy item like a piano or double fridge?',
        answer: 'Single heavy or awkward items can be quoted after the weight, staircases and doorway dimensions are reviewed. Piano moves are assessed case by case and cannot be confirmed before photos and details have been reviewed.'
      }
    ]
  },
  {
    slug: 'removalists-adelaide-prices',
    title: 'Removalists Adelaide Prices | Truck Rates | ZQ Removals',
    description: `Compare Adelaide small truck ${movingRates.smallTruckInc} and large truck ${movingRates.twoMenAndTruckInc} or ${movingRates.threeMenAndTruckInc} per 30 min packages, inc GST. ${movingRates.policyCompact}`,
    canonical: '/removalists-adelaide-prices/',
    type: 'money',
    hero: `Compare current Adelaide removalist rates before booking. ${movingRates.policyFull} We confirm the crew package, access and route in writing.`,
    sections: [
      `ZQ Removals publishes three packages. ${movingRates.summary}`,
      'Furniture volume, stairs, lifts, parking, carry distance, packing and the route can change the crew and time required. We review those details before booking so the applicable charges are clear.',
    ],
    faq: [
      {
        question: 'What are the current ZQ Removals rates?',
        answer: movingRates.summary
      },
      {
        question: 'How do you calculate removalist prices in Adelaide?',
        answer: 'The selected crew package is charged in 30-minute increments. The final cost also depends on time, inventory, packing, travel distance, and access variables such as stairs, lifts or long carries.'
      }
    ]
  },
  ...zqServicePages,
];

const seoV5DefaultServiceLinks = [
  { href: '/removalists-adelaide/', label: 'Adelaide removalists hub' },
  { href: '/house-removals-adelaide/', label: 'house removals Adelaide' },
  { href: '/furniture-removalists-adelaide/', label: 'furniture removalists Adelaide' },
  { href: '/packing-services-adelaide/', label: 'packing services Adelaide' },
  { href: '/office-removals-adelaide/', label: 'office removals Adelaide' },
  { href: '/interstate-removals-adelaide/', label: 'interstate removals Adelaide' },
  { href: '/apartment-removalists-adelaide/', label: 'apartment removalists Adelaide' },
];

const seoV5DefaultSuburbLinks = [
  { href: '/removalists-adelaide-cbd/', label: 'Adelaide CBD removals' },
  { href: '/removalists-glenelg/', label: 'Glenelg removals' },
  { href: '/removalists-marion/', label: 'Marion removals' },
  { href: '/removalists-salisbury/', label: 'Salisbury removals' },
  { href: '/removalists-norwood/', label: 'Norwood removals' },
  { href: '/removalists-mawson-lakes/', label: 'Mawson Lakes removals' },
  { href: '/removalists-andrews-farm/', label: 'Andrews Farm removals' },
  { href: '/removalists-noarlunga/', label: 'Noarlunga removals' },
];

const seoV5DefaultGuideLinks = [
  { href: '/adelaide-moving-guides/moving-cost-adelaide-2026/', label: '2026 Adelaide moving cost guide' },
  { href: '/adelaide-moving-guides/removalist-quote-checklist-adelaide/', label: 'removalist quote checklist' },
  { href: '/adelaide-moving-guides/fixed-price-vs-hourly-removalists-adelaide/', label: 'moving cost planning guide' },
  { href: '/adelaide-moving-guides/how-to-choose-removalists-adelaide/', label: 'choosing Adelaide removalists' },
  { href: '/adelaide-moving-guides/apartment-moving-checklist-adelaide/', label: 'apartment moving checklist' },
  { href: '/adelaide-moving-guides/packing-fragile-items-adelaide/', label: 'packing fragile items' },
  { href: '/adelaide-moving-guides/last-minute-moving-adelaide/', label: 'last-minute moving guide' },
  { href: '/adelaide-moving-guides/interstate-moving-checklist-adelaide/', label: 'interstate moving checklist' },
];

const seoV5CommercialIntentProfiles = {
  'cheap-removalists-adelaide': {
    primaryKeyword: 'cheap removalists Adelaide',
    secondaryKeywords: ['low-cost Adelaide movers', 'cheap movers Adelaide', 'affordable removalists Adelaide'],
    searchIntent: 'risk-aware low-cost moving and hidden hourly trap comparison',
    uniqueAngle: 'cheap only works when access, inventory, travel, and inclusions are made clear before booking',
    conversionCTA: 'Get a risk-aware moving quote',
  },
  'affordable-removalists-adelaide': {
    primaryKeyword: 'affordable removalists Adelaide',
    secondaryKeywords: ['best value Adelaide movers', 'affordable movers Adelaide', 'budget removalists Adelaide'],
    searchIntent: 'best-value comparison with scope clarity',
    uniqueAngle: 'keeps price control tied to careful handling and clear written inclusions',
    conversionCTA: 'Compare a value-focused moving quote',
  },
  'removalist-cost-adelaide': {
    primaryKeyword: 'removalist cost Adelaide',
    secondaryKeywords: ['moving cost Adelaide', 'Adelaide removalist prices', 'removalist quote factors'],
    searchIntent: 'pricing factors and quote education',
    uniqueAngle: 'explains access, inventory, packing, timing, and labour variables without publishing fake universal prices',
    conversionCTA: 'Send the details that affect cost',
  },
  'moving-quotes-adelaide': {
    primaryKeyword: 'moving quotes Adelaide',
    secondaryKeywords: ['removalist quote Adelaide', 'moving quote', 'Adelaide movers quote'],
    searchIntent: 'lead capture and quote preparation',
    uniqueAngle: 'turns route, property type, access, inventory, and date into a complete quote brief',
    conversionCTA: 'Start the quote checklist',
  },
  'fixed-price-removalists-adelaide': {
    primaryKeyword: 'hourly pricing removalists Adelaide',
    secondaryKeywords: ['transparent removalist rates Adelaide', 'upfront moving quote Adelaide', 'hourly removalist rates Adelaide'],
    searchIntent: 'quote-first certainty and manual moving review',
    uniqueAngle: 'positions hourly pricing as manual scope review when traffic, stairs, lifts, parking, and item handling could change hourly cost',
    conversionCTA: 'Request a manual moving review',
  },
  'budget-removalists-adelaide': {
    primaryKeyword: 'budget removalists Adelaide',
    secondaryKeywords: ['budget movers Adelaide', 'value removalists Adelaide', 'small move removalists Adelaide'],
    searchIntent: 'controlled-spend and smaller move planning',
    uniqueAngle: 'keeps budget control grounded in inventory accuracy and access detail instead of rushed handling',
    conversionCTA: 'Plan a budget-aware moving quote',
  },
  'furniture-removalists-adelaide': {
    primaryKeyword: 'furniture removalists Adelaide',
    secondaryKeywords: ['furniture movers Adelaide', 'single item movers Adelaide', 'careful furniture removals'],
    searchIntent: 'item protection and handling',
    uniqueAngle: 'centres heavy, fragile, awkward, or high-finish items and their access path',
    conversionCTA: 'Request furniture handling advice',
  },
  'house-removals-adelaide': {
    primaryKeyword: 'house removals Adelaide',
    secondaryKeywords: ['house removalists Adelaide', 'home movers Adelaide', 'family home removals'],
    searchIntent: 'full home relocation',
    uniqueAngle: 'connects rooms, garage items, outdoor inventory, access, packing, and unload order into one plan',
    conversionCTA: 'Get a home-move quote',
  },
  'local-removals-adelaide': {
    primaryKeyword: 'local removals Adelaide',
    secondaryKeywords: ['local movers Adelaide', 'Adelaide metro removals', 'suburb to suburb removals'],
    searchIntent: 'Adelaide metro moving',
    uniqueAngle: 'focuses on suburb-to-suburb route fit, parking, access, and timing across the metro area',
    conversionCTA: 'Scope a local Adelaide move',
  },
  'interstate-removals-adelaide': {
    primaryKeyword: 'interstate removalists Adelaide',
    secondaryKeywords: ['interstate removals Adelaide', 'Adelaide interstate movers', 'long distance removals Adelaide'],
    searchIntent: 'route planning and long-distance logistics',
    uniqueAngle: 'ties packing, inventory, route timing, storage, and handover risks at both ends',
    conversionCTA: 'Plan the interstate route',
  },
  'same-day-removalists-adelaide': {
    primaryKeyword: 'same day removalists Adelaide',
    secondaryKeywords: ['urgent removalists Adelaide', 'short-notice movers Adelaide', 'last minute removalists Adelaide'],
    searchIntent: 'short-notice moves that depend on current crew availability',
    uniqueAngle: 'same-day work depends on a free truck and crew, so access and inventory are checked before a booking is confirmed',
    conversionCTA: 'Check same-day availability',
  },
  'office-removals-adelaide': {
    primaryKeyword: 'office removals Adelaide',
    secondaryKeywords: ['office relocation Adelaide', 'business movers Adelaide', 'commercial removals Adelaide'],
    searchIntent: 'commercial continuity and access planning',
    uniqueAngle: 'centres downtime control, dock or lift access, IT equipment, labelling, and restart order',
    conversionCTA: 'Scope an office relocation',
  },
  'packing-services-adelaide': {
    primaryKeyword: 'packing services Adelaide',
    secondaryKeywords: ['packing and unpacking Adelaide', 'fragile packing Adelaide', 'moving packing service'],
    searchIntent: 'fragile items and time-saving preparation',
    uniqueAngle: 'clarifies packing scope by fragile items, room count, carton quality, and move-day sequencing',
    conversionCTA: 'Add packing to the move brief',
  },
  ...zqServiceIntentProfiles,
};

function uniqueLinkItems(items = []) {
  const seen = new Set();
  const links = [];
  for (const item of items) {
    if (!item?.href || seen.has(item.href)) continue;
    seen.add(item.href);
    links.push(item);
  }
  return links;
}

function ensureLinkDepth(items, fallback, maxCount) {
  return uniqueLinkItems([...(items || []), ...fallback]).slice(0, maxCount);
}

export function getSeoV5IntentProfile(slug) {
  return seoV5CommercialIntentProfiles[slug] || seoV5GuideProfiles[slug] || zqGuideIntentProfiles[slug] || null;
}

function buildCommercialIntentProfile(page) {
  const base = seoV5CommercialIntentProfiles[page.slug] || {
    primaryKeyword: page.title,
    secondaryKeywords: [],
    searchIntent: 'Adelaide moving preparation',
    uniqueAngle: page.hero,
    conversionCTA: 'Get a moving quote',
  };
  const linkProfile = commercialLinkProfiles[page.slug] || {};

  return {
    ...base,
    relatedServices: ensureLinkDepth(linkProfile.services, seoV5DefaultServiceLinks, 6),
    relatedSuburbs: ensureLinkDepth(linkProfile.suburbs, seoV5DefaultSuburbLinks, 8),
    relatedGuides: ensureLinkDepth(linkProfile.guides, seoV5DefaultGuideLinks, 5),
    faqItems: page.faq || [],
  };
}

const guideLinkProfiles = {
  'moving-checklist-adelaide': {
    services: [
      { href: '/house-removals-adelaide/', label: 'house removals for checklist-ready bookings' },
      { href: '/packing-services-adelaide/', label: 'packing support for the final prep stage' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'city-move planning in Adelaide CBD' },
      { href: '/removalists-marion/', label: 'family-home move planning in Marion' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/suburb-move-preparation-adelaide/', label: 'suburb move preparation' },
      { href: '/adelaide-moving-guides/booking-timing-guide-adelaide/', label: 'booking timing guide' },
      { href: '/adelaide-moving-guides/packing-tips-adelaide/', label: 'packing tips guide' },
    ],
    commercial: [
      { href: '/last-minute-movers-adelaide/', label: 'last-minute movers' },
    ],
  },
  'removalist-cost-adelaide': {
    services: [
      { href: '/removalists-adelaide/', label: 'Adelaide removals pricing context' },
      { href: '/cheap-removalists-adelaide/', label: 'budget-conscious Adelaide move options' },
    ],
    suburbs: [
      { href: '/removalists-glenelg/', label: 'coastal quote examples in Glenelg' },
      { href: '/removalists-salisbury/', label: 'northside pricing context in Salisbury' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/booking-timing-guide-adelaide/', label: 'booking timing guide' },
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'moving checklist' },
    ],
    commercial: [
      { href: '/cheap-removalists-adelaide/', label: 'cheap removalists' },
    ],
  },
  'apartment-moving-tips-adelaide': {
    services: [
      { href: '/apartment-removalists-adelaide/', label: 'apartment removalists' },
      { href: '/packing-services-adelaide/', label: 'packing support for lifts and corridors' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'Adelaide CBD apartment moves' },
      { href: '/removalists-mawson-lakes/', label: 'Mawson Lakes apartment access' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'general move checklist' },
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'apartment move costs' },
    ],
    commercial: [
      { href: '/apartment-removalists-adelaide/', label: 'apartment removalists' },
    ],
  },
  'office-relocation-preparation-adelaide': {
    services: [
      { href: '/office-relocation-adelaide/', label: 'office relocation services' },
      { href: '/office-removals-adelaide/', label: 'office removals hub' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'CBD office move planning' },
      { href: '/removalists-marion/', label: 'Marion office and clinic moves' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'moving checklist' },
      { href: '/adelaide-moving-guides/booking-timing-guide-adelaide/', label: 'timing guide for office moves' },
    ],
    commercial: [
      { href: '/office-relocation-adelaide/', label: 'office relocation' },
    ],
  },
  'packing-tips-adelaide': {
    services: [
      { href: '/packing-services-adelaide/', label: 'packing services' },
      { href: '/furniture-removalists-adelaide/', label: 'furniture handling support' },
    ],
    suburbs: [
      { href: '/removalists-glenelg/', label: 'coastal packing jobs in Glenelg' },
      { href: '/removalists-norwood/', label: 'inner-east packing support' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'moving checklist' },
      { href: '/adelaide-moving-guides/suburb-move-preparation-adelaide/', label: 'suburb move prep' },
    ],
    commercial: [
      { href: '/last-minute-movers-adelaide/', label: 'last-minute movers' },
    ],
  },
  'booking-timing-guide-adelaide': {
    services: [
      { href: '/same-day-removalists-adelaide/', label: 'same-day removalists' },
      { href: '/urgent-movers-adelaide/', label: 'urgent movers' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'tight booking windows in CBD' },
      { href: '/removalists-salisbury/', label: 'northern corridor booking' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'moving checklist' },
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'cost guide' },
    ],
    commercial: [
      { href: '/same-day-removalists-adelaide/', label: 'same-day removalists' },
      { href: '/last-minute-movers-adelaide/', label: 'last minute movers' },
    ],
  },
  'suburb-move-preparation-adelaide': {
    services: [
      { href: '/removalists-adelaide/', label: 'Adelaide suburb move coverage' },
      { href: '/house-removals-adelaide/', label: 'house removals for suburb routes' },
    ],
    suburbs: [
      { href: '/removalists-norwood/', label: 'eastern suburb planning' },
      { href: '/removalists-noarlunga/', label: 'southern suburb planning' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'removalist cost guide' },
      { href: '/adelaide-moving-guides/moving-house-checklist-adelaide/', label: 'moving checklist' },
    ],
    commercial: [
      { href: '/cheap-removalists-adelaide/', label: 'cheap removalists' },
    ],
  },
  ...zqGuideLinkProfiles,
};

const commercialLinkProfiles = {
  'cheap-removalists-adelaide': {
    services: [
      { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
      { href: '/house-removals-adelaide/', label: 'house removals for budget-led moves' },
    ],
    suburbs: [
      { href: '/removalists-salisbury/', label: 'Salisbury move planning' },
      { href: '/removalists-marion/', label: 'Marion move planning' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'removalist cost guide' },
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'moving checklist' },
    ],
    siblings: [
      { href: '/packing-services-adelaide/', label: 'packing services' },
      { href: '/last-minute-removalists-adelaide/', label: 'last-minute removals' },
    ],
  },
  'affordable-removalists-adelaide': {
    services: [
      { href: '/house-removals-adelaide/', label: 'house removals with affordable moving quote' },
      { href: '/furniture-removalists-adelaide/', label: 'furniture removalists with careful handling' },
      { href: '/apartment-removalists-adelaide/', label: 'apartment removalists with access planning' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'Adelaide CBD moving quote moves' },
      { href: '/removalists-glenelg/', label: 'Glenelg affordable move planning' },
      { href: '/removalists-salisbury/', label: 'Salisbury budget-aware routes' },
      { href: '/removalists-marion/', label: 'Marion local moving quotes' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'removalist cost guide' },
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'accurate quote guide' },
      { href: '/adelaide-moving-guides/cheap-vs-fixed-price-removalists-adelaide/', label: 'affordable moving costs guide' },
    ],
    siblings: [
      { href: '/cheap-removalists-adelaide/', label: 'cheap removalists Adelaide' },
      { href: '/fixed-price-removalists-adelaide/', label: 'moving removalists Adelaide' },
      { href: '/moving-quotes-adelaide/', label: 'moving quotes Adelaide' },
    ],
  },
  'removalist-cost-adelaide': {
    services: [
      { href: '/house-removals-adelaide/', label: 'house removals cost factors' },
      { href: '/furniture-removalists-adelaide/', label: 'furniture removal cost factors' },
      { href: '/office-removals-adelaide/', label: 'office removal quote factors' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'CBD access cost factors' },
      { href: '/removalists-glenelg/', label: 'Glenelg coastal quote factors' },
      { href: '/removalists-mawson-lakes/', label: 'Mawson Lakes apartment quote factors' },
      { href: '/removalists-salisbury/', label: 'Salisbury northern quote factors' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'full cost guide' },
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'accurate quote guide' },
      { href: '/adelaide-moving-guides/cheap-vs-fixed-price-removalists-adelaide/', label: 'hourly vs moving guide' },
    ],
    siblings: [
      { href: '/moving-quotes-adelaide/', label: 'moving quotes Adelaide' },
      { href: '/fixed-price-removalists-adelaide/', label: 'moving removalists' },
      { href: '/affordable-removalists-adelaide/', label: 'affordable removalists' },
    ],
  },
  'moving-quotes-adelaide': {
    services: [
      { href: '/removalists-adelaide/', label: 'Adelaide removalists quote path' },
      { href: '/house-removals-adelaide/', label: 'house moving quotes' },
      { href: '/same-day-removalists-adelaide/', label: 'same-day quote checks' },
    ],
    suburbs: [
      { href: '/removalists-andrews-farm/', label: 'Andrews Farm moving quotes' },
      { href: '/removalists-adelaide-cbd/', label: 'Adelaide CBD moving quotes' },
      { href: '/removalists-glenelg/', label: 'Glenelg moving quotes' },
      { href: '/removalists-marion/', label: 'Marion moving quotes' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/how-to-get-accurate-removalist-quotes-adelaide/', label: 'accurate removalist quotes' },
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'removalist cost guide' },
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'moving checklist' },
    ],
    siblings: [
      { href: '/removalist-cost-adelaide/', label: 'removalist cost Adelaide' },
      { href: '/fixed-price-removalists-adelaide/', label: 'moving movers' },
      { href: '/cheap-removalists-adelaide/', label: 'cheap removalists Adelaide' },
    ],
  },
  'same-day-removalists-adelaide': {
    services: [
      { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
      { href: '/apartment-removalists-adelaide/', label: 'apartment removals for tight schedules' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'CBD urgent move planning' },
      { href: '/removalists-norwood/', label: 'inner-east short-notice moves' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/booking-timing-guide-adelaide/', label: 'booking timing guide' },
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'moving checklist' },
    ],
    siblings: [
      { href: '/last-minute-removalists-adelaide/', label: 'last-minute removals' },
      { href: '/apartment-removalists-adelaide/', label: 'apartment removalists' },
    ],
  },
  'last-minute-removalists-adelaide': {
    services: [
      { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
      { href: '/house-removals-adelaide/', label: 'house removals when the booking window is short' },
    ],
    suburbs: [
      { href: '/removalists-salisbury/', label: 'Salisbury short-notice moves' },
      { href: '/removalists-glenelg/', label: 'Glenelg last-minute coastal moves' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/booking-timing-guide-adelaide/', label: 'booking timing guide' },
      { href: '/adelaide-moving-guides/packing-tips-adelaide/', label: 'packing tips guide' },
    ],
    siblings: [
      { href: '/same-day-removalists-adelaide/', label: 'same-day removals' },
      { href: '/cheap-removalists-adelaide/', label: 'cheap removalists' },
    ],
  },
  'apartment-removalists-adelaide': {
    services: [
      { href: '/house-removals-adelaide/', label: 'house and apartment removals' },
      { href: '/packing-services-adelaide/', label: 'packing support for shared-building moves' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'Adelaide CBD apartment routes' },
      { href: '/removalists-mawson-lakes/', label: 'Mawson Lakes apartment access' },
      { href: '/removalists-glenelg/', label: 'Glenelg apartment removals' },
      { href: '/removalists-north-adelaide/', label: 'North Adelaide unit moves' },
      { href: '/removalists-norwood/', label: 'Norwood shared-entry moves' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/apartment-moving-tips-adelaide/', label: 'apartment moving tips' },
      { href: '/adelaide-moving-guides/apartment-lift-bookings-adelaide/', label: 'lift booking guide' },
    ],
    siblings: [
      { href: '/same-day-removalists-adelaide/', label: 'same-day removals' },
      { href: '/office-relocation-adelaide/', label: 'office relocation support' },
    ],
  },
  'office-relocation-adelaide': {
    services: [
      { href: '/office-removals-adelaide/', label: 'office removals Adelaide' },
      { href: '/packing-services-adelaide/', label: 'packing support for workstations and files' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'CBD office routes' },
      { href: '/removalists-marion/', label: 'Marion commercial relocations' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/office-relocation-preparation-adelaide/', label: 'office relocation preparation guide' },
      { href: '/adelaide-moving-guides/office-access-planning-adelaide-cbd/', label: 'office access planning guide' },
    ],
    siblings: [
      { href: '/same-day-removalists-adelaide/', label: 'same-day removals' },
    ],
  },
  'storage-friendly-removals-adelaide': {
    services: [
      { href: '/house-removals-adelaide/', label: 'house moves with a storage stage' },
      { href: '/interstate-removals-adelaide/', label: 'interstate removals with staged delivery' },
    ],
    suburbs: [
      { href: '/removalists-reynella/', label: 'Reynella storage-linked planning' },
      { href: '/removalists-noarlunga/', label: 'Noarlunga storage-linked planning' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/prepare-house-move-adelaide/', label: 'house move preparation guide' },
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'moving checklist' },
    ],
    siblings: [
      { href: '/cheap-removalists-adelaide/', label: 'cheap removalists' },
      { href: '/office-relocation-adelaide/', label: 'office relocation services' },
    ],
  },
  'urgent-movers-adelaide': {
    services: [
      { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
      { href: '/same-day-removalists-adelaide/', label: 'same-day removalist service' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'CBD urgent access' },
      { href: '/removalists-salisbury/', label: 'Salisbury short-notice moves' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/booking-timing-guide-adelaide/', label: 'booking timing guide' },
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'moving checklist' },
    ],
    siblings: [
      { href: '/last-minute-movers-adelaide/', label: 'last minute movers' },
      { href: '/same-day-removalists-adelaide/', label: 'same day removals' },
    ],
  },
  'last-minute-movers-adelaide': {
    services: [
      { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
      { href: '/house-removals-adelaide/', label: 'house removals short-notice' },
    ],
    suburbs: [
      { href: '/removalists-marion/', label: 'Marion local moves' },
      { href: '/removalists-norwood/', label: 'Norwood local planning' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/booking-timing-guide-adelaide/', label: 'booking timing guide' },
      { href: '/adelaide-moving-guides/suburb-move-preparation-adelaide/', label: 'suburb move prep' },
    ],
    siblings: [
      { href: '/urgent-movers-adelaide/', label: 'urgent movers' },
      { href: '/last-minute-removalists-adelaide/', label: 'last minute removalists' },
    ],
  },
  'fixed-price-removalists-adelaide': {
    services: [
      { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
      { href: '/house-removals-adelaide/', label: 'house removals with hourly pricing' },
      { href: '/services/adelaide-cbd-apartment-removalists/', label: 'CBD apartment removalists' },
      { href: '/office-removalists-adelaide/', label: 'office removalists Adelaide' },
      { href: '/services/furniture-bulky-item-removalists-adelaide/', label: 'bulky item removals Adelaide' },
      { href: '/services/interstate-removalists-adelaide/', label: 'interstate removalists Adelaide' },
    ],
    suburbs: [
      { href: '/removalists-adelaide-cbd/', label: 'CBD apartment moving quote' },
      { href: '/removalists-norwood/', label: 'inner-east local moves' },
      { href: '/removalists-marion/', label: 'Marion route planning' },
      { href: '/removalists-salisbury/', label: 'Salisbury route planning' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'removalist cost guide' },
      { href: '/adelaide-moving-guides/booking-timing-guide-adelaide/', label: 'booking timing guide' },
      { href: '/adelaide-moving-guides/fixed-price-vs-hourly-removalists-adelaide/', label: 'moving cost planning guide' },
    ],
    siblings: [
      { href: '/cheap-vs-fixed-price-removalists-adelaide/', label: 'affordable moving costs comparison' },
      { href: '/moving-quotes-adelaide/', label: 'moving quotes Adelaide' },
      { href: '/budget-removalists-adelaide/', label: 'budget removalists Adelaide' },
    ],
  },
  'cheap-vs-fixed-price-removalists-adelaide': {
    services: [
      { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
      { href: '/fixed-price-removalists-adelaide/', label: 'moving removals explanation' },
    ],
    suburbs: [
      { href: '/removalists-salisbury/', label: 'northern suburb value moves' },
      { href: '/removalists-marion/', label: 'south-west value moves' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'removalist cost guide' },
      { href: '/adelaide-moving-guides/suburb-move-preparation-adelaide/', label: 'suburb move prep' },
    ],
    siblings: [
      { href: '/cheap-removalists-adelaide/', label: 'cheap removalists Adelaide' },
      { href: '/fixed-price-removalists-adelaide/', label: 'hourly pricing removalists' },
    ],
  },
  'budget-removalists-adelaide': {
    services: [
      { href: '/house-removals-adelaide/', label: 'budget-conscious house removals' },
      { href: '/furniture-removalists-adelaide/', label: 'budget furniture removals' },
      { href: '/packing-services-adelaide/', label: 'packing support when it protects the budget' },
    ],
    suburbs: [
      { href: '/removalists-salisbury/', label: 'Salisbury budget move planning' },
      { href: '/removalists-elizabeth/', label: 'Elizabeth budget move planning' },
      { href: '/removalists-andrews-farm/', label: 'Andrews Farm budget routes' },
      { href: '/removalists-marion/', label: 'Marion value-focused moves' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'Adelaide cost guide' },
      { href: '/adelaide-moving-guides/cheap-vs-fixed-price-removalists-adelaide/', label: 'affordable moving costs guide' },
      { href: '/adelaide-moving-guides/how-to-get-accurate-removalist-quotes-adelaide/', label: 'accurate quote guide' },
    ],
    siblings: [
      { href: '/small-removals-adelaide/', label: 'small removals Adelaide' },
      { href: '/movers-and-packers-adelaide/', label: 'movers and packers Adelaide' },
      { href: '/cheap-removalists-adelaide/', label: 'cheap removalists Adelaide' },
      { href: '/affordable-removalists-adelaide/', label: 'affordable removalists Adelaide' },
    ],
  },
  ...zqServiceLinkProfiles,
};

function formatClusterLabel(clusterKey) {
  return toTitle(normalizeClusterKey(clusterKey));
}

function getGeneratedPageImage({ type, slug, title, suburb, clusterKey, logisticsLabel, topic }) {
  let asset = null;

  if (type === 'suburb') {
    asset = generatedPageImageAssignments.suburb[normalizeClusterKey(clusterKey)] || generatedPageImageAssignments.suburb.default;
  } else if (type === 'guide') {
    asset = generatedPageImageAssignments.guide[slug] || generatedPageImageAssignments.guide.default;
  } else if (type === 'commercial') {
    asset = generatedPageImageAssignments.commercial[slug] || imageAssets.homepage;
  }

  if (!asset) {
    return null;
  }

  return {
    ...asset,
    alt: buildGeneratedImageAlt({ type, suburb, clusterKey, logisticsLabel, title, topic }),
    title:
      type === 'suburb'
        ? `${suburb} removals planning`
        : type === 'guide'
          ? `${title} guide image`
          : `${title} service image`,
    caption:
      type === 'suburb'
        ? `${suburb} moving support across ${formatClusterLabel(clusterKey).toLowerCase()} routes in Adelaide.`
        : type === 'guide'
          ? `Planning support for Adelaide customers researching ${topic}.`
          : `${title} with transparent quote planning for Adelaide moves.`,
  };
}

function buildGeneratedImageAlt({ type, suburb, clusterKey, logisticsLabel, title, topic }) {
  if (type === 'suburb') {
    return `${BUSINESS_NAME} ${suburb} removalists planning image for ${formatClusterLabel(clusterKey).toLowerCase()} access and ${logisticsLabel}`;
  }

  if (type === 'guide') {
    return `${BUSINESS_NAME} Adelaide moving guide image for ${topic} and moving planning`;
  }

  return `${BUSINESS_NAME} ${title} planning image for Adelaide moves`;
}

function getSuburbCtaTheme(clusterKey) {
  const actions = {
    coastal: 'Plan coastal move',
    'southern coastal': 'Plan staged coastal move',
    southern: 'Book family-home move',
    northern: 'Get suburb-specific quote',
    'northern fringe': 'Book larger-home move',
    eastern: 'Book access-aware move',
    'inner east': 'Book access-aware move',
    'inner north': 'Book compact-street move',
    'inner south': 'Book townhouse move',
    western: 'Book mixed-access move',
    'south-west': 'Book mixed-use move',
    hills: 'Book slope-aware move',
    'eastern hills': 'Book slope-aware move',
    'CBD fringe': 'Book apartment move',
    CBD: 'Book city move',
    'north-adelaide': 'Book premium local move',
    'north-eastern': 'Get suburb-specific quote',
    'west-north': 'Get suburb-specific quote',
  };

  return actions[normalizeClusterKey(clusterKey)] || 'Get suburb-specific quote';
}

function sentenceCase(text = '') {
  return text ? `${text.charAt(0).toUpperCase()}${text.slice(1)}` : text;
}

function buildSuburbTraits(logisticsLabel, clusterKey) {
  const haystack = `${normalizeClusterKey(clusterKey)} ${logisticsLabel}`.toLowerCase();
  const traits = [];

  if (/apartment|lift|unit|townhouse/.test(haystack)) traits.push('apartment');
  if (/family|garage|driveway|house|estate|larger home/.test(haystack)) traits.push('family-home');
  if (/storage|staged|split handover/.test(haystack)) traits.push('storage');
  if (/office|commercial|mixed-use|warehouse/.test(haystack)) traits.push('office');
  if (/coastal|beach|harbour|waterfront/.test(haystack)) traits.push('coastal');
  if (/heritage|villa|terrace/.test(haystack)) traits.push('heritage');
  if (/hill|slope|driveway/.test(haystack)) traits.push('hillside');

  if (traits.length === 0) {
    traits.push('local');
  }

  return [...new Set(traits)];
}

function buildSuburbHighlights({ suburb, logisticsLabel, clusterKey, nearby }) {
  const traits = buildSuburbTraits(logisticsLabel, clusterKey);
  const highlights = [
    `${sentenceCase(logisticsLabel)} scoped before quoting`,
    `${nearby.slice(0, 2).map((item) => item.suburb).join(' and ')} links for route comparison`,
  ];

  if (traits.includes('apartment')) highlights.push('Apartment, unit, and shared-entry access mapped early');
  if (traits.includes('family-home')) highlights.push('Family-home inventory and garage loads staged before move day');
  if (traits.includes('storage')) highlights.push('Storage stops and staged delivery handled in one plan');
  if (traits.includes('office')) highlights.push('Mixed-use and office inventory sequenced around access windows');
  if (traits.includes('coastal')) highlights.push('Coastal parking and carry distance reviewed before the booking is locked');
  if (traits.includes('heritage')) highlights.push('Heritage entries and tighter turning space considered early');
  if (traits.includes('hillside')) highlights.push('Slope-aware carrying and driveway access planned into labour time');

  if (highlights.length < 3) {
    highlights.push(`Linked back to Adelaide removals coverage for broader ${suburb} route planning`);
  }

  return highlights.slice(0, 4);
}

function suburbPlaceLead(slug, suburb) {
  const geo = zqSuburbGeoData[slug];
  if (!geo?.council || !Array.isArray(geo.landmarks) || geo.landmarks.length === 0) return '';
  return `${suburb} is in the ${geo.council}. Local references include ${geo.landmarks.slice(0, 2).join(' and ')}. `;
}

function buildSuburbLocalInsightParagraphs({ slug, suburb, logisticsLabel, nearby }) {
  const geo = zqSuburbGeoData[slug];
  const peers = nearby.slice(0, 3).map((item) => item.suburb).filter(Boolean);
  const peerText = peers.length >= 2
    ? `${peers.slice(0, -1).join(', ')} and ${peers.at(-1)}`
    : (peers[0] || 'other Adelaide suburbs');
  const places = geo?.landmarks?.slice(0, 3).join(', ');

  const liftNote = /lift|tower|apartment/.test(String(logisticsLabel).toLowerCase())
    ? ' For an apartment, include the service lift booking and the loading point.'
    : '';

  if (geo?.council && places) {
    return [
      `For moves in ${suburb} (${geo.council}), specify the property type and where our truck can safely load or park. Key access considerations across ${places} and surrounding streets include ${logisticsLabel.toLowerCase()}, which directly determine the crew size and moving time.${liftNote}`,
      `A move in ${suburb} involves different access logistics from neighbouring routes like ${peerText}. Send stairs, lifts, parking limits and your furniture list for both addresses so we can provide an accurate quote based on our published hourly rates.`,
    ];
  }

  return [
    `${suburb} moves are scoped around ${logisticsLabel}. Tell us the property type, where the truck can stand, and any stairs or long carry.`,
    `Pages for ${peerText} provide route comparisons. The quote depends on both addresses, the inventory and the access at each end.`,
  ];
}

function buildSuburbIntroParagraphs({ slug, suburb, intro, logisticsLabel, nearby, clusterKey, supportProfile }) {
  const supportServices = supportProfile.services.slice(0, 2).map((item) => item.label).join(' and ');
  const routeNote = nearby.slice(0, 2).map((item) => item.suburb).join(' and ');
  const placeLead = suburbPlaceLead(slug, suburb);

  if (suburb === 'Glenelg') {
    return [
      `${placeLead}Glenelg moves often need coastal access planning because beachside parking, apartment entries, and weekend traffic can slow the day.`,
      `Quote requests should mention parking position, stairs or lifts, carry distance, and any timing pressure so the hourly estimate reflects the real workload in ${suburb}.`,
      `Moves often connect ${suburb} with nearby suburbs such as ${routeNote}. Related services include ${supportServices}.`,
    ];
  }

  return [
    `${placeLead}${intro} ${suburb} quotes work best when the route, access, and inventory are reviewed together rather than treated as a generic metro move.`,
    `For ${suburb}, that usually means clarifying ${logisticsLabel}, the property type, and any parking or carry-distance issues before the crew and likely time are estimated.`,
    `Moves often connect ${suburb} with nearby suburbs such as ${routeNote}. Related services include ${supportServices}.`,
  ];
}

function buildSuburbSummaryCards({ suburb, logisticsLabel, supportProfile, traits }) {
  if (suburb === 'Glenelg') {
    return [
      {
        title: `Local service summary for ${suburb}`,
        copy: `${suburb} jobs are scoped around ${logisticsLabel}.`,
        points: [
          'Local and Adelaide-wide routes scoped from one brief',
          'Inventory, access, and timing reviewed before scheduling',
          'One brief covers the whole move',
        ],
      },
      {
        title: 'What improves quote accuracy',
        copy: 'The strongest enquiry explains property type, access, parking, and the main furniture items.',
        points: [
          'Pickup and delivery suburbs confirmed early',
          'Heavy or fragile items listed up front',
          'Property access notes included before move day',
        ],
      },
      {
        title: 'Best-fit service paths',
      copy: `${supportProfile.services.slice(0, 2).map((item) => item.label).join(' and ')} stay relevant for this brief.`,
        points: [
          'Apartment access stays tied to loading and timing',
          'Packing and furniture handling can be scoped together',
          'Moves across Adelaide quoted in the same enquiry',
        ],
      },
    ];
  }

  return [
    {
      title: `Local service summary for ${suburb}`,
      copy: `${suburb} jobs can flow into house removals, apartment work, packing, or handoff. The job is scoped around the property type and ${logisticsLabel}.`,
      points: [
        'Local and Adelaide-wide routes scoped from one brief',
        'Inventory, access, and timing reviewed before scheduling',
        'One brief covers the whole move',
      ],
    },
    {
      title: 'What improves quote accuracy',
      copy: `The strongest enquiry explains property type, stairs or lifts, parking, and furniture, storage, or packing.`,
      points: [
        'Pickup and delivery suburbs confirmed early',
        'Heavy or fragile items listed up front',
        'Property access notes included before move day',
      ],
    },
    {
      title: 'Best-fit service paths',
      copy: `Common services for ${suburb} moves include ${supportProfile.services.slice(0, 2).map((item) => item.label).join(' and ')}.`,
      points: [
        traits.includes('apartment') ? 'Apartment access stays tied to loading, lifts, and timing' : 'Residential access stays tied to property layout and carry path',
        traits.includes('storage') ? 'Storage staging can be added without breaking the route plan' : 'Packing and furniture handling can be scoped in the same job',
        traits.includes('office') ? 'Mixed home and business items can be moved in one job' : 'Moves across Adelaide quoted in the same enquiry',
      ],
    },
  ];
}

function buildSuburbLogisticsCards({ suburb, logisticsLabel, clusterKey, nearby }) {
  const traits = buildSuburbTraits(logisticsLabel, clusterKey);

  return [
    {
      title: `Access checks in ${suburb}`,
      copy: `In ${suburb}, route timing, street position, carry path and parking can change how many people and how much time a move needs.`,
      points: [
        `Nearby route comparisons include ${nearby.slice(0, 2).map((item) => item.suburb).join(' and ')}`,
        `Mention ${logisticsLabel} when you request the quote`,
        'Short local distance does not remove access-driven delays',
      ],
    },
    {
      title: 'Loading and unloading pressure',
      copy: `The job often turns on how quickly the truck can be positioned and how much reshuffling is avoided at both ends of the route.`,
      points: [
        traits.includes('coastal') ? 'Parking pressure and weather exposure can slow loading' : 'Entry width and stair counts affect how the first hour runs',
        traits.includes('apartment') ? 'Shared-building rules and lift windows shape the unload order' : 'Driveways, garages, and room order shape the unload order',
        'Priority rooms and fragile items should be identified before loading begins',
      ],
    },
    {
      title: 'Access notes worth mentioning',
      copy: `The better the access notes, the less the move depends on assumptions. That keeps labour, timing, handling, and route expectations aligned.`,
      points: [
        'Stairs, service lifts, loading docks, or long carries',
        'Street parking limits, driveway slope, or narrow entries',
        'Storage stops, office equipment, or larger furniture that needs extra protection',
      ],
    },
  ];
}

function buildSuburbMoveTypeCards({ suburb, logisticsLabel, clusterKey }) {
  const traits = buildSuburbTraits(logisticsLabel, clusterKey);
  const cards = [];
  const fallbackCards = [
    {
      title: 'Local household relocations',
      copy: `${suburb} household moves still benefit from a room-by-room plan that matches the actual load, access path, and priority rooms.`,
      points: ['Useful for standard Adelaide house and unit routes'],
    },
    {
      title: 'Packing and protection support',
      copy: `Packing support can be added when the move includes fragile rooms, compressed timing, or furniture that needs cleaner wrapping.`,
      points: ['Useful when preparation quality shapes move-day speed'],
    },
    {
      title: 'Broader Adelaide handoff',
      copy: `Moves from ${suburb} to other parts of Adelaide, or interstate, can be quoted in the same enquiry.`,
      points: ['Useful when the destination is outside the local area'],
    },
  ];

    if (traits.includes('apartment')) {
    cards.push({
      title: 'Apartment and unit moves',
      copy: `${suburb} apartment jobs are best scoped around lift timing, corridor clearance, loading windows, and the order bulky items enter or leave the building.`,
      points: ['Useful for towers, units, and tighter townhouse layouts'],
    });
  }

  if (traits.includes('family-home')) {
    cards.push({
      title: 'Family-home relocations',
      copy: `${suburb} family-home moves often include garage stock, outdoor furniture, sheds, and a bigger room count than the first estimate suggests.`,
      points: ['Useful when inventory size and room order affect the day'],
    });
  }

  if (traits.includes('storage')) {
    cards.push({
      title: 'Storage-linked routes',
      copy: `${suburb} moves can include a storage stage, a renovation gap, or a staggered handover that needs the load sequenced for more than one destination.`,
      points: ['Useful for split delivery, downsizing, and settlement gaps'],
    });
  }

  if (traits.includes('office')) {
    cards.push({
      title: 'Office and mixed-use inventory',
      copy: `${suburb} can also trigger office or clinic-style work where desks, shelves, labelled crates, or mixed residential-commercial stock need cleaner restart planning.`,
      points: ['Useful for mixed-use corridors and business-critical resets'],
    });
  }

  if (traits.includes('coastal')) {
    cards.push({
      title: 'Coastal home and apartment work',
      copy: `${suburb} coastal jobs need more deliberate loading because parking windows, beachside frontage, weather exposure, and shared entries can extend the day.`,
      points: ['Useful for beachside homes, apartments, and shared entries'],
    });
  }

  if (traits.includes('heritage')) {
    cards.push({
      title: 'Heritage and premium access moves',
      copy: `${suburb} often suits more careful furniture flow where entries, stair geometry, or higher-finish interiors reward a more deliberate sequence.`,
      points: ['Useful for villas, terraces, and premium handling'],
    });
  }

  if (traits.includes('hillside')) {
    cards.push({
      title: 'Slope-aware loading plans',
      copy: `${suburb} hillside access changes how crews stage heavier furniture, longer carries, and driveway turns before the truck is loaded.`,
      points: ['Useful when slopes and distance change carrying time'],
    });
  }

  for (const fallbackCard of fallbackCards) {
    if (cards.length >= 3) break;
    cards.push(fallbackCard);
  }

  return cards.slice(0, 3);
}

function buildSuburbFaqItems({ slug, suburb, logisticsLabel, nearby, clusterKey }) {
  const exactMatchFaq = {
    'hyde-park': {
      question: 'What should Hyde Park removalists quote for first?',
      answer: 'Hyde Park removalists should quote the access pattern first, then the inventory, stair runs, parking, and timing so the brief matches the compact inner south route.',
    },
    'malvern': {
      question: 'What should Malvern removalists confirm before pricing?',
      answer: 'Malvern removalists should confirm the villa or townhouse access, the furniture list, parking, and any carry distance so the quote reflects the actual move.',
    },
    'medindie': {
      question: 'What should Medindie removalists include in the quote brief?',
      answer: 'Medindie removalists should include the home layout, access details, inventory, and any premium handling needs so the booking is priced around the real job.',
    },
    'unley': {
      question: 'What should Unley removalists check before booking?',
      answer: 'Unley removalists should check townhouse or villa access, the number of rooms, parking, and any fragile or bulky items that need careful handling.',
    },
    'toorak-gardens': {
      question: 'What should Toorak Gardens removalists quote on first?',
      answer: 'Toorak Gardens removalists should quote access, inventory, and careful-handling requirements first so the eastern suburbs brief stays accurate.',
    },
  }[slug];

  return [
    ...(exactMatchFaq ? [exactMatchFaq] : []),
    {
      question: `Do you service ${suburb}?`,
      answer: `Yes. ZQ Removals services ${suburb} and nearby Adelaide suburbs. Quotes use the published hourly rates, with route, property access, inventory and timing reviewed before booking.`,
    },
    {
      question: `Can you move furniture in ${suburb}?`,
      answer: `Yes. We can move furniture in ${suburb}, including bulky, fragile, apartment, family-home, and storage-linked items when the access path and protection needs are supplied early.`,
    },
    {
      question: `Do you offer same-day removals near ${suburb}?`,
      answer: `Same-day removals near ${suburb} may be available subject to crew schedule, route, inventory, parking, and access conditions. Calling is the fastest way to check availability.`,
    },
    {
      question: `How do I get a quote for ${suburb}?`,
      answer: `Send the pickup suburb, delivery suburb, move date, property type, item list, and access notes through the quote form, or call ZQ Removals for urgent ${suburb} bookings.`,
    },
    {
      question: `What affects the price of ${withArticle(suburb)} move?`,
      answer: `The price of ${withArticle(suburb)} move is affected by inventory, truck size, number of movers, stairs, lifts, parking, carry distance, packing, heavy items, timing, and whether the route includes storage or multiple stops.`,
    },
    {
      question: `Which nearby suburbs are most relevant when comparing ${suburb} routes?`,
      answer: `${nearby.map((item) => item.suburb).join(', ')} are practical comparison points because they share similar route pressure, access patterns, or corridor timing.`,
    },
    ...getFaqPool(clusterKey),
  ];
}

function buildGuideChecklistCards(topic) {
  const cards = {
    'moving checklist': [
      { title: 'Confirm the route', copy: 'Lock in the pickup suburb, delivery suburb, property type, and any access constraints before comparing quotes.' },
      { title: 'List the larger items', copy: 'Whitegoods, bulky furniture, gym gear, and storage cages should be included before the moving day is priced.' },
      { title: 'Decide what needs support', copy: 'Packing, storage, furniture-only handling, or an interstate leg should sit inside the same move brief.' },
    ],
    'cost guide': [
      { title: 'What changes the quote', copy: 'Access, inventory size, stair runs, and the quality of the route brief matter more than headline suburb distance.' },
      { title: 'Why cheaper is not always simpler', copy: 'Low-cost quotes often drift when parking, heavy items, or property access were never clarified.' },
      { title: 'How to compare value', copy: 'Look for transparent inclusions, realistic labour assumptions, and a clear path from quote to move-day execution.' },
    ],
    'apartment moves': [
      { title: 'Book lifts early', copy: 'Service lifts, loading docks, and shared corridors control the timing more than the suburb name alone.' },
      { title: 'Protect common areas', copy: 'The move plan should reflect how trolleys, wraps, and staging protect building finishes and reduce complaints.' },
      { title: 'Reduce bottlenecks', copy: 'Bulky items and room priority should be sequenced before the truck arrives.' },
    ],
    'storage planning': [
      { title: 'Sequence the load', copy: 'Storage works better when the pickup, storage stop, and final delivery are treated as one route plan.' },
      { title: 'Label by destination', copy: 'Downsizing and staged handovers are easier when cartons and furniture are grouped by the next stop.' },
      { title: 'Prevent double handling', copy: 'The goal is to minimise reload friction, not just add an extra stop to the same move day.' },
    ],
    'office preparation': [
      { title: 'Map the restart order', copy: 'Desks, monitors, files, and shared equipment should be staged according to what staff need first.' },
      { title: 'Confirm building access', copy: 'Dock bookings, after-hours access, and lift windows should be checked before the date is locked.' },
      { title: 'Separate critical equipment', copy: 'IT gear and high-priority items should not be buried inside the general load.' },
    ],
    'packing tips': [
      { title: 'Protect by category', copy: 'Fragile kitchenware, framed items, and heavier books need different carton choices and wrapping standards.' },
      { title: 'Pack for the unload', copy: 'Labels should reflect room order and first-night priority, not just what was nearest when the box was filled.' },
      { title: 'Leave awkward items visible', copy: 'Oversized pieces, mirrors, and heavy furniture should be flagged before moving day.' },
    ],
    'booking timing': [
      { title: 'Book early when the brief is complex', copy: 'Access-sensitive, apartment, interstate, and staged moves benefit from more lead time than a simple suburb swap.' },
      { title: 'Short notice still needs detail', copy: 'Same-day and last-minute moves only work when access and inventory details are supplied quickly.' },
      { title: 'Reduce avoidable delays', copy: 'The route, parking setup, and move scope should be clarified before the truck is allocated.' },
    ],
    'suburb move prep': [
      { title: 'Use the right suburb page', copy: 'A suburb page is useful when the address is already known and the route needs local context before quoting.' },
      { title: 'Keep service links visible', copy: 'Suburb research should still connect to the best-fit service page, guide, and quote path.' },
      { title: 'Describe the access pattern', copy: 'Suburb-level planning is only helpful when it reflects the actual property and not a generic postcode summary.' },
    ],
  };

  return cards[topic] || cards['moving checklist'];
}

function buildCommercialHighlights(page) {
  const defaults = {
    ...zqServiceHighlights,
    'cheap-removalists-adelaide': [
      'Accurate scoping keeps low-cost quotes realistic',
      'Budget-friendly routes still need premium handling standards',
      'Useful for local household and suburb-led moves',
    ],
    'affordable-removalists-adelaide': [
      'Affordable moving options scoped before booking',
      'Careful furniture handling stays part of the value',
      'Useful for house, apartment, office, and local suburb moves',
    ],
    'removalist-cost-adelaide': [
      'Cost factors explained before the quote request',
      'Prepare your move details',
      'Useful for comparing access, inventory, truck size, and timing',
    ],
    'moving-quotes-adelaide': [
      'Fast quote path for call or form enquiries',
      'Quote accuracy improves with access and inventory detail',
      'Useful for customers ready to request a moving option',
    ],
    'same-day-removalists-adelaide': [
      'Fast confirmation depends on early access detail',
      'Useful for urgent residential, apartment, and compact commercial jobs',
      'Built for shorter response loops without sloppy quoting',
    ],
    'last-minute-removalists-adelaide': [
      'Short-notice jobs still need route clarity',
      'Useful when the booking window is tight but care still matters',
      'Connected to planning guides that reduce friction fast',
    ],
    'apartment-removalists-adelaide': [
      'Lift timing, corridor width, and loading windows matter first',
      'Useful for towers, units, and tight-access townhouses',
      'Linked to suburb pages where apartment demand is strongest',
    ],
    'office-relocation-adelaide': [
      'Downtime control is part of the move brief',
      'Useful for desks, monitors, files, and staged resets',
      'Connected to CBD and commercial access planning content',
    ],
    'storage-friendly-removals-adelaide': [
      'Pickup, storage, and delivery should be staged in one plan',
      'Useful for renovations, downsizing, and settlement gaps',
      'Built for moves that need more than one destination',
    ],
    'fixed-price-removalists-adelaide': [
      'Manual quote review built from the actual move brief',
      'Useful when access, traffic, stairs, or lifts could change timing',
      'Designed for cost control without weakening service quality',
    ],
    'budget-removalists-adelaide': [
      'Budget-aware planning without low-quality handling',
      'Useful for customers comparing value, scope, and inclusions',
      'Clear route and inventory details keep the quote realistic',
    ],
  };

  return defaults[page.slug] || [
    'Inventory and access reviewed before booking',
    'House, furniture and apartment moving enquiries',
    'Discuss packing needs and moving dates',
  ];
}

function buildCommercialFactorCards(page) {
  const cards = {
    ...zqServiceFactorCards,
    'cheap-removalists-adelaide': [
      { title: 'What keeps the quote lean', copy: 'Accurate inventory, clear access notes, and a realistic route brief stop cheap quotes from drifting later.' },
      { title: 'Where value is protected', copy: 'Careful handling, transparent inclusions, and less rework matter more than chasing the lowest headline number.' },
      { title: 'Who this page fits', copy: 'Clients comparing local Adelaide options and trying to stay budget-conscious without dropping service quality.' },
    ],
    'affordable-removalists-adelaide': [
      { title: 'Where affordability comes from', copy: 'A clear route, accurate item list, and realistic access notes help reduce uncertainty before the quote is set.' },
      { title: 'What still needs premium care', copy: 'Furniture protection, fragile-item handling, and shared-building access should remain part of the quote even on affordable moves.' },
      { title: 'What affects the quote', copy: 'Truck size, number of movers, stairs, lifts, distance, packing, heavy items, weekends, and after-hours access can all change the scope.' },
    ],
    'removalist-cost-adelaide': [
      { title: 'Truck size and crew', copy: 'Inventory volume, bulky furniture, and the number of movers required shape the labour and vehicle plan.' },
      { title: 'Access and timing', copy: 'Stairs, lifts, parking, long carries, after-hours access, and weekend pressure can change how the job is scheduled.' },
      { title: 'Packing and heavy items', copy: 'Cartons, fragile packing, antiques, gym equipment, pianos, or heavy items should be disclosed before the quote is approved.' },
    ],
    'moving-quotes-adelaide': [
      { title: 'Addresses and access', copy: 'Pickup suburb, delivery suburb, property types, and preferred date give the team the first layer of quote accuracy.' },
      { title: 'Inventory and access', copy: 'Room count, large furniture, stairs, lifts, parking, and carry distance explain how much work the route really needs.' },
      { title: 'Call or form path', copy: 'Urgent moves should call. Detailed non-urgent moves can use the quote form and include access notes for a moving review.' },
    ],
    'same-day-removalists-adelaide': [
      { title: 'What makes same-day viable', copy: 'A workable schedule, fast access confirmation, and an inventory summary that can be priced without guesswork.' },
      { title: 'What usually causes delays', copy: 'Parking uncertainty, building restrictions, and heavy items that were never listed in the first call. Same-day bookings stay subject to availability.' },
      { title: 'Where the page helps', copy: 'Say which items must leave today and whether the rest can wait. Have both access contacts ready before calling. Keep other arrangements in place until the booking is confirmed.' },
    ],
    'last-minute-removalists-adelaide': [
      { title: 'What the team needs first', copy: 'Addresses, preferred date, property type, and the key access risks that could affect labour and timing.' },
      { title: 'How to avoid price drift', copy: 'Supply the move brief once, clearly, so the quote reflects the real route instead of a short-notice assumption. Last-minute bookings stay subject to availability.' },
      { title: 'Where this page fits', copy: 'Searchers who are already urgent but still want a premium-standard operator and cleaner communication.' },
    ],
    'apartment-removalists-adelaide': [
      { title: 'What shapes apartment timing', copy: 'Lift bookings, loading docks, corridor distance, and whether the building has fixed move windows.' },
      { title: 'How the load is sequenced', copy: 'Bulky furniture and priority rooms should be planned for the building layout before the truck arrives.' },
      { title: 'Where this page fits', copy: 'Send lift door and cabin dimensions, the tightest turn and loading bay height at each building. Flag bulky furniture that cannot use the lift before booking.' },
    ],
    'office-relocation-adelaide': [
      { title: 'What reduces downtime', copy: 'A staged reset order, clean labelling, and building access that matches when teams actually need the space back.' },
      { title: 'How the commercial brief is built', copy: 'Desks, monitors, files, stock, and critical equipment are mapped to the restart plan rather than packed blindly.' },
      { title: 'Where this page fits', copy: 'Businesses that need a more operationally aware Adelaide relocation plan than a generic office move promise.' },
    ],
    'storage-friendly-removals-adelaide': [
      { title: 'What makes storage routes different', copy: 'Extra handling and more than one destination mean the load order has to match what gets delivered first.' },
      { title: 'How staged delivery helps', copy: 'Renovation gaps, downsizing, and settlement timing are easier when storage is already part of the route plan.' },
      { title: 'Where this page fits', copy: 'Moves that need a storage stop, split handover, or wider route strategy before quoting.' },
    ],
    'fixed-price-removalists-adelaide': [
      { title: 'Manual review first', copy: 'The quote is built from route, inventory, access, packing, timing, and item-handling details before moving day.' },
      { title: 'Why it reduces anxiety', copy: 'A moving quote can reduce exposure to traffic, lift delays, stairs, or slow hourly billing when the scope is accurate.' },
      { title: 'What must be accurate', copy: 'The supplied inventory and access notes need to match the job so the hourly pricing remains fair and workable.' },
    ],
    'budget-removalists-adelaide': [
      { title: 'What protects the budget', copy: 'Clear scope, accurate access notes, and no hidden inventory are the best ways to keep a budget move predictable.' },
      { title: 'Where cheap becomes risky', copy: 'Weak inclusions, rushed handling, unclear cover wording, or unlisted access conditions can turn a low headline into poor value.' },
      { title: 'How ZQ positions value', copy: 'The goal is affordable moving options with careful handling, not a race to the lowest low-quality promise.' },
    ],
  };

  return cards[page.slug] || [];
}

function renderBreadcrumbMarkup(items) {
  return `<nav aria-label="Breadcrumb" class="breadcrumb"><ol>${items
    .map((item) => (item.href ? `<li><a href="${escapeAttribute(normalizeInternalHref(item.href))}">${escapeHtml(item.label)}</a></li>` : `<li>${escapeHtml(item.label)}</li>`))
    .join('')}</ol></nav>`;
}

function getHeroMediaNote(pageType) {
  switch (pageType) {
    case 'suburb':
      return {
        eyebrow: 'Local route planning',
        title: 'Suburb-level access matters before the quote is reviewed.',
        copy: 'Apartment access, stair carries, parking pressure, storage stops, and corridor timing all change the brief.',
      };
    case 'guide':
      return {
        eyebrow: 'Planning support',
        title: 'Use the guide to sharpen the move brief before you enquire.',
        copy: 'The goal is to turn pricing, access, and handling questions into a clearer quote request.',
      };
    default:
      return {
        eyebrow: 'Moving service',
        title: 'Quote quality improves when the move details are reviewed together.',
        copy: 'Addresses, property type, inventory mix, timing, and access notes should travel through the same brief.',
      };
  }
}

function renderHeroMedia(image, pageType) {
  const note = getHeroMediaNote(pageType);
  const noteMarkup = `<div class="page-hero-media-note">
  <span class="proof-label">${escapeHtml(note.eyebrow)}</span>
  <strong>${escapeHtml(note.title)}</strong>
  <p>${escapeHtml(note.copy)}</p>
</div>`;

  if (!image) {
    return `<div class="page-hero-media page-hero-media-stack">${noteMarkup}</div>`;
  }

  return `<div class="page-hero-media page-hero-media-stack">
  <figure class="media-frame" data-generated-module="hero-image">
    <img alt="${escapeAttribute(image.alt)}" decoding="async" fetchpriority="high" height="${escapeAttribute(image.height || 900)}" loading="eager" src="${escapeAttribute(image.path)}" width="${escapeAttribute(image.width || 1200)}" />
  </figure>
  ${noteMarkup}
</div>`;
}

function renderPageHero({ eyebrow, title, lead, supporting = [], points = [], primaryCta, secondaryCta, image, breadcrumbs, pageType }) {
  const heroTitle = buildHeroHeading(title, pageType);
  return `<section class="hero-shell page-hero-shell-premium" data-generated-module="hero-title">
  <div class="container">
    ${renderBreadcrumbMarkup(breadcrumbs)}
    <div class="page-hero-grid">
      <div class="page-hero-copy">
        <span class="eyebrow">${escapeHtml(eyebrow)}</span>
        <h1>${escapeHtml(heroTitle)}</h1>
        <p class="lead">${escapeHtml(lead)}</p>
        ${supporting.length > 0 ? `<div class="page-hero-support-grid">${supporting.map((item) => `<p class="field-note page-hero-support-note">${escapeHtml(item)}</p>`).join('')}</div>` : ''}
        ${points.length > 0 ? `<ul aria-label="${escapeAttribute(heroTitle)} highlights" class="route-meta route-meta-premium">
          ${points.map((item) => toVisibleText(item)).filter(Boolean).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>` : ''}
        <div class="cta-cluster" data-generated-cta="top" data-generated-page-type="${escapeAttribute(pageType)}">
          <a class="button button-primary hvr-grow" href="${escapeAttribute(normalizeInternalHref(primaryCta.href))}">${escapeHtml(primaryCta.label)}</a>
          <a class="button button-secondary hvr-grow" href="${escapeAttribute(normalizeInternalHref(secondaryCta.href))}">${escapeHtml(secondaryCta.label)}</a>
          ${secondaryCta.href === 'tel:+61433819989' ? '' : `<a class="button button-secondary hvr-pulse" href="tel:+61433819989">Call 0433 819 989</a>`}
        </div>
        <div class="cta-reassurance" aria-label="Quote reassurance">
          <p>Published hourly rates with applicable charges disclosed</p>
          <p>Fast response after brief review</p>
          <p>Planned around your actual move details</p>
        </div>
      </div>
      ${renderHeroMedia(image, pageType)}
    </div>
  </div>
</section>`;
}

function renderSectionHeading(eyebrow, heading, intro = '', headingId = '') {
  return `<div class="section-heading">
  <span class="eyebrow">${escapeHtml(eyebrow)}</span>
  <h2${headingId ? ` id="${escapeAttribute(headingId)}"` : ''}>${escapeHtml(normalizeGeneratedHeading(heading))}</h2>
  ${intro ? `<p>${escapeHtml(intro)}</p>` : ''}
</div>`;
}

function normalizeGeneratedHeading(heading = '') {
  return String(heading || '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^Questions people ask before using\s+/i, 'Questions Adelaide customers ask before move day: ')
    .replace(/^Questions people ask before booking\s+/i, 'Questions Adelaide customers ask before booking ')
    .replace(/^Questions people ask before locking in a local Adelaide move\.?/i, 'Questions Adelaide customers ask before move day.')
    .replace(/^Questions people ask before approving an interstate Adelaide move\.?/i, 'Questions Adelaide customers ask before an interstate move.')
    .replace(/^Service paths that support\s+/i, 'Service links that support ');
}

function buildHeroHeading(title, pageType) {
  let heading = cleanupSeoPhraseRepeats(title).replace(/\s*\|\s*ZQ Removals$/i, '').trim();
  heading = heading.replace(/\s*\|\s*(Moving Quote|Local Adelaide Removalists|Direct Interstate Moving|Urgent & Last Minute Movers|Professional Local Experts|Fast Service & Clear Pricing|Fast & Clear Pricing)$/i, '').trim();
  heading = heading.split(/\s*\|\s*/)[0]?.trim() || heading;
  heading = heading.replace(/\s+\bfor\b\s+the\b.*$/i, '').trim();
  heading = heading.replace(/\s+\bwith\b\s+clear\b.*$/i, '').trim();

  if (heading.length > 60) {
    heading = heading
      .replace(/\s+for\s+(city apartments, offices, and tower relocations|coastal apartments, homes, and beachside moves|terraces, townhouses, and eastern corridor moves|homes, storage transfers, and northern Adelaide moves|house moves, units, and organised northside relocations|house moves, units, and southern Adelaide relocations|modern homes, apartments, and northern relocations)$/i, '')
      .replace(/\s+for\s+(.*)$/i, '')
      .trim();
  }

  if (heading.length > 60) {
    heading = heading
      .replace(/\s+(Adelaide|SA|VIC|NSW|QLD)\b/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  return heading || String(title || '').trim();
}

function shouldRenderConversionNudge(module = '') {
  const safeModule = String(module || '');
  return ['local-intro', 'local-suburb-intro', 'commercial-intro', 'guide-purpose'].includes(safeModule)
    || safeModule.endsWith('-intro');
}

// Rate lines for the quote nudge: all three packages, large-truck only on office, commercial and interstate pages, and
// none on piano pages (piano moves are assessed case by case, without a package price).
function reassuranceRateLines(ratePath = '') {
  if (/piano/i.test(ratePath)) return [];
  const large = [`Large truck, 2 men: ${movingRates.twoMenAndTruckCompact}`, `Large truck, 3 men: ${movingRates.threeMenAndTruckCompact}`];
  if (isIndividuallyAssessedPath(ratePath)) {
    return [...large, `Hourly moves only: ${movingRates.policyCompact} Individually assessed work follows the written quote.`];
  }
  return [`Small truck: ${movingRates.smallTruckCompact}`, ...large, movingRates.policyCompact];
}

function renderTextSection({ id = '', module, eyebrow, heading, intro = '', paragraphs = [], links = [], soft = false, ratePath = '' }) {
  const conversionNudge = shouldRenderConversionNudge(module)
    ? `<div class="conversion-cta-block" data-generated-cta="mid" data-generated-module="${escapeAttribute(module)}">
  <span class="eyebrow">${escapeHtml('Calculate Move Cost')}</span>
  <h3>${escapeHtml('Request an Adelaide Moving Quote')}</h3>
  <p>${escapeHtml('Compare pricing with a clear brief: route, access, inventory, packing needs, and timing reviewed before booking.')}</p>
  <div class="cta-cluster">
    <a class="button button-primary hvr-grow" href="/contact-us/#quote-form">${escapeHtml('Request a Free Quote')}</a>
    <a class="button button-secondary hvr-pulse" href="tel:+61433819989">${escapeHtml('Call Specialist Now')}</a>
  </div>
  <div class="cta-reassurance" aria-label="Quote reassurance">
    ${reassuranceRateLines(ratePath).map((line) => `<p>${escapeHtml(line)}</p>`).join('\n    ')}
    <p>Fast response after brief review</p>
    <p>Planned around your actual move details</p>
  </div>
</div>`
    : '';

  return `<section${id ? ` id="${escapeAttribute(id)}"` : ''} class="section${soft ? ' section-soft' : ''}" data-generated-module="${escapeAttribute(module)}">
  <div class="container">
    ${renderSectionHeading(eyebrow, heading, intro)}
    ${paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}
    ${links.length ? `<ul class="bullet-list">${renderLinkListItems(links)}</ul>
    ` : ''}${conversionNudge}
  </div>
</section>`;
}

function renderTimelineSection({ id = '', module, eyebrow, heading, intro = '', steps = [], soft = false }) {
  return `<section${id ? ` id="${escapeAttribute(id)}"` : ''} class="section${soft ? ' section-soft' : ''}" data-generated-module="${escapeAttribute(module)}">
  <div class="container">
    ${renderSectionHeading(eyebrow, heading, intro)}
    <div class="timeline-grid">
      ${steps
        .map(
          (step, index) => `<article class="timeline-card">
        <small>Step ${String(index + 1).padStart(2, '0')}</small>
        <h3>${escapeHtml(step.title)}</h3>
        <p>${escapeHtml(step.copy)}</p>
        ${Array.isArray(step.points) && step.points.length > 0 ? `<ul>${step.points.map((point) => toVisibleText(point)).filter(Boolean).map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul>` : ''}
      </article>`,
        )
        .join('')}
    </div>
  </div>
</section>`;
}

const movingPlannerMilestones = {
  '4-weeks-book-and-declutter': { category: 'Booking & access', offset: -28, timing: 'Start by' },
  '2-3-weeks-pack-and-notify': { category: 'Packing & utilities', offset: -21, timing: 'Start around' },
  '1-week-finish-and-confirm': { category: 'Packing & access', offset: -7, timing: 'Start by' },
  'essentials-box': { category: 'Packing', offset: -1, timing: 'Pack by' },
  'moving-day': { category: 'Moving day', offset: 0, timing: 'On' },
  'after-the-move': { category: 'Handover', offset: 1, timing: 'From' },
};

function renderMovingPlannerCard(card) {
  const key = slugify(card.title);
  const milestone = movingPlannerMilestones[key];
  const resource = {
    '4-weeks-book-and-declutter': '<a href="/adelaide-moving-guides/apartment-moving-tips-adelaide/">Plan lift and loading dock access</a>',
    '2-3-weeks-pack-and-notify': '<a href="/packing-services-adelaide/#packing-estimator">Estimate your packing materials</a>',
  }[key];
  return `<article class="value-card" data-moving-planner-card>
    ${milestone ? `<span class="eyebrow">${escapeHtml(milestone.category)}</span>` : ''}
    <h3>${escapeHtml(card.title)}</h3>
    ${milestone ? `<p data-moving-planner-target data-day-offset="${milestone.offset}" hidden>${escapeHtml(milestone.timing)} <time></time></p>` : ''}
    <p>${escapeHtml(card.copy)}</p>
    ${Array.isArray(card.points) && card.points.length > 0 ? `<ul>${card.points.map((point) => toVisibleText(point)).filter(Boolean).map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul>` : ''}
    ${resource ? `<p>${resource}</p>` : ''}
    <label class="button button-secondary" data-moving-checklist-control hidden><input type="checkbox" value="${escapeAttribute(key)}" aria-label="Mark complete: ${escapeAttribute(card.title)}" /> Mark complete</label>
    <p data-moving-planner-print-state hidden></p>
  </article>`;
}

function renderValueCardSection({ id = '', module, eyebrow, heading, intro = '', cards = [], soft = false, checkable = false }) {
  return `<section${id ? ` id="${escapeAttribute(id)}"` : ''} class="section${soft ? ' section-soft' : ''}" data-generated-module="${escapeAttribute(module)}"${checkable ? ' data-moving-checklist aria-labelledby="guide-practical-planning-title"' : ''}>
  <div class="container">
    ${renderSectionHeading(eyebrow, heading, intro, checkable ? 'guide-practical-planning-title' : '')}
    ${checkable ? `<div data-moving-checklist-summary hidden>
      <p class="eyebrow" data-moving-planner-print-heading>Adelaide moving preparation plan</p>
      <div class="moving-planner-dashboard">
        <div class="moving-planner-date" data-moving-planner-date-controls>
          <label for="moving-planner-date">Moving date <span>(optional)</span></label>
          <input id="moving-planner-date" type="date" min="0001-01-29" max="9999-12-30" aria-describedby="moving-planner-date-help" />
          <p id="moving-planner-date-help" aria-live="polite">Pick a date to see suggested milestones for the tasks below.</p>
        </div>
        <div>
          <p role="status" data-moving-checklist-progress>0 of ${cards.length} steps complete</p>
          <progress aria-label="Checklist completion" value="0" max="${cards.length}"></progress>
        </div>
      </div>
      <p data-moving-planner-print-date hidden><strong>Moving date:</strong> <time></time></p>
      <p data-moving-checklist-storage>Your moving date and progress are saved in this browser only. They are not sent with your enquiry.</p>
      <div class="cta-cluster" data-moving-planner-actions>
        <button type="button" class="button button-secondary" data-moving-checklist-reset aria-describedby="moving-planner-reset-help">Reset checklist</button>
        <button type="button" class="button button-secondary" data-moving-planner-print>Print plan</button>
        <a class="button button-secondary" href="/#calculator">Estimate your truck size</a>
      </div>
      <span id="moving-planner-reset-help" hidden>Clears your moving date and completed tasks on this browser.</span>
    </div>` : ''}
    <div class="value-grid">
      ${cards
        .map(
          (card) => checkable ? renderMovingPlannerCard(card) : `<article class="value-card">
        <h3>${escapeHtml(card.title)}</h3>
        <p>${escapeHtml(card.copy)}</p>
        ${Array.isArray(card.points) && card.points.length > 0 ? `<ul>${card.points.map((point) => toVisibleText(point)).filter(Boolean).map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul>` : ''}
      </article>`,
        )
        .join('')}
    </div>
  </div>
  ${checkable ? movingPlannerEnhancement : ''}
</section>`;
}

const movingPlannerEnhancement = `<style>
  [data-moving-checklist] [data-moving-checklist-summary]:not([hidden]) {
    margin-block:1.25rem 1.75rem; padding:clamp(.75rem,3vw,1.5rem);
    background:var(--surface-light,#fff); color:var(--text-on-light,#102b43);
    border:1px solid var(--border-on-light,#76664f); border-top:3px solid var(--brand-accent,#ff8a3d);
    border-radius:.75rem;
  }
  [data-moving-checklist] .moving-planner-dashboard {
    display:grid; gap:1rem; padding-block-end:1rem;
  }
  @media (min-width:48rem) {
    [data-moving-checklist] .moving-planner-dashboard { grid-template-columns:1.2fr 1fr; align-items:center }
  }
  [data-moving-checklist] .moving-planner-date {
    display:grid; gap:.4rem; justify-items:start; font-weight:600;
  }
  [data-moving-checklist] .moving-planner-date p { margin:0; font-weight:400 }
  [data-moving-checklist] input[type=date] {
    box-sizing:border-box; min-height:2.75rem; max-width:100%; padding:.5rem;
    border:1px solid currentColor; border-radius:.35rem; font:inherit;
    background:var(--input-bg,#fff); color:var(--input-text,#102b43);
  }
  [data-moving-checklist] input[type=checkbox] {
    inline-size:1.15rem; block-size:1.15rem; flex:none; accent-color:var(--feedback-success-on-light,#176b42);
  }
  [data-moving-checklist] :is(input,button,a):focus-visible {
    outline:2px solid var(--focus-on-light,#175f50); outline-offset:3px;
  }
  [data-moving-checklist] progress { width:min(100%,22rem); accent-color:var(--feedback-success-on-light,#176b42) }
  [data-moving-checklist] [data-moving-planner-card] {
    border-inline-start:3px solid var(--brand-accent,#ff8a3d);
  }
  [data-moving-checklist] [data-moving-planner-card][data-complete] {
    border-inline-start-color:var(--feedback-success-on-light,#176b42);
  }
  @media (prefers-reduced-motion:no-preference) {
    [data-moving-checklist] [data-moving-planner-card] { transition:border-inline-start-color 180ms ease-out }
    [data-moving-checklist] progress::-webkit-progress-value { transition:width 180ms ease-out }
  }
  [data-moving-checklist] [data-moving-planner-target] { font-weight:700 }
  [data-moving-checklist] :is([data-moving-planner-print-state],[data-moving-planner-print-date],[data-moving-planner-print-heading]) {
    display:none;
  }
  @media print {
    body:has([data-moving-checklist]) :is(.site-header,.site-footer,[data-consent-banner],.sticky-mobile-cta) {
      display:none !important;
    }
    main:has(>[data-moving-checklist]) > :not([data-moving-checklist]) { display:none !important }
    [data-moving-checklist] :is([data-moving-planner-date-controls],[data-moving-planner-actions],
      [data-moving-checklist-storage],[data-moving-checklist-control],progress) { display:none !important }
    [data-moving-checklist] :is([data-moving-planner-print-state],[data-moving-planner-print-date],[data-moving-planner-print-heading]):not([hidden]) {
      display:block;
    }
    [data-moving-checklist] .value-grid { display:block }
    [data-moving-checklist] .value-card { break-inside:avoid; color:#111; background:#fff }
    [data-moving-checklist] .moving-planner-dashboard { display:block; padding:0 }
  }
</style>
<script>
(() => {
  const section = document.currentScript.closest('[data-moving-checklist]');
  const controls = [...section.querySelectorAll('[data-moving-checklist-control]')];
  const steps = controls.map(label => label.querySelector('input'));
  const progress = section.querySelector('[data-moving-checklist-progress]');
  const progressMeter = section.querySelector('progress');
  const storageNote = section.querySelector('[data-moving-checklist-storage]');
  const dateInput = section.querySelector('#moving-planner-date');
  const dateHelp = section.querySelector('#moving-planner-date-help');
  const dateSummary = section.querySelector('[data-moving-planner-print-date]');
  const targets = [...section.querySelectorAll('[data-moving-planner-target]')];
  const printStates = [...section.querySelectorAll('[data-moving-planner-print-state]')];
  const checklistKey = 'zq-moving-checklist-v1';
  const dateKey = 'zq-moving-planner-date-v1';
  const storageAvailable = { [checklistKey]: true, [dateKey]: true };
  const defaultNote = storageNote.textContent;
  const defaultDateHelp = dateHelp.textContent;
  const dateFormat = new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  function storageStatus() {
    storageNote.textContent = Object.values(storageAvailable).every(Boolean) ? defaultNote : 'Your plan is available on this page, but could not be saved in this browser.';
  }
  function parseDate(value) {
    if (typeof value !== 'string' || value.length !== 10 || value < '0001-01-29' || value >= '9999-12-31') return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : false;
  }
  function save(key, value) {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
      storageAvailable[key] = true;
    } catch {
      storageAvailable[key] = false;
    }
  }
  let saved = [];
  try {
    const stored = JSON.parse(localStorage.getItem(checklistKey) || '[]');
    if (Array.isArray(stored)) saved = stored;
  } catch {
    storageAvailable[checklistKey] = false;
  }
  try {
    const storedDate = localStorage.getItem(dateKey);
    if (parseDate(storedDate)) dateInput.value = storedDate;
  } catch {
    storageAvailable[dateKey] = false;
  }
  steps.forEach(step => { step.checked = saved.includes(step.value); });
  function updateProgress() {
    const completed = steps.filter(step => step.checked).map(step => step.value);
    progress.textContent = completed.length + ' of ' + steps.length + ' steps complete';
    progressMeter.value = completed.length;
    printStates.forEach((state, index) => {
      const complete = steps[index].checked;
      state.closest('[data-moving-planner-card]').toggleAttribute('data-complete', complete);
      state.textContent = complete ? 'Complete' : 'To do';
      state.hidden = false;
    });
    return completed;
  }
  function showDate(element, date) {
    element.hidden = !date;
    if (!date) return;
    const time = element.querySelector('time');
    time.dateTime = date.toISOString().slice(0, 10);
    time.textContent = dateFormat.format(date);
  }
  function updateTimeline() {
    const date = parseDate(dateInput.value);
    dateHelp.textContent = date ? 'Suggested milestones are shown with the related tasks below.'
      : dateInput.value ? 'Choose a valid date to calculate these milestones.' : defaultDateHelp;
    showDate(dateSummary, date);
    targets.forEach(target => {
      const milestone = date && new Date(date.getTime());
      if (milestone) milestone.setUTCDate(milestone.getUTCDate() + Number(target.dataset.dayOffset));
      showDate(target, milestone);
    });
    return date ? dateInput.value : '';
  }
  steps.forEach(step => step.addEventListener('change', () => {
    const completed = updateProgress();
    save(checklistKey, completed.length ? JSON.stringify(completed) : '');
    storageStatus();
  }));
  dateInput.addEventListener('input', () => {
    const date = updateTimeline();
    save(dateKey, date);
    storageStatus();
  });
  section.querySelector('[data-moving-checklist-reset]').addEventListener('click', () => {
    steps.forEach(step => { step.checked = false; });
    dateInput.value = '';
    updateProgress();
    updateTimeline();
    save(checklistKey, '');
    save(dateKey, '');
    storageStatus();
  });
  section.querySelector('[data-moving-planner-print]').addEventListener('click', () => window.print());
  updateProgress();
  updateTimeline();
  storageStatus();
  controls.forEach(label => { label.hidden = false; });
  section.querySelector('[data-moving-checklist-summary]').hidden = false;
})();
</script>`;

function renderRouteCardSection({ id = '', module, eyebrow, heading, intro = '', cards = [], soft = false }) {
  let hoverClass = '';
  if (module === 'related-services') {
    hoverClass = ' hvr-grow-shadow';
  } else if (module === 'sibling-routes' || module === 'required-route-links' || module === 'related-guides') {
    hoverClass = ' hvr-float';
  }

  return `<section${id ? ` id="${escapeAttribute(id)}"` : ''} class="section${soft ? ' section-soft' : ''}" data-generated-module="${escapeAttribute(module)}">
  <div class="container">
    ${renderSectionHeading(eyebrow, heading, intro)}
    <div class="route-grid">
      ${cards
        .map(
          (card) => `<article class="route-card${hoverClass}">
        <small>${escapeHtml(card.eyebrow)}</small>
        <h3>${escapeHtml(card.title)}</h3>
        <p>${escapeHtml(card.copy)}</p>
        <a class="button-link" href="${escapeAttribute(normalizeInternalHref(card.href))}">${escapeHtml(card.cta)}</a>
      </article>`,
        )
        .join('')}
    </div>
  </div>
</section>`;
}

function renderFaqSectionBlock({ id = '', module, eyebrow, heading, intro = '', items = [] }) {
  return `<section${id ? ` id="${escapeAttribute(id)}"` : ''} class="section section-split" data-generated-module="${escapeAttribute(module)}">
  <div class="container">
    ${renderSectionHeading(eyebrow, heading, intro)}
    <div class="faq-list">
      ${items
        .map(
          (item) => `<article class="faq-item" itemscope itemtype="https://schema.org/Question">
        <h3 class="faq-question" itemprop="name">${escapeHtml(item.question)}</h3>
        <div class="faq-answer" itemprop="acceptedAnswer" itemscope itemtype="https://schema.org/Answer">
          <div itemprop="text"><p>${escapeHtml(item.answer)}</p></div>
        </div>
      </article>`,
        )
        .join('')}
    </div>
  </div>
</section>`;
}

function renderQuoteStrip({ id = '', eyebrow, heading, copy, primaryCta, secondaryCta, pageType }) {
  return `<section${id ? ` id="${escapeAttribute(id)}"` : ''} class="section" data-generated-module="bottom-cta">
  <div class="container">
    <div class="quote-strip quote-strip-premium">
      <div class="quote-strip-content">
        ${renderSectionHeading(eyebrow, heading, copy)}
        <div class="cta-reassurance" aria-label="Quote reassurance">
          <p>Moving options based on the confirmed scope</p>
          <p>Fast response after brief review</p>
          <p>Planned around your actual move details</p>
        </div>
      </div>
      <div class="cta-cluster" data-generated-cta="bottom" data-generated-page-type="${escapeAttribute(pageType)}">
        <a class="button button-primary hvr-grow" href="${escapeAttribute(normalizeInternalHref(primaryCta.href))}">${escapeHtml(primaryCta.label)}</a>
        <a class="button button-secondary hvr-grow" href="${escapeAttribute(normalizeInternalHref(secondaryCta.href))}">${escapeHtml(secondaryCta.label)}</a>
        ${secondaryCta.href === 'tel:+61433819989' ? '' : `<a class="button button-secondary hvr-pulse" href="tel:+61433819989">Call 0433 819 989</a>`}
      </div>
    </div>
  </div>
</section>`;
}

function renderSemrushQuoteSupport(page) {
  const targetSlugs = new Set([
    'cheap-removalists-adelaide',
    'affordable-removalists-adelaide',
    'removalist-cost-adelaide',
    'moving-quotes-adelaide',
  ]);
  if (!targetSlugs.has(page.slug)) return '';

  let html = `<section class="section section-soft" data-semrush-answer-block="quote-cost">
  <div class="container">
    ${renderSectionHeading(
      'Quick quote answers',
      'What should an Adelaide moving quote include?',
      'A useful quote brief lists the route, inventory, stairs or lifts, parking and carry distance, large furniture, packing support, and preferred timing before a moving option is reviewed.',
    )}
    <p>These details help compare affordable and moving options without assuming every lower-cost move has the same scope.</p>
  </div>
</section>`;

  if (page.slug === 'affordable-removalists-adelaide') {
    html += `
<section class="section">
  <div class="container">
    ${renderSectionHeading(
      'Value & Trust',
      'Affordable Removals with Premium Care',
      'We believe budget-friendly moving should never mean cutting corners. ZQ Removals combines competitive pricing with high-quality service standards to give you a smooth, stress-free move.'
    )}
    <div class="value-grid">
      <article class="value-card">
        <h3>Local Adelaide Team</h3>
        <p>Our experienced, friendly local movers know Adelaide's corridors and access routes inside out, ensuring efficient transitions.</p>
      </article>
      <article class="value-card">
        <h3>Clear Move Planning</h3>
        <p>We discuss the moving scope, access conditions and available cover details before your booking is confirmed.</p>
      </article>
      <article class="value-card">
        <h3>Transparent Pricing</h3>
        <p>We provide clear quotes based on your exact inventory and access details, so you can plan the move with confidence.</p>
      </article>
      <article class="value-card">
        <h3>Confirm applicable charges</h3>
        <p>We explain applicable charges, access requirements and timing before the move is confirmed.</p>
      </article>
    </div>
  </div>
</section>`;
  }

  return html;
}

function renderGuideTocSection({ title, intentProfile = null }) {
  const visibleTitle = cleanVisibleTitle(title);
  const items = [
    ['#guide-purpose', 'Overview'],
    ['#guide-practical-planning', 'Practical checklist'],
    ['#guide-service-paths', 'Related services'],
    ['#guide-suburb-context', 'Local area notes'],
    ['#guide-faq', 'Common questions'],
    ['#guide-quote-next-step', 'Get a quote'],
  ];

  return `<section class="section section-soft" data-generated-module="guide-toc" data-seo-v5-toc="true">
  <div class="container">
    ${renderSectionHeading(
      'Guide contents',
      `In this guide`,
      '',
    )}
    <nav aria-label="Guide contents">
      <ul class="trust-chips">
${items.map(([href, label]) => `        <li><a href="${escapeAttribute(href)}">${escapeHtml(label)}</a></li>`).join('\n')}
      </ul>
    </nav>
  </div>
</section>`;
}

export function getGeneratedPages() {
  const pages = [];

  pages.push(makeStaticPage({
    output: 'seo-v4/overview/index.html',
    title: buildTitle('ZQ SEO V4 Overview'),
    description: buildDescription('Central SEO architecture overview for scalable Adelaide service, suburb, guide, and interstate pages.'),
    canonical: buildCanonical('/seo-v4/overview/'),
    contentHtml: renderOverviewPage(),
    robots: 'noindex,follow',
    extra: true,
  }));

  for (const [slug, suburb, region, clusterKey, logisticsLabel, intents = {}] of suburbData) {
    pages.push(makeSuburbPage({ slug, suburb, region, clusterKey, logisticsLabel, intents }));

    if (intents.hasOffice) {
      pages.push(makeServiceSuburbPage({ service: 'office-removals', slug, suburb, region, clusterKey, logisticsLabel }));
    }
    if (intents.hasPacking) {
      pages.push(makeServiceSuburbPage({ service: 'packing-services', slug, suburb, region, clusterKey, logisticsLabel }));
    }
    if (intents.hasApartment) {
      pages.push(makeServiceSuburbPage({ service: 'apartment-removalists', slug, suburb, region, clusterKey, logisticsLabel }));
    }
  }

  pages.push({
    output: 'removalists-queens-park/index.html', layout: 'standard',
    title: 'Queens Park NSW to Adelaide Moves | ZQ Removals',
    description: 'Planning a move from Queens Park NSW to Adelaide? Discuss inventory, pickup access and Adelaide delivery details with ZQ Removals before booking.',
    canonical: buildCanonical('/removalists-queens-park/'), robots: seoConfig.robots,
    ogImage: seoConfig.defaultOgImage, twitterImage: seoConfig.defaultOgImage,
    contentHtml: `<main id="main-content"><section class="hero-shell"><div class="container"><span class="eyebrow">Sydney to Adelaide enquiries</span><h1>Moving from Queens Park NSW to Adelaide</h1><p class="lead">Queens Park is in Sydney, NSW. This page is for an interstate move connecting Queens Park with Adelaide.</p><p>Send your pickup and delivery addresses, moving date, furniture and box list, and any packing requirements. Include stairs, parking restrictions and the distance from the loading point at both ends. Confirm route suitability, timing and charges with ZQ Removals before booking.</p><p><a href="/interstate-removals-adelaide/">Interstate removals to and from Adelaide</a></p><div class="cta-cluster"><a class="button button-primary" href="/contact-us/#quote-form">Request an interstate quote</a><a class="button button-secondary" href="tel:+61433819989">Call 0433 819 989</a></div></div></section>${renderSuburbMoveBrief('queens-park')}</main>`,
    jsonLd: [JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', url: buildCanonical('/removalists-queens-park/'), name: 'Queens Park NSW to Adelaide Moves', description: 'Interstate move enquiries from Queens Park NSW to Adelaide.' })],
  });

  for (const route of interstateRouteData) {
    pages.push(makeInterstateRoutePage(route));
  }

  for (const route of localRoutePairs) {
    const page = makeLocalRoutePage(route);
    if (page) pages.push(page);
  }

  for (const comparison of comparisonData) {
    pages.push(makeComparisonPage(comparison));
  }

  for (const competitor of competitorAlternativeData) {
    pages.push(makeCompetitorAlternativePage(competitor));
  }

  pages.push(makeRedirectPage({
    output: 'adelaide-to-melbourne-removals/index.html',
    canonical: buildCanonical('/adelaide-to-melbourne-removalists/'),
    title: buildTitle('Adelaide to Melbourne Removals Redirect'),
    description: buildDescription('This Adelaide to Melbourne removals alias now redirects to the canonical Adelaide to Melbourne removalists page.'),
    destinationPath: '/adelaide-to-melbourne-removalists/',
  }));

  pages.push(makeRedirectPage({
    output: 'removalists-northern-suburbs-adelaide/index.html',
    canonical: buildCanonical('/removalists-northern-adelaide/'),
    title: buildTitle('Northern Suburbs Adelaide Removalists Redirect'),
    description: buildDescription('Redirecting to our canonical northern Adelaide removalists page.'),
    destinationPath: '/removalists-northern-adelaide/',
  }));

  pages.push(makeRedirectPage({
    output: 'adelaide-to-sydney-removals/index.html',
    canonical: buildCanonical('/adelaide-to-sydney-removalists/'),
    title: buildTitle('Adelaide to Sydney Removals Redirect'),
    description: buildDescription('This Adelaide to Sydney removals alias now redirects to the canonical Adelaide to Sydney removalists page.'),
    destinationPath: '/adelaide-to-sydney-removalists/',
  }));

  pages.push(makeRedirectPage({
    output: 'adelaide-to-brisbane-removalists/index.html',
    canonical: buildCanonical('/adelaide-to-brisbane-removals/'),
    title: buildTitle('Adelaide to Brisbane Removals Redirect'),
    description: buildDescription('This Adelaide to Brisbane removalists alias now redirects to the canonical Adelaide to Brisbane removals page.'),
    destinationPath: '/adelaide-to-brisbane-removals/',
  }));

  pages.push(makeRedirectPage({
    output: 'removalists-semore/index.html',
    canonical: buildCanonical('/removalists-semaphore/'),
    title: buildTitle('Semaphore Removalists Redirect'),
    description: buildDescription('Legacy typo redirect for the Semaphore removals page.'),
    destinationPath: '/removalists-semaphore/',
  }));

  const canonicalCostGuidePath = '/adelaide-moving-guides/removalists-cost-adelaide/';
  pages.push(makeRedirectPage({
    output: 'adelaide-moving-guides/removalist-cost-adelaide/index.html',
    canonical: buildCanonical(canonicalCostGuidePath),
    title: buildTitle('Removalist Cost Adelaide Guide Redirect'),
    description: buildDescription('This singular cost-guide URL now redirects to the canonical Adelaide removalists cost guide.'),
    destinationPath: canonicalCostGuidePath,
  }));

  pages.push(makeRedirectPage({
    output: 'contact/index.html',
    canonical: buildCanonical('/contact-us/'),
    title: buildTitle('Contact ZQ Removals Redirect'),
    description: buildDescription('Redirecting to the canonical contact us page.'),
    destinationPath: '/contact-us/',
  }));

  pages.push(makeRedirectPage({
    output: 'blog/index.html',
    canonical: buildCanonical('/adelaide-moving-guides/'),
    title: buildTitle('ZQ Removals Moving Blog Redirect'),
    description: buildDescription('Redirecting to our canonical Adelaide moving guides and blog.'),
    destinationPath: '/adelaide-moving-guides/',
  }));

  pages.push(makeRedirectPage({
    output: 'last-minute-removals-adelaide/index.html',
    canonical: buildCanonical('/last-minute-removalists-adelaide/'),
    title: buildTitle('Last Minute Removals Adelaide Redirect'),
    description: buildDescription('Redirecting to our canonical last-minute Adelaide removalists page.'),
    destinationPath: '/last-minute-removalists-adelaide/',
  }));

  pages.push(makeRedirectPage({
    output: 'cbd-apartment-removals-adelaide/index.html',
    canonical: buildCanonical('/apartment-removalists-adelaide/'),
    title: buildTitle('CBD Apartment Removals Adelaide Redirect'),
    description: buildDescription('Redirecting to our canonical Adelaide apartment removalists page.'),
    destinationPath: '/apartment-removalists-adelaide/',
  }));

  pages.push(makeRedirectPage({
    output: 'services/office-removalists-adelaide/index.html',
    canonical: buildCanonical('/office-removals-adelaide/'),
    title: buildTitle('Office Removalists Adelaide Redirect'),
    description: buildDescription('Redirecting to our canonical Adelaide office removals page.'),
    destinationPath: '/office-removals-adelaide/',
  }));

  for (const [slug, title, topic, type, basePath] of guideTopics) {
    const normalizedBasePath = basePath || 'adelaide-moving-guides';
    if (normalizedBasePath === 'adelaide-moving-guides' && slug === 'removalist-cost-adelaide') {
      continue;
    }
    pages.push(makeGuidePage({ slug, title, topic, type, basePath }));
  }

  for (const page of commercialPages) {
    pages.push(makeCommercialPage(page));
  }

  // Semrush position tracking showed the canonical pages outperforming these
  // aliases. Keep one indexable URL for each intent so relevance and link
  // signals are not split across near-duplicate pages.
  pages.push(makeRedirectPage({
    output: 'office-relocation-adelaide/index.html',
    canonical: buildCanonical('/office-removals-adelaide/'),
    title: buildTitle('Office Relocation Adelaide Redirect'),
    description: buildDescription('Redirecting to the canonical Adelaide office removals and business relocation page.'),
    destinationPath: '/office-removals-adelaide/',
  }));

  pages.push(makeRedirectPage({
    output: 'services/office-removals-adelaide/index.html',
    canonical: buildCanonical('/office-removals-adelaide/'),
    title: buildTitle('Office Removals Adelaide Redirect'),
    description: buildDescription('Redirecting to the canonical Adelaide office removals and business relocation page.'),
    destinationPath: '/office-removals-adelaide/',
  }));

  const gscCannibalisationAliases = [
    ['services/house-removals-adelaide/index.html', '/house-removals-adelaide/', 'House Removals Adelaide'],
    ['services/packing-services-adelaide/index.html', '/packing-services-adelaide/', 'Packing Services Adelaide'],
    ['services/interstate-removals-adelaide/index.html', '/interstate-removals-adelaide/', 'Interstate Removals Adelaide'],
    ['services/interstate-removalists-adelaide/index.html', '/interstate-removals-adelaide/', 'Interstate Removalists Adelaide'],
    ['services/apartment-removals-adelaide/index.html', '/apartment-removalists-adelaide/', 'Apartment Removals Adelaide'],
    ['services/furniture-removals-adelaide/index.html', '/furniture-removalists-adelaide/', 'Furniture Removals Adelaide'],
    ['furniture-removals-adelaide/index.html', '/furniture-removalists-adelaide/', 'Furniture Removals Adelaide'],
    ['movers-and-packers-adelaide/index.html', '/adelaide-movers-and-packers/', 'Movers and Packers Adelaide'],
  ];

  for (const [output, destinationPath, label] of gscCannibalisationAliases) {
    pages.push(makeRedirectPage({
      output,
      canonical: buildCanonical(destinationPath),
      title: buildTitle(`${label} Redirect`),
      description: buildDescription(`Redirecting to the canonical ${label.toLowerCase()} page.`),
      destinationPath,
    }));
  }

  pages.push(makeRedirectPage({
    output: 'affordable-removalists-adelaide/index.html',
    canonical: buildCanonical('/cheap-removalists-adelaide/'),
    title: buildTitle('Affordable Removalists Adelaide Redirect'),
    description: buildDescription('Redirecting to the canonical Adelaide lower-cost moving and quote-planning page.'),
    destinationPath: '/cheap-removalists-adelaide/',
  }));

  return pages.filter((page) => !VERIFIED_REDIRECT_SOURCE_PATHS.has(canonicalPathForRedirectCheck(page.canonical)));
}

// --- SEO route consolidation -------------------------------------------------
// URLs in zq-redirects-verified.json are folded into a surviving canonical page
// by a 301 in vercel.json, so they must not be generated (keeps them out of the
// sitemap, internal-link targets, llms.txt and route-coverage in one pass).
// Deferred redirects (manual review + manifest conflicts) stay live and are NOT
// listed here — see scripts/seo-redirects-build.mjs.
function canonicalPathForRedirectCheck(url) {
  let p = String(url || '');
  try { p = new URL(p).pathname; } catch { /* already a path */ }
  if (!p.startsWith('/')) p = `/${p}`;
  if (!p.endsWith('/') && !/\.[a-z0-9]+$/i.test(p)) p += '/';
  return p;
}
const VERIFIED_REDIRECT_SOURCE_PATHS = new Set(
  (() => {
    const candidates = [];
    try { candidates.push(fileURLToPath(new URL('./zq-redirects-verified.json', import.meta.url))); } catch { /* bundler */ }
    try { candidates.push(nodePath.join(process.cwd(), 'site-src', 'data', 'zq-redirects-verified.json')); } catch { /* no cwd */ }
    for (const file of candidates) {
      try {
        return JSON.parse(readFileSync(file, 'utf8')).map((entry) => canonicalPathForRedirectCheck(entry.source));
      } catch { /* try next */ }
    }
    throw new Error('zq-redirects-verified.json not found (run: node scripts/seo-redirects-build.mjs)');
  })(),
);

const GENERATED_LASTMOD_SOURCES = [
  'site-src/data/seo-v4.mjs',
  'site-src/data/zq-blog-guides.mjs',
  'site-src/data/zq-internal-links.mjs',
  'site-src/data/zq-seo-pages.mjs',
  'site-src/data/zq-services.mjs',
  'site-src/data/zq-suburbs.mjs',
  'scripts/build-site.mjs',
];

// These dates come from the commits that first published each surviving
// generated guide. Keep them explicit so Article schema remains truthful and
// reproducible instead of changing whenever a build runs.
const GENERATED_GUIDE_DATES = new Map([
  ['apartment-moving-tips-adelaide', { published: '2026-05-09', modified: '2026-05-09' }],
  ['best-time-to-book-removalists-adelaide', { published: '2026-05-09', modified: '2026-05-09' }],
  ['how-much-do-removalists-cost-adelaide', { published: '2026-05-09', modified: '2026-05-09' }],
  ['how-to-prepare-furniture-for-moving', { published: '2026-05-09', modified: '2026-05-09' }],
  ['how-to-choose-removalists-adelaide', { published: '2026-05-23', modified: '2026-05-23' }],
  ['moving-house-checklist-adelaide', { published: '2026-05-23', modified: '2026-08-29' }],
]);

function makeStaticPage(page) {
  return {
    output: page.output,
    layout: 'standard',
    generatedKind: page.generatedKind || 'overview',
    title: page.title,
    description: page.description,
    canonical: page.canonical,
    robots: page.robots || seoConfig.robots,
    ogTitle: page.title,
    ogDescription: page.description,
    ogUrl: page.canonical,
    ogImage: DEFAULT_OG_IMAGE,
    twitterTitle: page.title,
    twitterDescription: page.description,
    twitterImage: DEFAULT_OG_IMAGE,
    jsonLd: [JSON.stringify(buildBreadcrumbSchema([{ name: 'Home', url: SITE_URL }], page.canonical))],
    contentHtml: page.contentHtml,
    lastmodSources: page.lastmodSources || GENERATED_LASTMOD_SOURCES,
    extra: page.extra,
  };
}

export function isVerifiedRedirectSource(page) {
  return VERIFIED_REDIRECT_SOURCE_PATHS.has(
    canonicalPathForRedirectCheck(page && (page.canonical || page.output ? (page.canonical || `/${String(page.output).replace(/index\.html$/, '')}`) : '')),
  );
}

function makeRedirectPage({ output, canonical, title, description, destinationPath }) {
  return {
    output,
    layout: 'redirect',
    generatedKind: 'redirect',
    title,
    description,
    canonical,
    robots: 'noindex,follow',
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonical,
    ogImage: DEFAULT_OG_IMAGE,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: DEFAULT_OG_IMAGE,
    refresh: `0; url=${destinationPath}`,
    lastmodSources: GENERATED_LASTMOD_SOURCES,
    contentHtml: `<main id="main-content"><section class="section"><div class="container"><h1>Redirecting</h1><p><a href="${escapeAttribute(destinationPath)}">Continue to the canonical page</a>.</p></div></section></main>`,
  };
}

function makeInterstateRoutePage([slug, destination, routeName, distance, highway]) {
  const canonical = buildCanonical(`/${slug}/`);
  const profile = getInterstateRouteProfile({ slug, destination, routeName, distance, highway });
  const title = buildTitle(profile.seoTitle, 'interstate');
  const description = buildDescription(profile.description);
  const support = getInterstateSupportProfile(slug);

  return {
    output: `${slug}/index.html`,
    layout: 'standard',
    generatedKind: 'interstate-route',
    title,
    description,
    canonical,
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonical,
    ogImage: DEFAULT_OG_IMAGE,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: DEFAULT_OG_IMAGE,
    lastmodSources: GENERATED_LASTMOD_SOURCES,
    jsonLd: [
      JSON.stringify(buildLocalBusinessSchema()),
      JSON.stringify(buildServiceSchema({
        id: canonical,
        name: `${routeName} interstate removals from Adelaide`,
        serviceType: 'Interstate removals from Adelaide',
        areaServed: ['Adelaide', profile.destinationLabel, 'Australia'],
        description,
      })),
      JSON.stringify(buildBreadcrumbSchema([
        { name: 'Home', url: SITE_URL },
        { name: 'Interstate Removals', url: `${SITE_URL}/interstate-removals-adelaide/` },
        { name: routeName, url: canonical },
      ], canonical)),
      JSON.stringify(buildFAQSchema(profile.faqItems, canonical)),
    ],
    contentHtml: renderInterstateContent({ slug, destination, routeName, distance, highway, support }),
  };
}

const comparisonData = [
  {
    slug: 'fixed-price-vs-hourly-removalists-adelaide',
    title: 'Planning Adelaide moving costs Removalists Adelaide | Move Comparison',
    description: 'Compare moving quotes vs hourly rates for Adelaide removals. We review costs, risks, and which model provides the best value for your house move.',
    h1: 'Planning Adelaide moving costs removalists: Which is better for your Adelaide move?',
    subjectA: 'Hourly pricing Quote',
    subjectB: 'Hourly Rate',
    intro: 'Choosing between a moving quote and an hourly rate is one of the most important decisions when booking removalists in Adelaide. One offers total cost control, while the other offers flexibility for small, simple jobs.',
    pointsA: ['Estimate based on moving details before move day', 'Delays can affect moving time and cost', 'Includes comprehensive inventory review'],
    pointsB: ['Flexible for very small, single-item moves', 'Lower barrier to booking quickly', 'Ideal for simple storage transfers'],
    winner: 'Published rates and estimated moving time',
  },
  {
    slug: 'professional-packers-vs-diy-packing-adelaide',
    title: 'Professional Packers vs DIY Packing Adelaide | Cost & Value',
    description: 'Is professional packing worth it? Compare DIY packing vs hiring expert packers in Adelaide. We review protection, timing, and damage risks.',
    h1: 'Professional packers vs DIY packing: Is the cost worth the convenience?',
    subjectA: 'Professional Packing',
    subjectB: 'DIY Packing',
    intro: 'Packing is often the most time-consuming part of any move. Deciding between hiring professionals or doing it yourself depends on your budget, timeline, and the fragility of your items.',
    pointsA: ['Zero stress and massive time savings', 'Professional materials used for better protection', 'Organized and labeled for faster unpacking'],
    pointsB: ['Cheaper upfront cost (only material cost)', 'Full control over how items are grouped', 'Pack at your own pace over several weeks'],
    winner: 'Professional Packing (Best for fragile items and busy schedules)',
  },
  {
    slug: 'interstate-removalists-vs-backloading-adelaide',
    title: 'Interstate Removalists vs Backloading Adelaide | Comparison',
    description: 'Compare full-service interstate removals vs backloading from Adelaide. Review delivery windows, handling risks, and pricing differences.',
    h1: 'Interstate removalists vs backloading: Comparing cost and reliability',
    subjectA: 'Full Interstate Service',
    subjectB: 'Backloading',
    intro: 'When moving interstate from Adelaide, you can choose a dedicated truck or a shared "backload" space. Each has a different impact on your delivery window and handling safety.',
    pointsA: ['Direct transit with a specific delivery date', 'Lower risk of items being mixed or lost', 'Your items are the priority for the crew'],
    pointsB: ['Most affordable option for long distance', 'Good for small loads that aren\'t time-sensitive', 'Utilizes empty space on returning trucks'],
    winner: 'Full Service (Best for reliable delivery windows)',
  },
];

const competitorAlternativeData = [
  {
    slug: 'no-limits-removalists-alternative-adelaide',
    competitorName: 'No Limits Removalists',
    competitorShortName: 'No Limits',
    competitorUrl: 'https://nolimitsremovalists.com.au/',
    competitorFitSummary: 'Broad service menu and multi-city options',
    competitorFitHeading: 'The brief needs a broader published provider model.',
    competitorFitReason: 'you specifically want its broader published storage, backloading, corporate, or multi-city service options',
    competitorFitFaq: 'No Limits Removalists may be a better fit if you specifically want to compare its published storage, warehouse, corporate relocation, backloading, or multi-city service options.',
    title: 'No Limits Removalists Alternative Adelaide | ZQ Removals',
    description: 'Compare No Limits Removalists with ZQ Removals for Adelaide moves. Review local fit, moving quoting, packing, interstate, and access planning.',
    h1: 'No Limits Removalists alternative for Adelaide moves that need moving local planning',
    intro: 'No Limits Removalists publishes broad Adelaide and national moving services. ZQ Removals is the Adelaide-first alternative when you want an Andrews Farm-based team to scope access, inventory, timing, and a moving quote before move day.',
    sourceNote: 'Public No Limits pages reviewed in May 2026 describe Adelaide local and interstate removals, packing, storage, warehouse moves, business relocations, backloading, and locations across multiple Australian cities.',
    sourceLinks: [
      { href: 'https://nolimitsremovalists.com.au/services/local-removalists-2/removalist-adelaide/', label: 'No Limits Adelaide services' },
      { href: 'https://nolimitsremovalists.com.au/services/backloading/', label: 'No Limits backloading' },
      { href: 'https://nolimitsremovalists.com.au/contact-us/', label: 'No Limits locations' },
    ],
    zqBestFor: [
      {
        title: 'Adelaide-first quote review',
        copy: 'Choose ZQ when the move starts in Adelaide and the quote needs suburb, access, parking, stairs, lift, inventory, and timing detail before booking.',
      },
      {
        title: 'Moving certainty',
        copy: 'ZQ is strongest when you want the scope reviewed up front so the accepted price reflects the real route and handling brief.',
      },
      {
        title: 'Focused local service path',
        copy: 'House, furniture, apartment, office, packing, and interstate support can be matched to one Adelaide move brief without forcing a generic national workflow.',
      },
    ],
    competitorBestFor: [
      {
        title: 'Large full-service menu',
        copy: 'No Limits may suit customers comparing a wider published menu that includes Adelaide removals, storage, warehouse moves, corporate relocation, and backloading.',
      },
      {
        title: 'Interstate and backloading research',
        copy: 'No Limits is worth comparing when the brief is a flexible interstate route where storage or shared-truck backloading could be part of the decision.',
      },
      {
        title: 'Multi-city provider preference',
        copy: 'Some customers prefer a provider that publishes office and location signals across several Australian cities rather than a narrower Adelaide-first operator.',
      },
    ],
    comparisonRows: [
      {
        factor: 'Primary fit',
        zq: 'Adelaide local, suburb, furniture, office, packing, and interstate briefs scoped around South Australian pickup conditions.',
        competitor: 'Broad Adelaide and national removals with published local, interstate, storage, warehouse, corporate, and backloading options.',
      },
      {
        factor: 'Quote model',
        zq: 'Moving quote after route, inventory, access, timing, packing, and handling requirements are reviewed.',
        competitor: 'Public pages emphasise transparent pricing, website quotes, and no hidden costs; confirm the final inclusions before booking.',
      },
      {
        factor: 'Local access planning',
        zq: 'Built around Adelaide suburb detail such as CBD lifts, coastal parking, northern homes, southern corridors, and Andrews Farm routes.',
        competitor: 'Adelaide service pages cover metro and beyond, with a broader service menu that customers should match to the exact property brief.',
      },
      {
        factor: 'Packing and storage',
        zq: 'Best when packing support is part of the move brief and tied directly to the Adelaide pickup or interstate departure.',
        competitor: 'Public pages promote packing, storage, warehousing, and long-term storage options as part of the wider service mix.',
      },
      {
        factor: 'Best next step',
        zq: 'Use ZQ when the route is clear enough to send a detailed moving quote request.',
        competitor: 'Use No Limits as a second quote when the job needs its specific storage, backloading, or multi-city service model.',
      },
    ],
  },
  {
    slug: 'door-2-door-movers-alternative-adelaide',
    competitorName: 'Door 2 Door Movers',
    competitorShortName: 'Door 2 Door',
    competitorUrl: 'https://door2doormovers.com.au/',
    competitorFitSummary: 'Published hourly rates for local moves',
    competitorFitHeading: 'The brief is a simple local move on hourly rates.',
    competitorFitReason: 'you want a second quote on published hourly rates for a simple local or single-item move',
    competitorFitFaq: 'Door 2 Door Movers may be a better fit if you want to compare its published hourly rates for a straightforward local or single-item move, or need a service it lists such as piano or pool table removals.',
    title: 'Door 2 Door Movers Alternative Adelaide | ZQ Removals',
    description: 'Compare Door 2 Door Movers with ZQ Removals for Adelaide moves. Review local fit, moving quotes, furniture handling, and access planning.',
    h1: 'Door 2 Door Movers alternative for Adelaide moves that need detailed planning',
    intro: 'Compare written quotes from Door 2 Door Movers and ZQ Removals using the same inventory, access notes and route. Ask each company what the crew size, minimum booking and call-out cover before choosing.',
    sourceNote: 'Public Door 2 Door Movers pages reviewed in November 2026 describe Adelaide house, furniture, office and piano removals, single-item furniture deliveries, packing, Adelaide to Melbourne interstate moves, and hourly rates.',
    sourceLinks: [
      { href: 'https://door2doormovers.com.au/', label: 'Door 2 Door Movers homepage' },
      { href: 'https://door2doormovers.com.au/services/', label: 'Door 2 Door Movers services' },
    ],
    zqBestFor: [
      {
        title: 'Published moving rates',
        copy: 'Send ZQ your inventory, access and timing details for review. Ask about the expected moving time and applicable charges before booking.',
      },
      {
        title: 'Complex access planning',
        copy: 'ZQ is structured for moves involving CBD elevators, tight coastal lanes, stairs, or parking permits where crew size and load sequencing are critical.',
      },
      {
        title: 'Local Andrews Farm base',
        copy: 'Send both addresses and the requested move window so ZQ can assess the route and confirm timing.',
      },
    ],
    competitorBestFor: [
      {
        title: 'Hourly rate simplicity',
        copy: 'Door 2 Door Movers publishes a starting rate. Ask which package applies and how the minimum and travel charges affect the written total.',
      },
      {
        title: 'Single-item transfers',
        copy: 'Door 2 Door Movers lists furniture delivery. Include the item dimensions and access at both addresses when requesting a quote.',
      },
      {
        title: 'Listed specialty items',
        copy: 'Worth comparing if you need a service it lists publicly, such as piano or pool table removals.',
      },
    ],
    comparisonRows: [
      {
        factor: 'Primary fit',
        zq: 'South Australian local and interstate moves that require precise access planning and custom inventory scoping.',
        competitor: 'Adelaide house, furniture and office moves on published hourly rates.',
      },
      {
        factor: 'Pricing model',
        zq: `Published crew rates. ${movingRates.summary}`,
        competitor: 'Publishes hourly rates on its website; confirm the current rate, minimum booking and any travel charges with them directly.',
      },
      {
        factor: 'Access and logistics',
        zq: 'Detailed planning for CBD lifts, beachside carries, northern homes, and southern corridors built into the quote.',
        competitor: 'Ask how stairs, lifts, parking and long carries are assessed before move day.',
      },
      {
        factor: 'Care and protection',
        zq: 'Dedicated blanket wrapping, custom load staging, and protective inventory tracking for fragile or antique items.',
        competitor: 'Ask what furniture protection is included and whether extra wrapping changes the cost.',
      },
      {
        factor: 'Best next step',
        zq: 'Request a moving quote if you want applicable charges explained and the route fully scoped before move day.',
        competitor: 'Request their quote as well and compare the written scope side by side.',
      },
    ],
  },
];

function makeComparisonPage(data) {
  const output = `${data.slug}/index.html`;
  const canonical = buildCanonical(`/${data.slug}/`);
  const title = buildTitle(data.title);
  const description = buildDescription(data.description);
  const faqItems = buildComparisonFaqItems(data);

  return {
    output,
    layout: 'standard',
    generatedKind: 'comparison',
    title,
    description,
    canonical,
    robots: seoConfig.robots,
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonical,
    ogImage: DEFAULT_OG_IMAGE,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: DEFAULT_OG_IMAGE,
    lastmodSources: GENERATED_LASTMOD_SOURCES,
    jsonLd: [
      JSON.stringify(buildLocalBusinessSchema()),
      JSON.stringify(buildBreadcrumbSchema([
        { name: 'Home', url: SITE_URL },
        { name: 'Adelaide Moving Guides', url: `${SITE_URL}/adelaide-moving-guides/` },
        { name: data.title, url: canonical },
      ], canonical)),
      JSON.stringify(buildFAQSchema(faqItems, canonical)),
    ],
    contentHtml: renderComparisonContent(data, faqItems),
  };
}

function buildComparisonFaqItems(data) {
  return [
    {
      question: `Is ${data.subjectA} better than ${data.subjectB}?`,
      answer: `It depends on your move. ${data.subjectA} is generally better for budget control and risk management, while ${data.subjectB} offers more flexibility for very small, simple jobs.`,
    },
    {
      question: `Which option is more cost-effective for an Adelaide move?`,
      answer: `Compare the estimated moving time, crew rate, access and applicable charges. Traffic, parking delays and loading requirements can affect the total cost.`,
    },
    {
      question: `Can I get a quote for both ${data.subjectA} and ${data.subjectB}?`,
      answer: `ZQ Removals reviews your inventory and access details to estimate moving time. Confirm the published crew rate before booking. ${movingRates.policyFull}`,
    },
  ];
}

function renderComparisonContent(data, faqItems) {
  return `<main id="main-content" data-generated-page="comparison-v5">
${renderPageHero({
  eyebrow: 'Service Comparison',
  title: data.h1,
  lead: data.intro,
  supporting: [
    `Choosing the right model for your move ensures you don't overpay and your belongings arrive safely.`,
    `We have compared ${data.subjectA} and ${data.subjectB} based on typical Adelaide relocation data.`,
  ],
  points: [
    { title: 'Cost Analysis', copy: `Comparing ${data.subjectA} value` },
    { title: 'Risk Review', copy: `Evaluating ${data.subjectB} trade-offs` },
    { title: 'Best Fit', copy: data.winner },
  ],
  primaryCta: { href: '/contact-us/#quote-form', label: 'Get My Moving Quote' },
  secondaryCta: { href: '/removalists-adelaide/', label: 'View Services' },
  image: null,
  breadcrumbs: [
    { href: '/', label: 'Home' },
    { href: '/adelaide-moving-guides/', label: 'Guides' },
    { label: 'Comparison' },
  ],
  pageType: 'guide',
})}

<section class="section section-soft">
  <div class="container">
    <div class="section-heading">
      <span class="eyebrow">Head to Head</span>
      <h2>${data.subjectA} vs ${data.subjectB}</h2>
      <p class="lede">Review the key differences to find the best match for your moving requirements.</p>
    </div>

    <div class="value-grid">
      <article class="value-card">
        <h3>${data.subjectA}</h3>
        <p>This model is built around predictability and professional handling.</p>
        <ul>
          ${data.pointsA.map(p => `<li>${escapeHtml(p)}</li>`).join('\n')}
        </ul>
      </article>
      <article class="value-card">
        <h3>${data.subjectB}</h3>
        <p>This model focuses on flexibility and initial cost savings.</p>
        <ul>
          ${data.pointsB.map(p => `<li>${escapeHtml(p)}</li>`).join('\n')}
        </ul>
      </article>
    </div>
  </div>
</section>

${renderQuoteModelComparison({ module: 'comparison-quote-table', soft: false })}

${renderTextSection({
  module: 'comparison-verdict',
  eyebrow: 'The Verdict',
  heading: `Which one should you choose?`,
  intro: `Ultimately, the decision comes down to your risk tolerance and the complexity of the move.`,
  paragraphs: [
    `For most house moves in Adelaide, the **${data.subjectA}** model is superior because it removes the "unknown" factors like heavy traffic or difficult access from your final bill. It puts the responsibility of accurate quoting on the removalist, not the customer.`,
    `However, if you are only moving a few items and have easy access at both ends, the **${data.subjectB}** might save you a small amount—provided everything goes perfectly on the day.`,
  ],
})}

${renderFaqSectionBlock({
  module: 'comparison-faq',
  eyebrow: 'Questions',
  heading: `Common questions about ${data.subjectA} vs ${data.subjectB}`,
  intro: 'We help you weigh the risks and rewards of different moving models.',
  items: faqItems,
})}

${renderQuoteStrip({
  eyebrow: 'Ready to decide?',
  heading: `Get your moving ${data.subjectA.toLowerCase()} quote`,
  copy: `Confirm the moving time and applicable charges. Send your move details today for a quoted price.`,
  primaryCta: { href: '/contact-us/#quote-form', label: 'Request Quote' },
  secondaryCta: { href: '/adelaide-moving-guides/', label: 'More Planning Guides' },
  pageType: 'guide',
})}
</main>`;
}

function makeCompetitorAlternativePage(data) {
  const output = `${data.slug}/index.html`;
  const canonical = buildCanonical(`/${data.slug}/`);
  const title = buildTitle(data.title);
  const description = buildDescription(data.description);
  const faqItems = buildCompetitorAlternativeFaqItems(data);

  return {
    output,
    layout: 'standard',
    generatedKind: 'comparison',
    title,
    description,
    canonical,
    robots: seoConfig.robots,
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonical,
    ogImage: DEFAULT_OG_IMAGE,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: DEFAULT_OG_IMAGE,
    lastmodSources: GENERATED_LASTMOD_SOURCES,
    jsonLd: [
      JSON.stringify(buildLocalBusinessSchema()),
      JSON.stringify(buildBreadcrumbSchema([
        { name: 'Home', url: SITE_URL },
        { name: 'Adelaide Moving Guides', url: `${SITE_URL}/adelaide-moving-guides/` },
        { name: data.title, url: canonical },
      ], canonical)),
      JSON.stringify(buildFAQSchema(faqItems, canonical)),
    ],
    contentHtml: renderCompetitorAlternativeContent(data, faqItems),
  };
}

function buildCompetitorAlternativeFaqItems(data) {
  return [
    {
      question: `Is ZQ Removals a ${data.competitorName} alternative in Adelaide?`,
      answer: `Yes. ZQ Removals is a practical ${data.competitorName} alternative for Adelaide moves when you want a moving quote built from route, access, inventory, timing, and handling details before booking.`,
    },
    {
      question: `When should I choose ZQ Removals instead of ${data.competitorName}?`,
      answer: 'Choose ZQ when the brief is Adelaide-first or access-sensitive, especially for house, furniture, apartment, office, packing, or interstate moves starting from South Australia.',
    },
    {
      question: `When might ${data.competitorName} be the better fit?`,
      answer: data.competitorFitFaq,
    },
    {
      question: 'Should I get quotes from both companies?',
      answer: 'For a larger Adelaide move, yes. Compare the written scope, access assumptions, packing inclusions, insurance notes, timing windows, and what happens if the inventory changes before choosing.',
    },
  ];
}

function renderCompetitorAlternativeContent(data, faqItems) {
  return `<main id="main-content" data-generated-page="competitor-alternative-v1">
${renderPageHero({
  eyebrow: 'Competitor alternative',
  title: data.h1,
  lead: data.intro,
  supporting: [
    `This comparison does not claim ${data.competitorName} is a poor option. It explains which provider is likely to fit different Adelaide moving briefs.`,
    'Use it when you are comparing quote certainty, Adelaide access planning, packing, storage, interstate routing, and who should review the move before you commit.',
  ],
  points: [
    { title: 'Best ZQ fit', copy: 'Adelaide-first move planning' },
    { title: `Best ${data.competitorShortName} fit`, copy: data.competitorFitSummary },
    { title: 'Decision rule', copy: 'Compare written scope, not headline promises' },
  ],
  primaryCta: { href: '/contact-us/#quote-form', label: 'Request ZQ Quote' },
  secondaryCta: { href: '/removalists-adelaide/', label: 'View Adelaide Services' },
  image: null,
  breadcrumbs: [
    { href: '/', label: 'Home' },
    { href: '/adelaide-moving-guides/', label: 'Guides' },
    { label: `${data.competitorShortName} Alternative` },
  ],
  pageType: 'guide',
})}

<section class="section section-soft" data-generated-module="competitor-tldr">
  <div class="container">
    <div class="section-heading">
      <span class="eyebrow">TL;DR</span>
      <h2>ZQ Removals vs ${escapeHtml(data.competitorName)} in one sentence.</h2>
      <p class="lede">ZQ Removals is the stronger fit for Adelaide customers who want a move plan built from local access and inventory detail; ${escapeHtml(data.competitorName)} is worth comparing when ${escapeHtml(data.competitorFitReason)}.</p>
    </div>
    <div class="inline-link-group">
      <a href="/removalists-adelaide-prices/">Published crew rates</a>
      <a href="/removalists-adelaide/">Adelaide removalists</a>
      <a href="/adelaide-moving-guides/removalists-cost-adelaide/">Removalist cost guide</a>
      <a href="/contact-us/#quote-form">Request a quote</a>
    </div>
  </div>
</section>

<section class="section" data-generated-module="competitor-source-note">
  <div class="container">
    <div class="section-heading compact">
      <span class="eyebrow">Research note</span>
      <h2>What this comparison is based on.</h2>
      <p>${escapeHtml(data.sourceNote)}</p>
    </div>
    <div class="inline-link-group">
      ${data.sourceLinks.map((link) => `<a href="${escapeAttribute(link.href)}" rel="nofollow noopener noreferrer" target="_blank">${escapeHtml(link.label)}</a>`).join('')}
    </div>
  </div>
</section>

${renderValueCardSection({
  module: 'zq-best-fit',
  eyebrow: 'Choose ZQ Removals when',
  heading: 'The Adelaide brief needs detailed local planning.',
  intro: 'ZQ is positioned for customers who want the quote to reflect the actual property, route, and inventory before the crew is booked.',
  cards: data.zqBestFor,
  soft: false,
})}

${renderValueCardSection({
  module: 'competitor-best-fit',
  eyebrow: `Choose ${data.competitorName} when`,
  heading: data.competitorFitHeading,
  intro: 'A fair comparison should also state where the competitor may be a better fit.',
  cards: data.competitorBestFor,
  soft: true,
})}

${renderCompetitorComparisonTable(data)}

${renderRouteCardSection({
  module: 'competitor-next-pages',
  eyebrow: 'Next pages',
  heading: 'Use the service page that matches your real move.',
  intro: 'After comparing providers, choose the ZQ page that best matches the job type before requesting a moving quote.',
  cards: [
    {
      eyebrow: 'Local Adelaide',
      title: 'Removalists Adelaide',
      copy: 'Start here for local, suburb-to-suburb, and general Adelaide moving support.',
      href: '/removalists-adelaide/',
      cta: 'Open Adelaide removals',
    },
    {
      eyebrow: 'Furniture handling',
      title: 'Furniture removalists Adelaide',
      copy: 'Use this when bulky, fragile, or high-care furniture is the main risk.',
      href: '/furniture-removalists-adelaide/',
      cta: 'View furniture movers',
    },
    {
      eyebrow: 'Business moves',
      title: 'Office removals Adelaide',
      copy: 'Use this for desks, equipment, access windows, and downtime-sensitive business relocations.',
      href: '/office-removals-adelaide/',
      cta: 'View office removals',
    },
    {
      eyebrow: 'Longer routes',
      title: 'Interstate removals Adelaide',
      copy: 'Use this when the move leaves South Australia or needs stronger packing and delivery planning.',
      href: '/interstate-removals-adelaide/',
      cta: 'View interstate removals',
    },
  ],
  soft: false,
})}

${renderFaqSectionBlock({
  module: 'competitor-alternative-faq',
  eyebrow: 'Comparison FAQ',
  heading: `Questions about ZQ Removals and ${data.competitorName}`,
  intro: 'Use these questions to compare the actual quote and moving requirements before booking.',
  items: faqItems,
})}

${renderQuoteStrip({
  eyebrow: 'Need an Adelaide quote baseline?',
  heading: 'Send ZQ the move details before you compare final offers.',
  copy: 'A clear quote baseline makes provider comparison easier because access, inventory, packing, timing, and route assumptions are written down.',
  primaryCta: { href: '/contact-us/#quote-form', label: 'Get My Moving Quote' },
  secondaryCta: { href: '/adelaide-moving-guides/', label: 'More Planning Guides' },
  pageType: 'guide',
})}
</main>`;
}

function renderCompetitorComparisonTable(data) {
  return `<section class="section section-soft" data-generated-module="competitor-comparison-table">
  <div class="container">
    ${renderSectionHeading(
      'Comparison table',
      `ZQ Removals vs ${data.competitorName}`,
      'The useful question is not which company has the louder claim. It is which written scope best matches your Adelaide move.',
    )}
    <div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable comparison table">
      <table>
        <caption>Comparison of ZQ Removals and ${escapeHtml(data.competitorName)} for Adelaide moving briefs.</caption>
        <thead>
          <tr>
            <th scope="col">Decision factor</th>
            <th scope="col">ZQ Removals</th>
            <th scope="col">${escapeHtml(data.competitorName)}</th>
          </tr>
        </thead>
        <tbody>
          ${data.comparisonRows.map((row) => `<tr>
            <th scope="row">${escapeHtml(row.factor)}</th>
            <td>${escapeHtml(row.zq)}</td>
            <td>${escapeHtml(row.competitor)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
  </div>
</section>`;
}

const localRoutePairs = [
  ['adelaide-cbd', 'glenelg'],
  ['adelaide-cbd', 'marion'],
  ['adelaide-cbd', 'salisbury'],
  ['adelaide-cbd', 'norwood'],
  ['adelaide-cbd', 'mawson-lakes'],
  ['glenelg', 'marion'],
  ['glenelg', 'henley-beach'],
  ['marion', 'noarlunga'],
  ['salisbury', 'mawson-lakes'],
  ['norwood', 'burnside'],
  ['prospect', 'mawson-lakes'],
  ['unley', 'mitcham'],
  ['brighton', 'glenelg'],
  ['modbury', 'salisbury'],
  ['port-adelaide', 'west-lakes'],
  ['elizabeth', 'gawler'],
];

function makeLocalRoutePage([originSlug, destSlug]) {
  const origin = suburbDataBySlug.get(originSlug);
  const dest = suburbDataBySlug.get(destSlug);

  if (!origin || !dest) return null;

  const slug = `moving-from-${originSlug}-to-${destSlug}`;
  const output = `${slug}/index.html`;
  const canonical = buildCanonical(`/${slug}/`);

  const title = buildTitle(`Moving from ${origin.suburb} to ${dest.suburb}`);
  const description = buildDescription(`Moving from ${origin.suburb} to ${dest.suburb} with pickup planning for ${origin.logisticsLabel} and delivery access around ${dest.logisticsLabel}.`);

  const faqItems = [
    {
      question: `How long does it take to move from ${origin.suburb} to ${dest.suburb}?`,
      answer: `Most local moves between ${origin.suburb} and ${dest.suburb} can be completed in a single day. The exact timing depends on the volume of furniture and access details like ${origin.logisticsLabel}.`,
    },
    {
      question: `Do you provide moving quote for ${origin.suburb} to ${dest.suburb} moves?`,
      answer: `Yes. We specialize in moving quotes. Send us the details for both your ${origin.suburb} and ${dest.suburb} addresses to get started.`,
    },
  ];

  return {
    output,
    layout: 'standard',
    generatedKind: 'local-route',
    title,
    description,
    canonical,
    robots: seoConfig.robots,
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonical,
    ogImage: DEFAULT_OG_IMAGE,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: DEFAULT_OG_IMAGE,
    lastmodSources: GENERATED_LASTMOD_SOURCES,
    jsonLd: [
      JSON.stringify(buildLocalBusinessSchema()),
      JSON.stringify(buildServiceSchema({
        id: canonical,
        name: `Moving from ${origin.suburb} to ${dest.suburb}`,
        serviceType: 'Local Suburb-to-Suburb Removals',
        areaServed: [origin.suburb, dest.suburb, 'Adelaide'],
        description,
      })),
      JSON.stringify(buildBreadcrumbSchema([
        { name: 'Home', url: SITE_URL },
        { name: 'Removalists Adelaide', url: `${SITE_URL}/removalists-adelaide/` },
        { name: `Moving from ${origin.suburb} to ${dest.suburb}`, url: canonical },
      ], canonical)),
      JSON.stringify(buildFAQSchema(faqItems, canonical)),
    ],
    contentHtml: renderLocalRouteContent({ origin, dest, faqItems }),
  };
}

function renderLocalRouteContent({ origin, dest, faqItems }) {
  return `<main id="main-content" data-generated-page="local-route-v5">
${renderPageHero({
  eyebrow: 'Local Route Planning',
  title: `Moving from ${origin.suburb} to ${dest.suburb} with ZQ Removals`,
  lead: `Planning a relocation from ${origin.suburb} to ${dest.suburb}? We specialize in suburb-to-suburb moves across Adelaide, ensuring a smooth transition between these two areas.`,
  supporting: [
    `Our crew handles the unique challenges of ${origin.suburb} pickups—including ${origin.logisticsLabel}—and ensures your delivery in ${dest.suburb} is managed with the same care.`,
    `We provide clear quotes for this specific route so you have total certainty on moving day.`,
  ],
  points: [
    { title: 'Route Expertise', copy: `Moves between ${origin.region} and ${dest.region}` },
    { title: 'Access Planning', copy: `Coordinating ${origin.suburb} to ${dest.suburb} logistics` },
    { title: 'Transparent Pricing', copy: 'Clear quotes without hidden hourly fees' },
  ],
  primaryCta: { href: '/contact-us/#quote-form', label: 'Get Route Quote' },
  secondaryCta: { href: '/removalists-adelaide/', label: 'All Service Areas' },
  image: null,
  breadcrumbs: [
    { href: '/', label: 'Home' },
    { href: '/removalists-adelaide/', label: 'Removalists Adelaide' },
    { label: `Moving ${origin.suburb} to ${dest.suburb}` },
  ],
  pageType: 'suburb',
})}
${renderTextSection({
  module: 'local-route-intro',
  eyebrow: 'Route Logistics',
  heading: `Your move from ${origin.suburb} to ${dest.suburb}`,
  intro: `Confirm both addresses and any stops along the way when moving between these suburbs.`,
  paragraphs: [
    `Whether you are moving from a family home in ${origin.suburb} to a unit in ${dest.suburb}, or vice versa, we manage the entire process. We account for local factors like ${origin.logisticsLabel} during the load and ${dest.logisticsLabel} during the unload to keep your move on schedule.`,
    `Our moving model is ideal for moves between ${origin.suburb} and ${dest.suburb} because it removes the stress of traffic delays or access issues affecting your final price. We review your inventory and both addresses to provide a single, reliable quote.`,
  ],
})}
${renderRouteCardSection({
  module: 'local-route-links',
  eyebrow: 'Local area info',
  heading: 'Explore the suburbs on your route',
  intro: 'Get more specific logistics advice for your pickup and delivery locations.',
  cards: [
    {
      eyebrow: 'Pickup Suburb',
      title: `${origin.suburb} Removalists`,
      copy: `Specific logistics for ${origin.suburb}, including ${origin.logisticsLabel}.`,
      href: `/removalists-${origin.slug}/`,
      cta: `View ${origin.suburb}`,
    },
    {
      eyebrow: 'Delivery Suburb',
      title: `${dest.suburb} Removalists`,
      copy: `Delivery details for ${dest.suburb}, including ${dest.logisticsLabel}.`,
      href: `/removalists-${dest.slug}/`,
      cta: `View ${dest.suburb}`,
    },
  ],
})}
${renderFaqSectionBlock({
  module: 'local-route-faq',
  eyebrow: 'Questions',
  heading: `Frequently asked about moves from ${origin.suburb} to ${dest.suburb}`,
  intro: 'Common questions to help you prepare for your relocation.',
  items: faqItems,
})}
${renderQuoteStrip({
  eyebrow: 'Ready to move?',
  heading: `Get your ${origin.suburb} to ${dest.suburb} quote`,
  copy: `Send us the details for both addresses so we can build a practical plan for your move.`,
  primaryCta: { href: '/contact-us/#quote-form', label: 'Get My Moving Quote' },
  secondaryCta: { href: '/removalists-adelaide/', label: 'Adelaide Coverage' },
  pageType: 'suburb',
})}
</main>`;
}

const serviceSuburbTemplates = {
  'office-removals': {
    title: 'Office Removals {suburb} | Business Relocations',
    description: 'Office removals in {suburb} for clinics, offices, and studios. We coordinate loading docks, lift access, and timing for a fast commercial restart.',
    eyebrow: 'Business relocations',
    h1: 'Office removals {suburb} for clinics, studios, and corporate relocations',
    hero: 'Moving your business in {suburb}? We handle the logistics so you can focus on your work. From IT equipment to office furniture, our team ensures a smooth transition with {logisticsLabel} considered.',
    primaryKeyword: 'Office removals',
  },
  'packing-services': {
    title: 'Packing Services {suburb} | Full House Packing',
    description: 'Professional packing services in {suburb} for homes, apartments, and fragile items. Get complete packing, wrapping, and box prep before moving day.',
    eyebrow: 'Packing & Protection',
    h1: 'Packing services {suburb} for homes, units, and apartments',
    hero: 'Take the stress out of moving with professional packing in {suburb}. Our team uses high-quality materials to protect your belongings, focusing on {logisticsLabel} during the process.',
    primaryKeyword: 'Packing services',
  },
  'apartment-removalists': {
    title: 'Apartment Movers {suburb} | Lift Access Planning',
    description: 'Apartment removalists in {suburb} specializing in lift bookings, tight street parking, stairs, narrow corridors, and careful furniture handling.',
    eyebrow: 'Apartment specialists',
    h1: 'Apartment removalists {suburb} for units, towers, and tight access',
    hero: 'Specialist apartment movers in {suburb}. We coordinate with building management and plan around {logisticsLabel} to keep your move on schedule.',
    primaryKeyword: 'Apartment removalists',
  },
};

function makeServiceSuburbPage({ service, slug, suburb, region, clusterKey, logisticsLabel }) {
  const template = serviceSuburbTemplates[service];
  const output = `${service}-${slug}/index.html`;
  const canonical = buildCanonical(`/${service}-${slug}/`);

  const title = buildTitle(template.title.replaceAll('{suburb}', suburb));
  const description = buildDescription(template.description.replaceAll('{suburb}', suburb).replaceAll('{logisticsLabel}', logisticsLabel));

  const faqItems = buildServiceSuburbFaqItems({ service, suburb, logisticsLabel });

  return {
    output,
    layout: 'standard',
    generatedKind: 'service-suburb',
    title,
    description,
    canonical,
    robots: seoConfig.robots,
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonical,
    ogImage: DEFAULT_OG_IMAGE,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: DEFAULT_OG_IMAGE,
    lastmodSources: GENERATED_LASTMOD_SOURCES,
    jsonLd: [
      JSON.stringify(buildLocalBusinessSchema()),
      JSON.stringify(buildServiceSchema({
        id: canonical,
        name: `${template.primaryKeyword} ${suburb}`,
        serviceType: `${template.primaryKeyword} support for ${suburb} moves`,
        areaServed: uniqueAreas(suburb, region, ...seoConfig.serviceAreas),
        description,
      })),
      JSON.stringify(buildBreadcrumbSchema([
        { name: 'Home', url: SITE_URL },
        { name: 'Removalists Adelaide', url: `${SITE_URL}/removalists-adelaide/` },
        { name: `Removalists ${suburb}`, url: `${SITE_URL}/removalists-${slug}/` },
        { name: `${template.primaryKeyword} ${suburb}`, url: canonical },
      ], canonical)),
      JSON.stringify(buildFAQSchema(faqItems, canonical)),
    ],
    contentHtml: renderServiceSuburbContent({
      service,
      slug,
      suburb,
      region,
      logisticsLabel,
      clusterKey,
      template,
      faqItems,
    }),
  };
}

function buildServiceSuburbFaqItems({ service, suburb, logisticsLabel }) {
  const isOffice = service === 'office-removals';
  const isPacking = service === 'packing-services';

  return [
    {
      question: `Do you provide ${service.replace('-', ' ')} in ${suburb}?`,
      answer: `Yes. ZQ Removals regularly handles ${service.replace('-', ' ')} across ${suburb}, including jobs that involve ${logisticsLabel}.`,
    },
    {
      question: isOffice ? `How much do ${suburb} office moves cost?` : `How much does ${service.replace('-', ' ')} cost in ${suburb}?`,
      answer: `Cost depends on inventory volume, access types, and timing. We provide clear quotes for ${suburb} after reviewing the brief.`,
    },
    {
      question: isPacking ? `Can you pack my whole house in ${suburb}?` : `Do you handle fragile furniture in ${suburb}?`,
      answer: `Yes. We provide full-service handling and professional protection for all items during the ${suburb} move process.`,
    },
    {
      question: `How do I book a quote for ${suburb}?`,
      answer: `Send the addresses, preferred move date, and any notes about ${logisticsLabel} through our quote form.`,
    },
  ];
}

function renderServiceSuburbContent({ service, slug, suburb, region, logisticsLabel, clusterKey, template, faqItems }) {
  const supportProfile = getClusterSupportProfile(clusterKey);
  const cta = getSuburbCtaTheme(clusterKey);

  return `<main id="main-content" data-generated-page="service-suburb-v5">
${renderPageHero({
  eyebrow: template.eyebrow,
  title: template.h1.replaceAll('{suburb}', suburb),
  lead: template.hero.replaceAll('{suburb}', suburb).replaceAll('{logisticsLabel}', logisticsLabel),
  supporting: [
    `Our crew understands the local ${suburb} access patterns, whether you are moving near ${region} or across the wider Adelaide metro area.`,
    `We provide clear quotes for ${template.primaryKeyword.toLowerCase()} so you have certainty before move day.`,
  ],
  points: [
    { title: 'Local Knowledge', copy: `Planned around ${logisticsLabel}` },
    { title: 'Transparent Pricing', copy: 'Confirm applicable charges before booking' },
    { title: 'Careful Handling', copy: 'Cover details available on request' },
  ],
  primaryCta: { href: '/contact-us/#quote-form', label: 'Get My Moving Quote' },
  secondaryCta: { href: `/removalists-${slug}/`, label: `View ${suburb} Removalists` },
  image: null,
  breadcrumbs: [
    { href: '/', label: 'Home' },
    { href: '/removalists-adelaide/', label: 'Removalists Adelaide' },
    { href: `/removalists-${slug}/`, label: suburb },
    { label: template.primaryKeyword },
  ],
  pageType: 'suburb',
})}
${renderAeoAnswerBlock({
  module: 'service-suburb-aeo-answer',
  question: `What makes ${template.primaryKeyword.toLowerCase()} in ${suburb} different?`,
  answer: `${template.primaryKeyword} in ${suburb} is shaped by the local ${logisticsLabel} constraints. ZQ Removals reviews these details alongside the inventory and route to provide a moving quote that avoids move-day surprises.`,
  links: [
    { href: '/removalists-adelaide/', label: 'Compare Adelaide removalists' },
    { href: '/removalists-adelaide-prices/', label: 'Adelaide removalist prices' },
    { href: '/contact-us/#quote-form', label: 'Request a quote' },
  ],
})}
${renderTextSection({
  ratePath: slug,
  module: 'service-suburb-intro',
  eyebrow: 'Service Overview',
  heading: `${template.primaryKeyword} in ${suburb} with clear access planning`,
  intro: `Moving can be complex when ${logisticsLabel} is involved. This page helps you plan the specific details for your ${suburb} relocations.`,
  paragraphs: [
    `When you search for ${template.primaryKeyword.toLowerCase()} in ${suburb}, you are usually looking for more than just a truck. You need a team that knows how to navigate ${logisticsLabel} without causing delays or damage. We have built our reputation on being the most reliable movers in the ${region} area by focusing on these details early.`,
    `Whether it is an office relocation, a full house pack, or an apartment move, we ensure the equipment and crew size match the actual job. We don't just guess—we review the brief and provide a quote that reflects the reality of moving in ${suburb}.`,
  ],
})}
${renderRouteCardSection({
  module: 'service-suburb-links',
  eyebrow: 'Related pages',
  heading: `More ways we support ${suburb} moves`,
  intro: 'Choose the service or planning guide that best matches your next step.',
  cards: [
    {
      eyebrow: 'Main Suburb Page',
      title: `${suburb} Removalists`,
      copy: `General house moving and local removalist support for the ${suburb} area.`,
      href: `/removalists-${slug}/`,
      cta: 'View suburb page',
    },
    {
      eyebrow: 'Core Service',
      title: toTitle(service),
      copy: `Learn more about our specialist ${service.replace('-', ' ')} across Adelaide.`,
      href: `/${service}-adelaide/`,
      cta: 'View service page',
    },
    {
      eyebrow: 'Regional Hub',
      title: `${region} Adelaide Removals`,
      copy: `Moving information for the ${region} area.`,
      href: supportProfile.hubs[0].href,
      cta: 'View region hub',
    },
  ],
})}
${renderFaqSectionBlock({
  module: 'service-suburb-faq',
  eyebrow: 'Questions',
  heading: `Questions about ${template.primaryKeyword.toLowerCase()} in ${suburb}`,
  intro: 'We have answered the most common questions to help you prepare your brief.',
  items: faqItems,
})}
${renderQuoteStrip({
  eyebrow: 'Ready to book',
  heading: `Get your ${suburb} ${template.primaryKeyword.toLowerCase()} quote`,
  copy: `Include your addresses, large items, and any notes about ${logisticsLabel} so we can provide an accurate price.`,
  primaryCta: { href: '/contact-us/#quote-form', label: 'Request Quote' },
  secondaryCta: { href: `/removalists-${slug}/`, label: `Back to ${suburb}` },
  pageType: 'suburb',
})}
</main>`;
}

function makeSuburbPage({ slug, suburb, region, clusterKey, logisticsLabel, intents = {} }) {
  const canonical = buildCanonical(`/removalists-${slug}/`);
  const normalizedClusterKey = normalizeClusterKey(clusterKey);
  const template = clusterTemplates[normalizedClusterKey] || clusterTemplates.northern;
  const intro = template.intro.replaceAll('{suburb}', suburb);
  const nearby = getSuburbPeerLinks(slug, normalizedClusterKey, template.nearby, 5);
  const seoOverride = suburbSeoOverrides[slug] || {};

  const title = buildTitle(seoOverride.title || `${suburb} Removalists`);
  const description = buildDescription(
    seoOverride.description
      || `${suburb} removalists for ${logisticsLabel}. Share inventory, parking and access at both properties for a moving quote.`,
  );
  const support = getClusterSupportProfile(normalizedClusterKey);
  const pageImage = getGeneratedPageImage({
    type: 'suburb',
    slug,
    suburb,
    clusterKey: normalizedClusterKey,
    logisticsLabel,
  });
  const faqItems = buildSuburbFaqItems({ slug, suburb, logisticsLabel, nearby, clusterKey: normalizedClusterKey });

  return {
    output: `removalists-${slug}/index.html`,
    layout: 'standard',
    generatedKind: 'suburb',
    title,
    description,
    canonical,
    robots: seoConfig.robots,
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonical,
    ogImage: pageImage?.url || DEFAULT_OG_IMAGE,
    ogImageAlt: pageImage?.alt || title,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: pageImage?.url || DEFAULT_OG_IMAGE,
    heroImage: pageImage?.path || '',
    heroImageAlt: pageImage?.alt || '',
    lastmodSources: GENERATED_LASTMOD_SOURCES,
    jsonLd: [
      JSON.stringify(buildLocalBusinessSchema()),
      ...(pageImage
        ? [JSON.stringify(buildImageObjectSchema({
            id: canonical,
            url: pageImage.url,
            name: pageImage.title,
            caption: pageImage.caption,
          }))]
        : []),
      JSON.stringify(buildServiceSchema({
        id: canonical,
        name: `Removalists ${suburb}`,
        serviceType: `Local removals in ${suburb}`,
        areaServed: uniqueAreas(suburb, region, ...seoConfig.serviceAreas),
        description,
      })),
      JSON.stringify(buildBreadcrumbSchema([
        { name: 'Home', url: SITE_URL },
        { name: 'Removalists Adelaide', url: `${SITE_URL}/removalists-adelaide/` },
        { name: `Removalists ${suburb}`, url: canonical },
      ], canonical)),
      JSON.stringify(buildFAQSchema(hasPrioritySuburbProfile(slug) ? getPrioritySuburbFaqItems(slug) : faqItems.slice(0, 5), canonical)),
    ],
    contentHtml: renderSuburbContent({
      slug,
      suburb,
      region,
      intro,
      logisticsLabel,
      nearby,
      clusterKey: normalizedClusterKey,
      intents,
      image: pageImage,
      faqItems,
    }),
  };
}

function makeGuidePage({ slug, title, topic, basePath = 'adelaide-moving-guides' }) {
  const canonical = buildCanonical(`/${basePath}/${slug}/`);
  const intentProfile = seoV5GuideProfiles[slug] || zqGuideIntentProfiles[slug];
  const seoTitle = buildTitle(title, 'brand');
  const topicContent = getGuideTopicContent(slug);
  let descriptionText = topicContent?.description || `Expert Adelaide moving guide on ${topic}. Practical advice, planning tips, and local insights for a more organized relocation.`;
  if (intentProfile && !topicContent?.description) {
    const mainSentence = `Adelaide guide for ${intentProfile.searchIntent}.`;
    const secondSentenceLong = `Use our checklist to plan access, timing, packing, and quote details before booking.`;
    const secondSentenceShort = `Plan access, timing, packing, and quotes before booking.`;
    if (mainSentence.length + 1 + secondSentenceLong.length <= 160) {
      descriptionText = `${mainSentence} ${secondSentenceLong}`;
    } else {
      descriptionText = `${mainSentence} ${secondSentenceShort}`;
    }
  }
  const description = buildDescription(descriptionText);
  const pageImage = getGeneratedPageImage({ type: 'guide', slug, title, topic });
  const guideDates = GENERATED_GUIDE_DATES.get(slug) || {
    published: '2026-05-23',
    modified: '2026-05-23',
  };
  return {
    output: `${basePath}/${slug}/index.html`,
    layout: 'standard',
    generatedKind: 'guide',
    title: seoTitle,
    description,
    canonical,
    robots: seoConfig.robots,
    ogTitle: seoTitle,
    ogDescription: description,
    ogUrl: canonical,
    ogImage: pageImage?.url || DEFAULT_OG_IMAGE,
    ogImageAlt: pageImage?.alt || title,
    twitterTitle: seoTitle,
    twitterDescription: description,
    twitterImage: pageImage?.url || DEFAULT_OG_IMAGE,
    heroImage: pageImage?.path || '',
    heroImageAlt: pageImage?.alt || '',
    intentProfile,
    lastmodSources: GENERATED_LASTMOD_SOURCES,
    jsonLd: [
      JSON.stringify(buildBreadcrumbSchema([
        { name: 'Home', url: SITE_URL },
        { name: 'Adelaide Moving Guides', url: `${SITE_URL}/adelaide-moving-guides/` },
        { name: title, url: canonical },
      ], canonical)),
      ...(pageImage
        ? [JSON.stringify(buildImageObjectSchema({
            id: canonical,
            url: pageImage.url,
            name: pageImage.title,
            caption: pageImage.caption,
          }))]
        : []),
      JSON.stringify({
        '@context': 'https://schema.org',
        '@type': ['Article', 'BlogPosting'],
        '@id': `${canonical}#article`,
        headline: title,
        description,
        datePublished: guideDates.published,
        dateModified: guideDates.modified,
        mainEntityOfPage: { '@id': `${canonical}#webpage` },
        author: { '@type': 'Organization', name: 'ZQ Removals', url: SITE_URL },
        publisher: { '@type': 'Organization', name: 'ZQ Removals', url: SITE_URL },
        ...(pageImage ? { image: [pageImage.url] } : {}),
      }),
    ],
    contentHtml: renderGuideContent({ slug, title, topic, canonical, image: pageImage }),
  };
}

function makeCommercialPage(page) {
  const canonical = buildCanonical(page.canonical);
  const commercialSeoOverrides = {
    'moving-quotes-adelaide': {
      title: 'Moving Quotes Adelaide | Request a Quote | ZQ Removals',
      description: 'Request a moving quote in Adelaide. We offer upfront, transparent moving quotes for house, apartment, office, and furniture moves with applicable charges disclosed.',
    },
    'fixed-price-removalists-adelaide': {
      title: 'Moving Removalists Adelaide | Manual Review | ZQ Removals',
      description: 'Moving removalists Adelaide for manual quote review on house, office, apartment, bulky item, and interstate moves before moving day.',
    },
    'budget-removalists-adelaide': {
      title: 'Budget Removalists Adelaide | Moving quote | ZQ Removals',
      description: 'Budget removalists in Adelaide offering affordable moving, verified local crews, and premium furniture care. Compare quote options today.',
    },
    'same-day-removalists-adelaide': {
      title: 'Same Day Removalists Adelaide | Last-Minute & Urgent | ZQ',
      description: 'Need same-day or last minute removalists in Adelaide? Call 0433 819 989 (24/7 enquiries) to check truck & crew availability for urgent, short-notice moves.',
    },
    'apartment-removalists-adelaide': {
      title: 'Apartment Removalists Adelaide | Unit Movers | ZQ Removals',
      description: 'Apartment removalists Adelaide for units, towers and townhouses. Plan stairs, lift bookings, loading access and inventory before requesting a quote.',
    },
    'affordable-removalists-adelaide': {
      title: 'Affordable & Cheap Removalists Adelaide | ZQ Removals',
      description: 'Looking for cheap removalists in Adelaide without compromising quality? ZQ Removals offers practical preparation advice, local moving enquiries, and applicable charges discussed before booking.',
    },
    'removalist-cost-adelaide': {
      title: 'Adelaide Removalist Cost & Rates | Get a Quote | ZQ Removals',
      description: 'Compare Adelaide removalist rates and get a moving quote. Transparent pricing for house, apartment, and office moves. Confirm applicable charges before booking.',
    },
    'furniture-removals-adelaide': {
      title: 'Furniture Removals Adelaide | Careful Movers | ZQ Removals',
      description: 'Furniture removals Adelaide for sofas, beds, whitegoods, fragile pieces, and single-item moves scoped around access and protection.',
    },
    'moving-company-adelaide': {
      title: 'Moving Company Adelaide | Local Movers | ZQ Removals',
      description: 'Moving company in Adelaide for house, apartment, office, furniture, and packing moves. Compare written scope and access planning before booking.',
    },
    'cheap-vs-fixed-price-removalists-adelaide': {
      title: 'Affordable moving costs Movers Adelaide | ZQ Removals',
      description: 'Compare cheap removalists Adelaide with moving movers so you can judge real value, scope, access risks, and move-day certainty.',
    },
    'house-removals-adelaide': {
      title: 'House Removals Adelaide | Home & Townhouse Movers | ZQ Removals',
      description: 'House removals Adelaide for homes, units, and townhouses with planning around access, inventory, timing, and furniture protection.',
    },
    'last-minute-removalists-adelaide': {
      title: 'Last Minute Removalists Adelaide | Short Notice | ZQ Removals',
      description: 'Last-minute Adelaide removalists for short-notice bookings that still need a stable plan, careful handling, and direct communication.',
    },
    'office-relocation-adelaide': {
      title: 'Office Relocation Adelaide | Business Moves | ZQ Removals',
      description: 'Office relocation services in Adelaide for businesses that need downtime control, access planning, and a staged relocation reset.',
    },
    'storage-friendly-removals-adelaide': {
      title: 'Storage Friendly Removals Adelaide | Storage Moves | ZQ Removals',
      description: 'Storage-friendly Adelaide removals for moves that include a storage stop, staged delivery, or a split handover relocation plan.',
    },
    'movers-and-packers-adelaide': {
      title: 'Movers and Packers Adelaide | Packing & Moving',
      description: 'Movers and packers Adelaide for professional home packing, unpacking, and moving services. Get a moving quote with verified local packing crews.',
    },
    'small-removals-adelaide': {
      title: 'Small Removals Adelaide | Single Item Movers',
      description: 'Small removals Adelaide for apartments, study rooms, single heavy items, and small loads. Safe handling, access planning, and transparent hourly rates.',
    },
    'removalists-adelaide-prices': {
      title: 'Removalists Adelaide Prices | Truck Rates | ZQ Removals',
      description: `Adelaide removalist rates inc GST: small truck ${movingRates.smallTruckInc}, 2 men ${movingRates.twoMenAndTruckInc}, 3 men ${movingRates.threeMenAndTruckInc}/30 min. ${movingRates.policyCompact} Request a quote.`,
    },
    'office-removalists-adelaide': {
      title: 'Office Removalists Adelaide | B2B Commercial Relocations',
      description: 'Office removalists Adelaide for business moves, corporate relocations, and B2B transitions. Planned downtime control, lift bookings, and moving quote.',
    },
  };
  const seoOverride = commercialSeoOverrides[page.slug] || {};
  const title = buildTitle(seoOverride.title || page.title, 'quote');
  const description = buildDescription(
    seoOverride.description || page.description,
  );
  const pageImage = getGeneratedPageImage({ type: 'commercial', slug: page.slug, title: page.title });
  const intentProfile = buildCommercialIntentProfile(page);
  return {
    output: `${page.slug}/index.html`,
    layout: 'standard',
    generatedKind: 'commercial',
    title,
    description,
    canonical,
    robots: seoConfig.robots,
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonical,
    ogImage: pageImage?.url || DEFAULT_OG_IMAGE,
    ogImageAlt: pageImage?.alt || title,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: pageImage?.url || DEFAULT_OG_IMAGE,
    heroImage: pageImage?.path || '',
    heroImageAlt: pageImage?.alt || '',
    intentProfile,
    lastmodSources: GENERATED_LASTMOD_SOURCES,
    jsonLd: [
      JSON.stringify(buildLocalBusinessSchema()),
      ...(pageImage
        ? [JSON.stringify(buildImageObjectSchema({
            id: canonical,
            url: pageImage.url,
            name: pageImage.title,
            caption: pageImage.caption,
          }))]
        : []),
      JSON.stringify(buildServiceSchema({
        id: canonical,
        name: page.title,
        serviceType: page.title,
        areaServed: ['Adelaide', ...seoConfig.serviceAreas],
        description,
      })),
      JSON.stringify(buildBreadcrumbSchema([
        { name: 'Home', url: SITE_URL },
        { name: page.title, url: canonical },
      ], canonical)),
      JSON.stringify(buildFAQSchema(['moving-company-adelaide', 'removalists-adelaide-prices', 'cheap-removalists-adelaide', 'same-day-removalists-adelaide'].includes(page.slug) ? getPriorityCommercialFaqItems(page.slug) : page.faq, canonical)),
    ],
    contentHtml: renderCommercialContent(page, canonical, pageImage),
  };
}

function renderOverviewPage() {
  return `<main id="main-content"><section class="section"><div class="container"><h1>ZQ SEO V4</h1><p>Centralised SEO architecture for scalable Adelaide local landing pages, service pages, guides, and automated sitemap generation.</p></div></section></main>`;
}

function getInterstateRouteProfile({ slug, destination, routeName, distance, highway }) {
  const configured = interstateRouteProfilesV7[slug] || {};
  const destinationLabel = configured.destinationLabel || destination;
  const isRemovalistsRoute = slug.endsWith('-removalists');
  const routeType = isRemovalistsRoute ? 'removalists' : 'removals';
  const baseIntro =
    configured.intro ||
    `This route is for interstate removals from Adelaide to ${destinationLabel}, with pickup access, inventory, packing needs, route timing, and destination handover reviewed before the quote is finalised.`;

  return {
    destinationLabel,
    routeType,
    seoTitle: `${routeName} ${configured.titleSuffix || (isRemovalistsRoute ? 'Removalists From Adelaide' : 'Removals')}`,
    description:
      configured.description ||
      `${routeName} ${routeType} with inventory review, packing notes, pickup access checks and destination handover planning before quoting.`,
    intro: baseIntro,
    destinationPlanning:
      configured.destinationPlanning ||
      `${destinationLabel} delivery planning should cover parking, carry distance, building access, lift bookings where relevant, and handover timing without implying ZQ Removals has a local destination office.`,
    disambiguation: configured.disambiguation || '',
    whoFor: [
      'Households leaving Adelaide for an interstate home, unit, townhouse, or apartment.',
      'Customers who need packing, furniture handling, access notes, or a staged delivery plan included in the same quote brief.',
      'Business or mixed-inventory moves where desks, documents, monitors, stock, or storage stops must be separated from household items.',
    ],
    routePlanning: [
      `The ${routeLabel(distance, highway)} should be planned around realistic pickup, transit, and delivery windows.`,
      'Availability depends on crew schedule, route grouping, inventory volume, access conditions, and preferred dates.',
      'The quote should include pickup and delivery property types, parking notes, stairs, lifts, heavy items, fragile items, and packing scope.',
    ],
    pickupPlanning: [
      'Confirm the Adelaide pickup suburb, property type, driveway or loading-zone position, stairs, lifts, and any body-corporate or building rules.',
      'List heavy furniture, fragile pieces, whitegoods, garage stock, office equipment, and items that need to be loaded or delivered first.',
    ],
    deliveryPlanning: [
      configured.destinationPlanning ||
        `${destinationLabel} delivery planning should cover truck stopping options, access rules, carry distance, stairs, lifts, and key handover timing.`,
      'Destination access notes should be supplied before the quote is approved so the delivery side is not treated as a generic endpoint.',
    ],
    packingNotes: [
      'Interstate moves reward cleaner packing, stronger labelling, and careful separation of fragile, heavy, office, and priority-room items.',
      'Cartons, wrapping, furniture blankets, and item grouping should be discussed before the move date so the load order supports the delivery plan.',
    ],
    quoteFactors: [
      'Inventory volume and truck space',
      'Access at both addresses',
      'Packing and protection scope',
      'Preferred date and route availability',
      'Heavy, fragile, office, storage, or multi-stop items',
    ],
    faqItems: buildInterstateRouteFaqItems({ routeName, destinationLabel, disambiguation: configured.disambiguation }),
  };
}

function buildInterstateRouteFaqItems({ routeName, destinationLabel, disambiguation = '' }) {
  const items = [
    {
      question: `Do you offer ${routeName} removalists from Adelaide?`,
      answer: `Yes. ZQ Removals can quote interstate removals from Adelaide to ${destinationLabel} after reviewing route, access, inventory, packing, and timing details.`,
    },
    {
      question: 'Is this a destination local-office page?',
      answer: `No. This page describes interstate removals from Adelaide to ${destinationLabel}. It does not claim a local office at the destination.`,
    },
    {
      question: 'What details make the interstate quote more accurate?',
      answer: 'Pickup and delivery suburbs, property types, stairs, lifts, parking, inventory volume, heavy items, fragile items, packing needs, and preferred dates all improve quote accuracy.',
    },
    {
      question: 'Are route dates subject to availability?',
      answer: 'Yes. Interstate scheduling is subject to availability because crew timing, route grouping, inventory size, and access at both addresses all affect the booking window.',
    },
    {
      question: 'What should be packed differently for interstate removals?',
      answer: 'Fragile, heavy, office, and priority-room items should be labelled clearly and packed for longer handling windows so the delivery sequence is easier to manage.',
    },
  ];

  if (disambiguation) {
    items.splice(1, 0, {
      question: 'Is this page for Smithfield NSW or Smithfield SA?',
      answer: disambiguation,
    });
  }

  return items;
}

function buildInterstatePricingCards({ destination, distance, highway }) {
  return [
    {
      title: 'Inventory-based volume',
      copy: 'Interstate quotes are shaped by inventory volume, large furniture, fragile items, and whether the load includes household, office, storage, or mixed-use items.',
      points: [
        'Room-by-room inventory review',
        'Large furniture items measured',
        'Truck space and load sequence checked before quoting',
      ],
    },
    {
      title: 'Access and logistics',
      copy: `The distance to ${destination} is fixed, but access at both ends can change the plan. We account for everything from service lifts to narrow street positioning.`,
      points: [
        'Loading dock coordination',
        'Stair and long-carry factors',
        'Shuttle vehicle needs identified',
      ],
    },
    {
      title: 'Packing and handover notes',
      copy: `For an ${routeLabel(distance, highway)}, wrapping, carton quality, labelling, and handover notes need to be discussed before the booking is confirmed.`,
      points: [
        'Furniture blankets and wrapping scope discussed',
        'Fragile and priority items labelled',
        'Owner-confirmed insurance details can be added when provided',
      ],
    },
  ];
}

function routeLabel(distance = '', highway = '') {
  const label = String(distance).replace(/^approx\.\s*/i, '').trim();
  const prefix = /^approx\./i.test(String(distance)) ? 'approximately ' : '';
  const [km, via] = label.split(/\s+via\s+/i);
  return `${prefix}${km} drive${via ? ` via ${via}` : ''}${highway ? ` (${highway})` : ''}`;
}

function buildInterstateWindowCards({ destination, distance }) {
  return [
    {
      title: 'Pickup timing',
      copy: 'Agree the Adelaide pickup date and start time early so cleaning, key return and final meter readings can be planned around it.',
      points: ['Pickup date confirmed in the quote', 'Access notes for the Adelaide address', 'Load order agreed before move day'],
    },
    {
      title: 'Delivery window',
      copy: `Ask for the expected delivery window to ${destination} when you request a quote, and confirm how and when you will be contacted before arrival.`,
      points: ['Expected transit time confirmed in writing', 'Contact details for move day', 'Destination access notes supplied early'],
    },
    {
      title: 'Your own travel',
      copy: 'Plan your own travel so someone is at the destination to receive the delivery and confirm where each room’s items should go.',
      points: ['Key handover timing at the new address', 'Short-term accommodation if dates do not align', 'A contact person at the destination'],
    },
  ];
}

function renderInterstateContent({ slug, destination, routeName, distance, highway, support }) {
  const cta = 'Get a Moving Quote';
  const profile = getInterstateRouteProfile({ slug, destination, routeName, distance, highway });
  const pricingCards = buildInterstatePricingCards({ destination, distance, highway });
  const windowCards = buildInterstateWindowCards({ destination, distance });
  const requiredLinkCards = [
    { eyebrow: 'Service hub', title: 'Interstate removals Adelaide', copy: 'Use the service hub for the broader long-distance move process from Adelaide.', href: '/services/interstate-removals-adelaide/', cta: 'Open interstate service' },
    { eyebrow: 'Published rates', title: 'Adelaide removalist prices', copy: 'See the published crew rates and the details a quote needs before you send the route.', href: '/removalists-adelaide-prices/', cta: 'View published rates' },
    { eyebrow: 'Checklist', title: 'Interstate moving checklist Adelaide', copy: 'Use the checklist to prepare both addresses and the handover details.', href: '/adelaide-moving-guides/interstate-moving-checklist-adelaide/', cta: 'Open interstate checklist' },
    { eyebrow: 'Quote form', title: 'Get a moving quote', copy: 'Submit the move brief once the key route and access details are ready.', href: '/contact-us/#quote-form', cta: 'Request quote' },
  ];
  const serviceCards = support.services.map((item, index) => ({
    eyebrow: index === 0 ? 'Interstate service' : 'Moving service',
    title: toTitle(item.label),
    copy: `Moving to ${destination} requires ${item.label.toLowerCase()} that accounts for the ${distance} journey and the specific logistics of ${destination} deliveries.`,
    href: item.href,
    cta: item.label,
  }));
  const guideCards = support.guides.map((item, index) => ({
    eyebrow: index === 0 ? 'Interstate planning' : 'Route guide',
    title: toTitle(item.label),
    copy: `Use this guide to prepare for your Adelaide to ${destination} relocation.`,
    href: item.href,
    cta: item.label,
  }));
  const siblingCards = support.siblings.map((item, index) => ({
    eyebrow: index === 0 ? 'Other route' : 'Related corridor',
    title: item.label,
    copy: `Compare the ${item.label} route if you are weighing different interstate destinations from Adelaide.`,
    href: item.href,
    cta: item.label,
  }));

  return `<main id="main-content" data-generated-page="interstate-v5">
${renderPageHero({
  eyebrow: 'Interstate Removals Adelaide',
  title: `${profile.seoTitle} with route-specific planning`,
  lead: profile.intro,
  supporting: [
    `The ${routeLabel(distance, highway)} should be scoped around inventory volume, access at both ends, and realistic delivery timing.`,
    `Pickup is from Adelaide, and access at the ${destination} delivery address is reviewed before the booking is confirmed.`,
  ],
  points: [
    'Interstate removals from Adelaide to the destination',
    'Moving quote after route and access review',
    'Packing and inventory notes scoped before booking',
    'Subject to availability for preferred dates',
  ],
  primaryCta: { href: '/contact-us/#quote-form', label: cta },
  secondaryCta: { href: '/interstate-removals-adelaide/', label: 'View all routes' },
  pageType: 'interstate',
  breadcrumbs: [
    { href: '/', label: 'Home' },
    { href: '/interstate-removals-adelaide/', label: 'Interstate Removals' },
    { label: routeName },
  ],
})}

${renderAeoAnswerBlock({
  module: 'interstate-aeo-answer',
  question: `Can ZQ Removals help with ${routeName} moves?`,
  answer: `Yes. ZQ Removals can quote ${routeName} interstate removals from Adelaide after reviewing access, inventory, packing, timing, and destination handover details.`,
  links: [
    { href: '/services/interstate-removals-adelaide/', label: 'Interstate removals service' },
    { href: '/removalists-adelaide-prices/', label: 'Adelaide removalist prices' },
    { href: '/contact-us/#quote-form', label: 'Request route quote' },
  ],
})}
${profile.disambiguation ? renderTextSection({
  module: 'route-disambiguation',
  eyebrow: 'Destination clarity',
  heading: 'Is this Smithfield NSW or Smithfield SA?',
  intro: profile.disambiguation,
  paragraphs: [
    'Use this page only when the move leaves Adelaide for Smithfield NSW in Western Sydney. For Smithfield SA, Smithfield Plains, or other northern Adelaide moves, use the local Adelaide suburb and northern Adelaide hub pages.',
  ],
}) : ''}
${renderValueCardSection({
  module: 'route-who-for',
  eyebrow: 'Route fit',
  heading: `Who this ${routeName} route is for`,
  intro: `When the move starts in Adelaide and the destination is ${profile.destinationLabel}.`,
  cards: profile.whoFor.map((copy, index) => ({
    title: ['Household interstate moves', 'Packing or furniture-heavy routes', 'Business or mixed inventory'][index] || 'Route fit',
    copy,
  })),
  soft: true,
})}
${renderValueCardSection({
  module: 'interstate-pricing',
  eyebrow: 'Pricing factors',
  heading: `What affects your ${routeName} move quote`,
  intro: `Interstate pricing depends on inventory volume, access at both ends and the delivery schedule for your ${destination} route.`,
  cards: pricingCards,
})}
${renderValueCardSection({
  module: 'route-planning-considerations',
  eyebrow: 'Route planning considerations',
  heading: `Route planning considerations for ${routeName}`,
  intro: 'Interstate work should be planned from the actual brief, not from a generic city-to-city label.',
  cards: profile.routePlanning.map((copy, index) => ({
    title: ['Route timing', 'Subject to availability', 'Quote inputs'][index] || 'Planning note',
    copy,
  })),
  soft: true,
})}

${renderValueCardSection({
  module: 'interstate-windows',
  eyebrow: 'Timing & Logistics',
  heading: `Planning your ${profile.destinationLabel} delivery window`,
  intro: `Moving ${distance} requires an organized schedule. We provide clear windows for both pickup and final delivery.`,
  cards: windowCards,
})}
${slug === 'adelaide-to-sydney-removalists' ? renderTextSection({
  module: 'interstate-reverse-corridor',
  eyebrow: 'Reverse corridor',
  heading: 'Moving from eastern Sydney back to Adelaide?',
  intro: 'If your move starts in Sydney’s eastern suburbs rather than Adelaide, start with our dedicated pickup guide.',
  paragraphs: ['For households leaving terraces, semi-detached homes or apartments near Centennial Park, read our <a href="/removalists-queens-park/">Queens Park NSW to Adelaide pickup guide</a> to prepare parking notes, stair counts and door measurements before requesting an interstate quote.'],
}) : ''}

${renderValueCardSection({
  module: 'adelaide-pickup-planning',
  eyebrow: 'Pickup planning in Adelaide',
  heading: `Pickup planning in Adelaide for ${routeName}`,
  intro: 'The Adelaide end sets the foundation for the whole route.',
  cards: profile.pickupPlanning.map((copy, index) => ({
    title: ['Access at origin', 'Inventory and priority items'][index] || 'Pickup note',
    copy,
  })),
  soft: true,
})}
${renderValueCardSection({
  module: 'destination-delivery-planning',
  eyebrow: 'Delivery planning at destination',
  heading: `Delivery planning in ${profile.destinationLabel}`,
  intro: 'The destination end should be reviewed before the booking is accepted.',
  cards: profile.deliveryPlanning.map((copy, index) => ({
    title: ['Destination access', 'Handover notes'][index] || 'Delivery note',
    copy,
  })),
})}
${renderValueCardSection({
  module: 'inventory-packing-notes',
  eyebrow: 'Inventory and packing notes',
  heading: `Inventory and packing notes for ${routeName}`,
  intro: 'Interstate loads benefit from cleaner grouping, labelling, and quote detail.',
  cards: profile.packingNotes.map((copy, index) => ({
    title: ['Packing quality', 'Load sequence'][index] || 'Packing note',
    copy,
  })),
  soft: true,
})}
${renderValueCardSection({
  module: 'route-quote-factors',
  eyebrow: 'Quote factors',
  heading: `Quote factors for ${routeName}`,
  intro: 'These are the details to send before asking for a moving route review.',
  cards: profile.quoteFactors.map((factor) => ({
    title: factor,
    copy: ROUTE_QUOTE_FACTOR_GUIDANCE[factor]
      || 'Share this detail when you request a quote so the route can be scoped from the start.',
  })),
})}
${renderRouteCardSection({
  module: 'required-route-links',
  eyebrow: 'Next steps',
  heading: 'Route links to keep the brief moving',
  intro: 'These pages connect the interstate route to service, quote, price, checklist, and enquiry paths.',
  cards: requiredLinkCards,
  soft: true,
})}
${renderRouteCardSection({
  module: 'related-services',
  eyebrow: 'Service support',
  heading: 'Recommended services for interstate moves',
  intro: 'Long-distance relocations benefit from specialized packing and handling services.',
  cards: serviceCards,
  soft: true,
})}
${renderRouteCardSection({
  module: 'related-guides',
  eyebrow: 'Planning resources',
  heading: `Guides to help your move to ${destination}`,
  intro: 'Review our professional guides to sharpen your planning before the transit day.',
  cards: guideCards,
})}
${renderRouteCardSection({
  module: 'sibling-routes',
  eyebrow: 'Related routes',
  heading: 'Compare other interstate corridors',
  intro: 'These routes are common alternatives when leaving Adelaide for major Australian hubs.',
  cards: siblingCards,
  soft: true,
})}
${renderQuoteStrip({
  eyebrow: 'Request a Quote',
  heading: `Get your moving quote for ${routeName}`,
  copy: `Plan your move to ${profile.destinationLabel} with a clear route brief. Preferred dates and route timing are subject to availability after access and inventory review.`,
  primaryCta: { href: '/contact-us/#quote-form', label: 'Get My Moving Quote' },
  secondaryCta: { href: '/interstate-removals-adelaide/', label: 'View All Routes' },
  pageType: 'interstate',
})}
${renderFaqSectionBlock({
  module: 'interstate-route-faq',
  eyebrow: 'Route FAQ',
  heading: `Questions people ask about ${routeName} removalists`,
  intro: 'These answers keep the route accurate without claiming a destination office or unsupported credentials.',
  items: profile.faqItems,
})}
</main>`;
}

function buildSuburbComplexityCards({ suburb, logisticsLabel, clusterKey }) {
  const traits = buildSuburbTraits(logisticsLabel, clusterKey);
  return [
    {
      title: 'Property Mix & Access',
      copy: `Quotes for ${suburb} relocations often change based on whether the home is a standard residential block, a modern unit, or a multi-storey townhouse.`,
      points: [
        traits.includes('apartment') ? 'Lift booking and dock windows are high-priority' : 'Driveway width and clearance should be noted',
        traits.includes('heritage') ? 'Tighter entries require more careful furniture flow' : 'Carry distance from truck to entry affects labour timing',
        'Stairs and multi-level floorplans change the staging order',
      ],
    },
    {
      title: 'Inventory & Protection',
      copy: 'The volume of furniture is only one part of the quote. The number of fragile pieces and the overall protection level needed for the transit also shape the plan.',
      points: [
        'Carton counts and packing status confirmed early',
        'Large furniture or heavy gym gear listed in the brief',
        'High-value or delicate finishes identified for wrapping',
      ],
    },
    {
      title: 'Route & Timing Factors',
      copy: `Moving in the ${suburb} area means coordinating with local traffic patterns and parking restrictions that can influence the overall move window.`,
      points: [
        'Peak hour windows avoided to keep timing predictable',
        'Loading zones or street parking permits checked early',
        'Multi-stop routes or storage drop-offs planned in sequence',
      ],
    },
  ];
}

function buildSuburbLocalServiceCards({ slug, suburb, intents }) {
  const localCards = [];

  if (intents?.hasApartment) {
    localCards.push({
      href: `/apartment-removalists-${slug}/`,
      label: `apartment removalists ${suburb}`,
      title: 'Apartment removalists',
      copy: 'Apartment access.',
      cta: 'Open apartment page',
    });
  }

  if (intents?.hasOffice) {
    localCards.push({
      href: `/office-removals-${slug}/`,
      label: `office removals ${suburb}`,
      title: 'Office removals',
      copy: 'Office planning.',
      cta: 'Open office page',
    });
  }

  if (intents?.hasPacking) {
    localCards.push({
      href: `/packing-services-${slug}/`,
      label: `packing services ${suburb}`,
      title: 'Packing services',
      copy: 'Packing support.',
      cta: 'Open packing page',
    });
  }

  return localCards;
}

function buildSuburbServiceCards({ suburb, supportProfile, intents = {} }) {
  const generalLinks = uniqueLinkItems([
    ...(supportProfile.services || []),
    { href: '/house-removals-adelaide/', label: 'house removals Adelaide' },
    { href: '/furniture-removalists-adelaide/', label: 'furniture removalists Adelaide' },
    { href: '/office-removals-adelaide/', label: 'office removals Adelaide' },
    { href: '/packing-services-adelaide/', label: 'packing services Adelaide' },
    { href: '/interstate-removals-adelaide/', label: 'interstate removals Adelaide' },
  ]).filter((item) => intents.hasOffice || normalizeInternalHref(item.href) !== '/office-removals-adelaide/');

  const serviceDescriptions = {
    '/house-removals-adelaide/': 'Plan the room inventory, garage items and unloading order for a full-home move.',
    '/furniture-removalists-adelaide/': 'Share dimensions, fragile finishes and the access path for bulky furniture.',
    '/office-removals-adelaide/': 'Coordinate workstations, equipment, building access and the order your business needs to restart.',
    '/packing-services-adelaide/': 'Decide which rooms need packing help and identify delicate items before moving day.',
    '/interstate-removals-adelaide/': 'Plan pickup, packing and delivery access at both ends of a longer route.',
  };

  return generalLinks
    .slice(0, 5)
    .map((item, index) => ({
      eyebrow: index === 0 ? 'Related service' : 'Moving service',
      title: toTitle(item.label),
      copy: serviceDescriptions[normalizeInternalHref(item.href)] || `Review service options and access requirements for your move from ${suburb}.`,
      href: item.href,
      cta: item.label,
    }));
}

function buildSuburbInterstateCards(suburb) {
  return [
    {
      eyebrow: 'Interstate route',
      title: 'Adelaide to Sydney removalists',
      copy: `Use this route page when ${withArticle(suburb)} move also needs Sydney delivery timing, packing, and destination access planning.`,
      href: '/adelaide-to-sydney-removalists/',
      cta: 'Adelaide to Sydney removalists',
    },
    {
      eyebrow: 'Interstate route',
      title: 'Adelaide to Melbourne removalists',
      copy: `Open the Melbourne route page if the ${suburb} brief needs interstate handover planning beyond a local Adelaide move.`,
      href: '/adelaide-to-melbourne-removalists/',
      cta: 'Adelaide to Melbourne removalists',
    },
    {
      eyebrow: 'Interstate route',
      title: 'Adelaide to Brisbane removalists',
      copy: `Review the Brisbane route page if the ${suburb} job includes a Queensland delivery and an interstate quote.`,
      href: '/adelaide-to-brisbane-removals/',
      cta: 'Adelaide to Brisbane removalists',
    },
  ];
}


const priorityRateFaq = { question: 'What are the published ZQ Removals rates?', answer: movingRates.summary };
const priorityLargeTruckRateFaq = { question: 'What are the published ZQ Removals rates?', answer: movingRates.largeTruckSummary };
const FULL_RATE_FAQ_SLUGS = new Set(['removalists-adelaide', 'removalists-adelaide-prices', 'cheap-removalists-adelaide', 'apartment-removalists-adelaide']);
const rateFaqFor = (slug) => (FULL_RATE_FAQ_SLUGS.has(slug) ? priorityRateFaq : priorityLargeTruckRateFaq);
const priorityQuoteFaq = { question: 'What details should I send for a moving quote?', answer: 'Send both addresses, your preferred date, a furniture and box list, stairs or lift access, parking restrictions and any packing requirements. These details help estimate moving time and applicable charges.' };

// Hyde Park and Unley Park are separate inner-south suburbs with their own landing pages, so each carries its
// own copy, nearby links and FAQs instead of a name-swapped template.
const prioritySuburbProfiles = {
  // Andrews Farm is the ZQ Removals base (business.mjs: Andrews Farm, SA 5114). It sits in the City of Playford.
  // Other facts below are general area knowledge only; no distances, travel times, council rules or statistics are claimed.
  'andrews-farm': {
    h1: 'Andrews Farm removalists: local house, unit and furniture moves',
    lead: 'ZQ Removals is based in Andrews Farm, SA 5114, so moves that start or finish here begin close to the crew. Send both addresses and what needs moving, and we will discuss the crew size and likely moving time.',
    points: ['Local base in Andrews Farm, SA 5114', 'House, unit and furniture moves', movingRates.policyCompact],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Based in Andrews Farm',
        heading: 'Moving house or furniture from Andrews Farm',
        intro: 'A local base does not change what the crew needs to know before moving day.',
        paragraphs: [
          'Andrews Farm is where ZQ Removals is based, so a move that starts or ends here is a local job for the northern suburbs. The details still decide the time on site: how many rooms, how much furniture, and how far the truck is from the front door.',
          'Send both addresses, your preferred date, a furniture and box list, and photos of larger pieces. If the other address is in a different suburb, say which one, so the access notes for both ends can be agreed before the move.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Access matters',
        heading: 'Driveways, garages and estate streets in Andrews Farm',
        intro: 'Newer estate streets are usually easy to drive, but the loading plan still depends on the property.',
        paragraphs: [
          'Many homes in this part of Adelaide’s north are family houses with a garage and a driveway. Tell us whether the truck can reach the garage door or the front door, and whether parked cars or bins are likely to narrow the street on the day.',
          'For a two-storey home or a townhouse, count the stairs and note any turns on the staircase. For a unit, check where visitors can park and how far it is from the entrance to the truck, because carry distance adds to moving time.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Family homes',
        heading: 'Garage and outdoor items in an Andrews Farm move',
        intro: 'The inventory that gets missed is usually outside the house.',
        paragraphs: [
          'Family home moves in the north often include more than the house contents: shelving and tool benches in the garage, a spare fridge or freezer, outdoor settings, bikes, trampolines and garden equipment. List these separately, because bulky and awkward items change the crew size and the loading order.',
          'If a trampoline, swing set or large outdoor setting has to be dismantled, say so in the brief. Disassembly takes time before loading, and it is easier to allow for it in the quote than to discover it on the day.',
          'Andrews Farm is in the City of Playford. If your address is near Stebonheath Park or the Andrews Farm Shopping Centre, tell us where the truck can stop, because shared streets and visitor parking near local shops and parks can limit where it can park.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Moves from the north',
        heading: 'Moving to or from Andrews Farm',
        intro: 'Most moves from Andrews Farm stay in the northern suburbs, but some travel further.',
        paragraphs: [
          'Andrews Farm sits among Munno Para, Blakeview, Elizabeth, Salisbury and Gawler, and moves between these suburbs are mostly loading and unloading time. Use the nearby suburb pages below when the other address is in one of them.',
          'If you are moving across to inner Adelaide, the coast or another state, tell us early.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Before you book',
        heading: 'What you can check about ZQ Removals first',
        intro: 'Ratings and business details are listed so you can verify them before you request a quote.',
        paragraphs: [
          'ZQ Removals is rated {{google.rating}} from {{google.reviewCount}} Google reviews across all jobs, not only Andrews Farm. You can read them on the ZQ Removals Google Business Profile before you request a quote.',
          'ZQ Removals Adelaide trades under ABN 97 954 095 119. Ask about current cover details, building requirements and move protection before booking.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Munno Para', copy: 'Moving between Andrews Farm and Munno Para? Include the access details for both addresses.', href: '/removalists-munno-para/', cta: 'View Munno Para removalists' },
      { title: 'Removalists Blakeview', copy: 'Estate homes in Blakeview have their own access notes.', href: '/removalists-blakeview/', cta: 'View Blakeview removalists' },
      { title: 'Removalists Elizabeth', copy: 'Planning a move that starts or ends in Elizabeth? Check the local access notes.', href: '/removalists-elizabeth/', cta: 'View Elizabeth removalists' },
      { title: 'Removalists Salisbury', copy: 'Houses, townhouses and units around John Street and Parabanks.', href: '/removalists-salisbury/', cta: 'View Salisbury removalists' },
      { title: 'Removalists Gawler', copy: 'Gawler combines older character homes with newer estates.', href: '/removalists-gawler/', cta: 'View Gawler removalists' },
      { eyebrow: 'Service area', title: 'Northern Adelaide removalists', copy: 'The northern suburbs hub covers the wider service area.', href: '/removalists-northern-adelaide/', cta: 'Northern Adelaide hub' },
      { eyebrow: 'Moving service', title: 'Packing help', copy: 'Kitchen contents, glassware and fragile items can be packed before the move.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Moving service', title: 'Interstate removals', copy: 'Moving from Andrews Farm to another state? Check what to send first.', href: '/interstate-removals-adelaide/', cta: 'Interstate moving information' },
    ],
    faqs: [
      { question: 'What affects the price of an Andrews Farm move?', answer: 'Andrews Farm moves are charged by time on site, so the total depends on the volume of items, access, stairs, carry distance and packing. ZQ Removals gives a transparent-rate quote using its published rates. ' + movingRates.summary },
      { question: 'Do you service Andrews Farm?', answer: 'Yes. Andrews Farm is where ZQ Removals is based, and the crew moves homes, units and furniture across Andrews Farm, the northern suburbs and metropolitan Adelaide.' },
      { question: 'Can you move furniture in Andrews Farm?', answer: 'Yes. Single pieces and furniture-only moves can be quoted. Send the item list, dimensions and access notes for both addresses.' },
      { question: 'Can you do a same-day or last-minute move from Andrews Farm?', answer: 'Availability for a same-day, urgent or last-minute move depends on the crew calendar. Call 0433 819 989 to check availability before you book.' },
      { question: 'How do I get a quote for Andrews Farm?', answer: 'Send both addresses, your preferred date, a furniture and box list, stairs or lift access, parking restrictions and any packing requirements through the quote form, or call 0433 819 989 to discuss the move.' },
      { question: 'Is ZQ Removals based in Andrews Farm?', answer: 'Yes. ZQ Removals is based in Andrews Farm, SA 5114, and moves homes, units and furniture across metropolitan Adelaide and interstate.' },
      { question: 'Do you move homes in Munno Para, Blakeview and Elizabeth?', answer: 'Yes. These northern suburbs each have their own page. Send both addresses and the access notes, and we will discuss the crew size and moving time.' },
      { question: 'Can you move garage and outdoor items as well as the house?', answer: 'Yes. List garage shelving, fridges, outdoor settings, bikes and play equipment in the brief, and say which pieces need dismantling so the time allowed matches the work.' },
      { question: 'Can you move me from Andrews Farm to another state?', answer: 'Yes. Interstate pricing is route-specific, so send both addresses, the inventory and your preferred dates and ask for an interstate quote.' },
      { question: 'Is a 2-man or 3-man crew better for an Andrews Farm house move?', answer: 'For a typical Andrews Farm family home, the crew size depends on how much is in the garage and outdoors as well as inside. Send the inventory and access notes and we will discuss whether 2 men or 3 men suits the move.' },
    ],
  },
  // Grange facts used (checked 2026-11-30): Wikipedia "Grange, South Australia" (Grange Ward, City of Charles Sturt;
  // postcode 5022; adjoining Tennyson, West Lakes, Seaton, Henley Beach, Fulham Gardens; partial frontage to Gulf St
  // Vincent; Grange Jetty on Grange Beach; the esplanade; Grange and East Grange stations on the Grange line; Grange Road,
  // Seaview Road, Military Road and Frederick Road) and ABS 2021 Census QuickStats SAL40530 (dwelling structure and
  // tenure). No distances, travel times, parking rules or council permit requirements are claimed.
  'grange': {
    h1: 'Grange removalists: coastal houses, townhouses and units',
    lead: 'Moving in or out of Grange, SA 5022? ZQ Removals moves houses, townhouses, units and furniture in Grange and the western coastal suburbs. Send both addresses, the inventory and the street parking near each entrance, and we will discuss the crew size and moving time.',
    points: ['Houses, townhouses and units near the coast', movingRates.policyCompact, 'Street parking and carry distance checked before booking'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Moving in Grange',
        heading: 'Planning a Grange house or unit move',
        intro: 'Grange is a coastal suburb in the City of Charles Sturt, between the beach and the West Lakes and Fulham Gardens side.',
        paragraphs: [
          'Grange has partial frontage to Gulf St Vincent, with Grange Beach, the Grange Jetty and the esplanade on its western side. It adjoins Tennyson, West Lakes, Seaton, Henley Beach and Fulham Gardens, so many moves here are short local trips, while others head into the city along Grange Road.',
          'The move time depends less on the suburb than on each address: how many rooms, how much furniture, how far the truck can stop from the door, and whether there are stairs or a lift. Send both addresses, your preferred date, a furniture and box list, and photos of the larger pieces.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Access and parking',
        heading: 'Street parking, the esplanade and main roads',
        intro: 'Where the truck can stop decides how long every carry takes.',
        paragraphs: [
          'For a house, tell us whether the truck can use the driveway or has to stay on the street, and whether parked cars, bins or trees narrow the kerb on the day. For a unit or townhouse, check where visitors can park and how far that is from the entrance, because the carry distance is repeated for every item.',
          'If your address is on or near the esplanade, Seaview Road, Military Road or Grange Road, check the posted parking signs for the day and time of the move and tell us what they say. If the closest legal space is not outside the door, measure the walk from the nearest one so the quote allows for it.',
          'Grange and East Grange railway stations are on the Grange line, which runs through the suburb. If your street is near the line or a station, say so, because loading next to a crossing or a station car park needs a clear place for the truck to wait.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Grange',
        heading: 'What Grange homes look like on moving day',
        intro: 'The census gives a picture of the suburb; your own two addresses decide the plan.',
        paragraphs: [
          'At the 2021 Census, 63.8% of the 2,464 occupied private dwellings in Grange were separate houses, 19.5% were semi-detached, row, terrace or townhouse dwellings and 16.5% were flats or apartments. Those figures describe the suburb as a whole, not your street.',
          'For a separate house, list the garage, shed and outdoor items as well as the rooms: outdoor settings, bikes, surfboards, kayaks, barbecues and garden equipment add loading time. For a townhouse, count the internal stairs and note any tight turns; for an apartment, say which floor, whether there is a lift, and whether the building needs the lift booked.',
          'The same census recorded 23.6% of occupied dwellings as rented. If you are leaving a rental, confirm the key-return and cleaning deadline before you choose a start time. Source: ABS 2021 Census QuickStats, Grange (SA).',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Moves to and from Grange',
        heading: 'Local, cross-town and interstate moves',
        intro: 'Most Grange moves stay in the western suburbs, but some travel further.',
        paragraphs: [
          'Moves between Grange and Henley Beach, West Lakes, Seaton, Fulham Gardens or Tennyson are mostly loading and unloading time. Use the nearby suburb pages below when the other address is one of them.',
          'If you are moving to the eastern suburbs, the hills or another state, tell us early so the crew, truck and timing are planned around the whole route.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Before you book',
        heading: 'What you can check about ZQ Removals first',
        intro: 'Ratings and business details are listed so you can verify them before you request a quote.',
        paragraphs: [
          'ZQ Removals is rated {{google.rating}} from {{google.reviewCount}} Google reviews across all jobs, not only Grange. You can read them on the ZQ Removals Google Business Profile before you request a quote.',
          'ZQ Removals Adelaide trades under ABN 97 954 095 119. Ask about current cover details, building requirements and move protection before booking.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Henley Beach', copy: 'Moving between Grange and Henley Beach? Include the access details for both addresses.', href: '/removalists-henley-beach/', cta: 'View Henley Beach removalists' },
      { title: 'Removalists West Lakes', copy: 'West Lakes adjoins Grange to the north-east and has its own notes on waterfront homes and units.', href: '/removalists-west-lakes/', cta: 'View West Lakes removalists' },
      { title: 'Removalists Semaphore', copy: 'Semaphore is further north along the coast, with its own beachside access notes.', href: '/removalists-semaphore/', cta: 'View Semaphore removalists' },
      { title: 'Removalists West Beach', copy: 'West Beach is further south along the coast, beside Adelaide Airport.', href: '/removalists-west-beach/', cta: 'View West Beach removalists' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Whole-home moves, with the crew size matched to the inventory.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Packing help', copy: 'Packing is quoted separately. Say what needs packing when you ask for a quote.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Moving service', title: 'Interstate removals', copy: 'Moving from Grange to another state? Check what to send first.', href: '/interstate-removals-adelaide/', cta: 'Interstate moving information' },
    ],
    faqs: [
      { question: 'Do you move homes and units in Grange?', answer: 'Yes. ZQ Removals moves houses, townhouses, units and furniture in Grange and the surrounding western and coastal suburbs. Send both addresses and the access notes, and we will discuss the crew size and moving time.' },
      { question: 'What should I tell you about parking at a Grange address?', answer: 'Tell us whether the truck can use the driveway or must stop on the street, what the posted parking signs say for the day and time of the move, and how far the nearest legal space is from the entrance.' },
      { question: 'Can you move a Grange apartment or townhouse?', answer: 'Yes. Say which floor the apartment is on, whether there is a lift and whether it must be booked, and for a townhouse count the internal stairs and note any tight turns.' },
      { question: 'Can you move outdoor and beach gear as well as the house?', answer: 'Yes. List outdoor settings, bikes, surfboards, kayaks, barbecues and garden equipment separately, and say which pieces need dismantling, so the time allowed matches the work.' },
      { question: 'Do you move between Grange, Henley Beach and West Lakes?', answer: 'Yes. These suburbs each have their own page. Send both addresses and the access notes for each end.' },
    ],
  },
  // West Beach facts used (checked 2026-11-30): Wikipedia "West Beach, South Australia" (predominantly City of West
  // Torrens, remainder City of Charles Sturt, which contains most of the residential land; postcode 5024; adjoining
  // Henley Beach South, Fulham, Lockleys, Glenelg North and Adelaide Airport; West Beach Parks precinct of 135 hectares of
  // beachfront land; Tapleys Hill Road, Sir Donald Bradman Drive, Burbridge Road, Military Road; bus routes) and ABS
  // 2021 Census QuickStats SAL41564 (dwelling structure and tenure). No distances, travel times, parking rules or flight
  // path claims are made.
  'west-beach': {
    h1: 'West Beach removalists: coastal and airport-side moves',
    lead: 'From beachside units to airport-side houses, West Beach, SA 5024 moves start with one question: which entrance should the crew use, and where can the truck stop near it? Send that for both addresses with your inventory, and ZQ Removals will discuss the crew size and moving time.',
    points: ['Houses, units and furniture on the coast', movingRates.policyCompact, 'Entrances, parking and carry distance checked before booking'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Moving in West Beach',
        heading: 'Planning a West Beach move',
        intro: 'West Beach sits between the coast and Adelaide Airport, across two council areas.',
        paragraphs: [
          'West Beach is mostly in the City of West Torrens, with the rest in the City of Charles Sturt, and the Charles Sturt side contains most of the homes. It adjoins Henley Beach South, Fulham, Lockleys, Glenelg North and Adelaide Airport, and its beachfront includes the West Beach Parks precinct.',
          'Because the suburb crosses two councils and mixes holiday, unit and family-home streets, two West Beach addresses can need quite different plans. Photograph the path from each front door to the nearest place a truck could park, and list any piece that may not fit through a standard doorway.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Access and parking',
        heading: 'Entrances, parking and airport-side streets',
        intro: 'Where the truck stops and which door the crew uses decide how long each carry takes.',
        paragraphs: [
          'Tell us which entrance the crew should use at each address. For a unit or townhouse, a side or rear entrance can be closer to visitor parking than the street address suggests; for a house, say whether the truck can use the driveway or has to stay on the street.',
          'If your address is on or near Military Road, Tapleys Hill Road, Burbridge Road or Sir Donald Bradman Drive, check the posted parking signs for the day and time of the move and tell us what they say. If the nearest legal space is not outside the door, measure the walk from it so the quote allows for the longer carry.',
          'On the airport side of West Beach, check whether your street has its own access arrangements, such as a shared driveway or a gated complex, and who can open it on the day. Holiday accommodation in the West Beach Parks precinct may have its own rules about vehicles; ask the operator before booking a move there.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in West Beach',
        heading: 'What West Beach homes look like on moving day',
        intro: 'The census gives a picture of the suburb; your own two addresses decide the plan.',
        paragraphs: [
          'The 2021 Census counted 2,052 occupied private dwellings in West Beach: 65.7% separate houses, 20.7% flats or apartments and 12.6% semi-detached, row, terrace or townhouse dwellings. Roughly one home in five is a flat or apartment, so lift, stairwell and loading-area questions come up often here.',
          'Apartment move? Find out whether the building manager wants the lift padded or booked, whether there is a set loading area, and the hours moves are allowed. House move? Walk the garage and side yard before you send the inventory, because boards, bikes, outdoor furniture and garden tools are easy to leave off the list.',
          'About a quarter of West Beach homes (26.4%) were rented at that census. Tenants usually have a fixed handover time, so choose a start time that leaves room for cleaning before the keys go back. Source: ABS 2021 Census QuickStats, West Beach (SA).',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Moves to and from West Beach',
        heading: 'Local, cross-town and interstate moves',
        intro: 'Next door is often the easy part; the access at each end decides the day.',
        paragraphs: [
          'A move to Henley Beach South, Fulham, Lockleys or Glenelg North is short on the road, so the time on site is mostly carrying, loading and unloading. If you are heading inland along Sir Donald Bradman Drive or up to the northern suburbs, say so when you ask for the quote.',
          'For a move to the hills or another state, the truck, crew and timing are planned around the whole route, so tell us the destination early.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Check us first',
        heading: 'Reviews and business details',
        intro: 'You can verify these before sending a West Beach enquiry.',
        paragraphs: [
          'Google reviews for ZQ Removals cover every job, not just West Beach moves: the current rating is {{google.rating}} from {{google.reviewCount}} reviews on the ZQ Removals Google Business Profile.',
          'The business trades as ZQ Removals Adelaide under ABN 97 954 095 119. Ask what cover applies and whether your building has its own moving requirements before you book.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Henley Beach South', copy: 'Henley Beach South adjoins West Beach to the north. Include the access details for both addresses.', href: '/removalists-henley-beach-south/', cta: 'View Henley Beach South removalists' },
      { title: 'Removalists Glenelg', copy: 'Glenelg is just south, past Glenelg North, with beachside apartments and busy streets to plan around.', href: '/removalists-glenelg/', cta: 'View Glenelg removalists' },
      { title: 'Removalists Henley Beach', copy: 'Henley Beach is further north along the coast, with homes and beachside apartments.', href: '/removalists-henley-beach/', cta: 'View Henley Beach removalists' },
      { title: 'Removalists Grange', copy: 'Grange is further north again, with coastal houses, townhouses and units.', href: '/removalists-grange/', cta: 'View Grange removalists' },
      { eyebrow: 'Moving service', title: 'Apartment moves', copy: 'Lift bookings, loading areas and stairwells planned before the day.', href: '/apartment-removalists-adelaide/', cta: 'Apartment removalists' },
      { eyebrow: 'Moving service', title: 'Furniture only', copy: 'One sofa, a bed or a few large pieces can be moved without a whole-home booking.', href: '/furniture-removalists-adelaide/', cta: 'Furniture removals' },
      { eyebrow: 'Moving service', title: 'Moving interstate', copy: 'Leaving West Beach for another state? See what to send for a route quote.', href: '/interstate-removals-adelaide/', cta: 'Interstate moving information' },
    ],
    faqs: [
      { question: 'Can you move a unit or a house in West Beach?', answer: 'Both. Tell us which entrance to use at each address, the floor and lift details for a unit, and the garage and outdoor items for a house, and we will suggest a crew size.' },
      { question: 'Which council is West Beach in?', answer: 'West Beach is mostly in the City of West Torrens, with the rest in the City of Charles Sturt. If your building or street has its own access or parking rules, check them before the move and tell us what they are.' },
      { question: 'What should I tell you about access on the airport side?', answer: 'Tell us which entrance the crew should use, whether the street or complex has a shared driveway or gate, who can open it, and where the truck can legally stop.' },
      { question: 'Is a move inside the West Beach Parks precinct different?', answer: 'It can be. Holiday accommodation there may have its own vehicle and check-out rules, so ask the operator what applies and tell us before the booking is confirmed.' },
      { question: 'Do you move between West Beach and Glenelg North or Henley Beach South?', answer: 'Yes. Short moves like these are mostly carrying and loading time, so the access notes for each address matter more than the distance.' },
    ],
  },
  // Batch 2 profiles (checked 2026-11-30). Every fact comes from the suburb's Wikipedia article ("<Suburb>, South
  // Australia": council, postcode, infobox adjoining suburbs, named roads and landmarks) and its ABS 2021 Census
  // QuickStats SAL page (dwelling structure and tenure). Sources and URLs:
  // the owner's private research notes (not in this repository). No distances,
  // travel times, parking rules or council permit requirements are claimed.
  // Golden Grove: City of Tea Tree Gully; 5125; developed from 1983 to 2003; adjoining Greenwith, Wynn Vale, Surrey
  // Downs, Fairview Park, Yatala Vale, Salisbury East, Salisbury Heights; The Golden Way, Golden Grove Road, Hancock
  // Road, One Tree Hill Road; The Grove Shopping Centre, The Stables; estates; schools. ABS SAL40516.
  'golden-grove': {
    h1: 'Golden Grove removalists for estate houses, garages and townhouses',
    lead: 'Golden Grove, SA 5125 is a suburb of mostly separate houses, so the garage, the shed and the backyard often hold as much as the rooms do. Send both addresses, a full inventory including outdoor items, and where the truck can stop, and ZQ Removals will talk through the crew size and moving time.',
    points: ['Separate houses and townhouses in the City of Tea Tree Gully', 'Garage, shed and outdoor items listed with the rooms', 'Driveway or kerb loading confirmed before the day'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Moving in Golden Grove',
        heading: 'Where Golden Grove moves start',
        intro: 'Golden Grove is a planned suburb in the City of Tea Tree Gully.',
        paragraphs: [
          'Golden Grove was developed in the 1980s as a public-private joint venture, with the development phase running from 1983 to 2003, and it takes in named estates such as Spring Hill Estate, The Settlement and Luminaire Estate. Its neighbours are Greenwith, Wynn Vale, Surrey Downs, Fairview Park, Yatala Vale, Salisbury East and Salisbury Heights.',
          'Because the suburb was built in stages, two Golden Grove addresses can look alike from the street and still load very differently. A court with a short driveway, a corner block with side access and a townhouse with a shared entry each change where the truck stands. Tell us which one you have at each end, and send photos of anything bulky, such as a fridge, a wardrobe or a gym machine.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Driveways and roads',
        heading: 'Loading from the driveway, the court or the kerb',
        intro: 'The loading spot is the first thing to settle for a Golden Grove house.',
        paragraphs: [
          'If the truck can back onto your driveway, the carry from the garage is short. If a car, a caravan or a boat will still be there on the day, tell us, so the plan uses the street instead. In a court or cul-de-sac, say whether neighbours park on the kerb, because that decides how close the truck can get.',
          'If your address is on or just off The Golden Way, Golden Grove Road, Hancock Road or One Tree Hill Road, check the posted signs and any bus stop or no-standing area near your driveway before the move, and tell us what you find. On a quieter estate street, a photo of the frontage is usually enough.',
          'If you live close to The Grove Shopping Centre (formerly Golden Grove Village), The Stables or one of the schools, such as Gleeson College or Golden Grove High School, think about the time of day. A start that avoids school drop-off and pick-up can make it easier to keep the kerb clear for the truck.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Golden Grove',
        heading: 'A suburb of houses, garages and backyards',
        intro: 'The census shows how house-heavy this City of Tea Tree Gully suburb is.',
        paragraphs: [
          'Separate houses made up 85.1% of the 3,926 occupied private dwellings in Golden Grove at the 2021 Census. Semi-detached, row, terrace or townhouse dwellings were 14.7%, and flats or apartments only 0.1%. For most moves here there is no lift to book; the work is in the garage, the shed and the yard.',
          'Walk through the garage and the backyard before you send the list. Workbenches, shelving, tool chests, trampolines, outdoor settings and pot plants take time to empty, dismantle and load, and they are the items most often left off an inventory. Say which of them you plan to take apart yourself.',
          'Renting was less common than owning: 18.3% of occupied dwellings were rented. If you are a tenant, check your bond inspection time; if you own and settle on the same day, ask your conveyancer when the keys will be released. Source: ABS 2021 Census QuickStats, Golden Grove (SA).',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Golden Grove',
        heading: 'What ZQ Removals can move in Golden Grove',
        intro: 'Pick the service that fits, then send both addresses.',
        paragraphs: [
          'For Golden Grove addresses, ZQ Removals quotes whole-house and townhouse moves, furniture-only jobs such as a single lounge suite or a garage of items, packing help and interstate removals. Packing is priced apart from the move, and an interstate move needs a quote for its route.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Next-door suburbs',
        heading: 'When the other address is a Golden Grove neighbour',
        intro: 'The same garage and driveway checks apply next door.',
        paragraphs: [
          'If your other address is in Greenwith, Wynn Vale, Surrey Downs or Fairview Park, list the garage and the yard there too, and tell us where the truck can stop. For Modbury, Tea Tree Gully, Mawson Lakes and Salisbury, use the cards below.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Moves to and from Golden Grove',
        heading: 'Staying north-east, crossing town or leaving the state',
        intro: 'The other address matters as much as this one.',
        paragraphs: [
          'Moves to Modbury or Tea Tree Gully stay within the City of Tea Tree Gully, and each has its own page below. If the new home is in Mawson Lakes, Salisbury or another northern suburb, the access at that end, such as an apartment lift or a narrow street, often sets the timing.',
          'Moving further, to the southern suburbs, the Adelaide Hills or interstate? Tell us early, along with any storage stop, so the truck size and crew are planned for the whole day rather than the first load.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Checking ZQ Removals',
        heading: 'Reviews and business details you can verify',
        intro: 'Look these up before you send a Golden Grove enquiry.',
        paragraphs: [
          'On Google, ZQ Removals has a rating of {{google.rating}} from {{google.reviewCount}} reviews. Those reviews come from moves all over Adelaide, so read a few that match your kind of job.',
          'ZQ Removals Adelaide is registered under ABN 97 954 095 119. If cover for particular items matters to you, ask what currently applies before you confirm the booking.',
        ],
      },
    ],
    routeLinks: [
      { href: '/removalists-munno-para/', label: 'Check access for a Munno Para move' },
    ],
    nearby: [
      { title: 'Removalists Modbury', copy: 'Modbury is also in the City of Tea Tree Gully, with houses, townhouses and the Tea Tree Plaza area to plan around.', href: '/removalists-modbury/', cta: 'View Modbury removalists' },
      { title: 'Removalists Tea Tree Gully', copy: 'The suburb of Tea Tree Gully, in the same council area, has heritage buildings on Perseverance Road and Haines Road.', href: '/removalists-tea-tree-gully/', cta: 'View Tea Tree Gully removalists' },
      { title: 'Removalists Mawson Lakes', copy: 'Mawson Lakes, in the City of Salisbury, mixes houses with townhouses and apartments.', href: '/removalists-mawson-lakes/', cta: 'View Mawson Lakes removalists' },
      { title: 'Removalists Salisbury', copy: 'Salisbury has its own page for northern-suburbs house and unit moves.', href: '/removalists-salisbury/', cta: 'View Salisbury removalists' },
      { eyebrow: 'Area hub', title: 'Northern Adelaide removalists', copy: 'The northern and north-eastern suburb pages in one place.', href: '/removalists-northern-adelaide/', cta: 'Northern Adelaide removals' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Whole-house moves where the garage and the yard are part of the job.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Packing help', copy: 'Packing is quoted separately. List the rooms and the shed contents you want packed.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Planning guide', title: 'Moving house checklist', copy: 'A step-by-step list for the weeks before a whole-house move.', href: '/adelaide-moving-guides/moving-house-checklist-adelaide/', cta: 'Read the checklist' },
    ],
    faqs: [
      { question: 'Do you move whole houses in Golden Grove, including the garage?', answer: 'Yes. ZQ Removals moves houses, townhouses and furniture in Golden Grove. List the garage, shed and outdoor items with the rooms, so the crew size and the time allowed match the whole job.' },
      { question: 'Can the truck use my driveway in Golden Grove?', answer: 'Often it can, if the driveway is clear and the truck fits. Tell us whether cars, a caravan or a boat will be there on the day, and send a photo of the frontage so the plan suits the driveway or the street.' },
      { question: 'Should I avoid school times for a Golden Grove move?', answer: 'If your street is near one of the local schools, a start time away from drop-off and pick-up can help keep the kerb clear. Tell us your preferred time and we will discuss it.' },
      { question: 'Can you move a trampoline, shed contents or outdoor furniture?', answer: 'Yes. List each item, say whether it is already dismantled, and include sizes for anything large, so the loading time allowed is realistic.' },
      { question: 'Do you move from Golden Grove to Modbury or Mawson Lakes?', answer: 'Yes. Both have their own pages. Send the access notes for each address, such as stairs, a lift or where the truck can park.' },
    ],
  },
  // Modbury: City of Tea Tree Gully; 5092; adjoining Modbury North, Modbury Heights, Ridgehaven, Valley View, St Agnes,
  // Holden Hill, Hope Valley; at the end of the Adelaide O-Bahn; Tea Tree Plaza interchange; Westfield Tea Tree Plaza;
  // Modbury Hospital; Civic Park across the road from Tea Tree Plaza; Montague Road. ABS SAL40898.
  'modbury': {
    h1: 'Modbury removalists: houses, townhouses and units near Tea Tree Plaza',
    lead: 'Modbury moves range from family houses to townhouses and units around the Tea Tree Plaza end of the O-Bahn. Send the two addresses, the inventory and a note on where the truck can pull in, and ZQ Removals will discuss the crew and the time the job needs.',
    points: ['Houses, townhouses and units in Modbury, SA 5092', 'Office and small business moves discussed too', 'Loading spot and carry path agreed before booking'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Modbury at a glance',
        heading: 'Moving house or unit in Modbury',
        intro: 'Modbury is in the City of Tea Tree Gully and is home to Westfield Tea Tree Plaza and Modbury Hospital.',
        paragraphs: [
          'The suburb sits at the end of the Adelaide O-Bahn, with the Tea Tree Plaza interchange forming part of the busway, and Civic Park lies across the road from Tea Tree Plaza. Around it are Modbury North, Modbury Heights, Ridgehaven, Valley View, St Agnes, Holden Hill and Hope Valley.',
          'Most Modbury moves are planned around three things: the size of the home, how close the truck can get, and whether the other address is a house or a unit. Tell us the property type at each end, how many bedrooms, and any large items, such as a corner lounge, a dining suite or a fridge, that will need a trolley.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Getting the truck close',
        heading: 'Main roads, shopping-centre streets and unit car parks',
        intro: 'A short, level carry saves more time than anything else on the day.',
        paragraphs: [
          'If you are moving out of a unit or townhouse group, find out where a truck can stand without blocking other residents: a visitor bay, the common driveway or the street. Tell us how many steps there are between that spot and your door, and whether the path is shared.',
          'Near Tea Tree Plaza, Modbury Hospital or Montague Road, check the posted signs outside your address for the day and time of the move, including any clearway, bus stop or time-limited parking, and let us know what they say. If the closest legal spot is around the corner, estimate that walk.',
          'For a house, say whether the truck can use the driveway and whether a carport roof, a low tree or a gate narrows it. Photos of the driveway and the front door help the crew bring the right trolleys and blankets.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Modbury',
        heading: 'What the census says about Modbury homes',
        intro: 'Separate houses lead in this City of Tea Tree Gully suburb, with a solid share of townhouses and rentals.',
        paragraphs: [
          'Of the 2,216 occupied private dwellings counted in Modbury in 2021, 75.3% were separate houses, 18.5% were semi-detached, row, terrace or townhouse dwellings and 5.6% were flats or apartments. That mix means the crew may be carrying from a garage one day and along a shared driveway the next.',
          'Townhouse moves often take longer on the stairs than on the road. Count the internal stairs, note any landing where a mattress or a tall bookcase has to turn, and say whether beds and tables can be taken apart before the crew arrives.',
          'Close to a third of Modbury homes (31.2%) were rented at the census. If your lease ends on moving day, book a start time that leaves room for the final clean and the key return. Source: ABS 2021 Census QuickStats, Modbury (SA).',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Modbury',
        heading: 'Moves ZQ Removals handles in Modbury',
        intro: 'From one room to a whole business.',
        paragraphs: [
          'In Modbury, ZQ Removals quotes house, townhouse and unit moves, furniture-only jobs, office and shop relocations, and packing, which has its own quote. For a move to another state, ask about interstate removals.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Around Modbury',
        heading: 'When the other address is close by',
        intro: 'Several suburbs border Modbury.',
        paragraphs: [
          'Moving to Modbury North, Modbury Heights, Ridgehaven, St Agnes or Hope Valley is a short trip, so send the stairs, parking and carry details for both homes. Golden Grove, Tea Tree Gully, Salisbury and Mawson Lakes have their own pages, linked below.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Where Modbury moves go',
        heading: 'North-east, across Adelaide or interstate',
        intro: 'Many Modbury moves stay close, but not all.',
        paragraphs: [
          'Golden Grove and Tea Tree Gully are in the same council area and have their own pages, as do Salisbury and Mawson Lakes. When the other address is one of them, the access at each end usually matters more than the drive between them.',
          'For an office or shop near the Tea Tree Plaza area, tell us the number of desks, any computer equipment and when the business has to reopen, so the move can be planned around trading hours. For an interstate move, mention the destination early.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Verify first',
        heading: 'Ratings and registration',
        intro: 'Both are public, so you can check them before you call.',
        paragraphs: [
          'ZQ Removals currently shows {{google.rating}} on Google from {{google.reviewCount}} reviews. They cover all kinds of moves across Adelaide rather than Modbury alone, so look for reviews of jobs like yours.',
          'The business ABN is 97 954 095 119, trading as ZQ Removals Adelaide. Questions about cover, or about a unit group\'s moving rules, are best asked before the booking is confirmed.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Golden Grove', copy: 'Golden Grove, also in the City of Tea Tree Gully, is mostly separate houses with garages and backyards.', href: '/removalists-golden-grove/', cta: 'View Golden Grove removalists' },
      { title: 'Removalists Tea Tree Gully', copy: 'The suburb of Tea Tree Gully, in the same council area, has a page for house moves and driveway checks.', href: '/removalists-tea-tree-gully/', cta: 'View Tea Tree Gully removalists' },
      { title: 'Removalists Salisbury', copy: 'Salisbury is another northern page, covering house and unit moves.', href: '/removalists-salisbury/', cta: 'View Salisbury removalists' },
      { title: 'Removalists Mawson Lakes', copy: 'Mawson Lakes combines houses, townhouses and apartments around a recreation lake.', href: '/removalists-mawson-lakes/', cta: 'View Mawson Lakes removalists' },
      { eyebrow: 'Area hub', title: 'Northern Adelaide removalists', copy: 'The northern suburb pages, gathered on one hub.', href: '/removalists-northern-adelaide/', cta: 'Northern Adelaide removals' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Whole-home moves, with the crew matched to the inventory.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Office removals', copy: 'Desks, filing and IT equipment moved with the business timing in mind.', href: '/office-removals-adelaide/', cta: 'Office removals' },
      { eyebrow: 'Moving service', title: 'Packing services', copy: 'Packing is quoted separately from the move itself.', href: '/packing-services-adelaide/', cta: 'Packing services' },
    ],
    faqs: [
      { question: 'What affects the price of a Modbury move?', answer: 'The time the job takes: the amount of furniture and boxes, the number of stairs, how far the crew carries each item from the truck, and any packing or extra stops. The prices page lists the published rates. ' + movingRates.policyFull },
      { question: 'Can you move a Modbury townhouse with internal stairs?', answer: 'Yes. Count the stairs, note any tight landing, and tell us which beds, desks or tables can be taken apart, so the crew size and time allowed suit the stairs.' },
      { question: 'Do you move offices or shops in Modbury?', answer: 'Yes. Tell us the number of workstations, any IT equipment and the time the business must be running again, and we will plan the crew and the loading order around it.' },
      { question: 'Where should the truck park near Tea Tree Plaza?', answer: 'That depends on your street. Check the posted signs outside your address for the day of the move and tell us what they say; if the nearest legal spot is further away, tell us how far, so the quote allows for the longer carry.' },
      { question: 'Do you move between Modbury, Golden Grove and Tea Tree Gully?', answer: 'Yes. Each suburb has its own page. Send the access notes for both addresses and we will discuss the crew size.' },
    ],
  },
  // Munno Para: City of Playford; 5115; adjoining Munno Para Downs, Kudla, Evanston South, Munno Para West, Blakeview,
  // Smithfield Plains, Smithfield; older part from a 1955 subdivision east of the railway; Playford Alive renewal west of
  // the line from the early 2000s (Curtis Road, Peachey Road, Playford Town Centre, Stretton Centre 2015); Curtis Road is
  // the only road across the railway; Main North Road east boundary, Stebonheath Road west; Gawler line, Munno Para
  // station; 2025 funding to remove the Curtis Road level crossing. ABS SAL40979.
  'munno-para': {
    h1: 'Munno Para removalists: house moves either side of the Gawler line',
    lead: 'Most Munno Para homes are separate houses, from the original streets east of the railway to the newer estates to the west. Send both addresses, the inventory and a note on where the truck can stop, and ZQ Removals will discuss the crew and the time the job needs.',
    points: ['Houses and townhouses in Munno Para, SA 5115', 'Rental moves timed around the key return', 'Truck position and carry path agreed before booking'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Munno Para at a glance',
        heading: 'Moving house in Munno Para',
        intro: 'Munno Para is in the City of Playford, on the Gawler railway line north of Smithfield.',
        paragraphs: [
          'The older part of the suburb grew from a 1955 subdivision east of the railway. From the early 2000s, the Playford Alive urban renewal program brought large-scale development west of the line, around Curtis Road, Peachey Road and the Playford Town Centre precinct, where the Stretton Centre opened in 2015. Around Munno Para are Munno Para Downs, Munno Para West, Blakeview, Smithfield, Smithfield Plains, Kudla and Evanston South.',
          'Because the two halves of the suburb were built decades apart, two Munno Para addresses can need quite different plans. Tell us which side of the railway you are on, how many bedrooms you have, and any large items, such as a fridge, a corner lounge or a washing machine, that will need a trolley.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Getting the truck close',
        heading: 'Curtis Road, Main North Road and newer estate streets',
        intro: 'The route to your door shapes the day as much as the inventory does.',
        paragraphs: [
          'Curtis Road is the only road across the railway line in Munno Para, so a move between the east and west sides passes through it. Main North Road runs along the eastern edge of the suburb and Stebonheath Road along the western edge. Funding to remove the Curtis Road level crossing was announced in 2025, so check for roadworks or detours close to your moving date.',
          'In the newer estate streets, check whether the truck can stand in your driveway or on the street outside, and whether parked cars, bins or a narrow frontage will push it further away. Send a photo of the frontage and tell us how far the walk is from that spot to the front door.',
          'For a house with a garage, list what is in it. Tools, a second fridge, bikes and garden furniture all add loading time, and leaving them off the inventory is a common reason a move runs longer than planned.',
          'For a new build in Munno Para, confirm when the builder will hand over the keys. If the driveway is not ready for a truck, mark the nearest permitted unloading point and measure the carry to the garage as well as the front door.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Munno Para',
        heading: 'What the census says about Munno Para homes',
        intro: 'Almost every home is a separate house or a townhouse, and nearly half are rented.',
        paragraphs: [
          'Of the 1,783 occupied private dwellings counted in Munno Para in 2021, 85.1% were separate houses, 14.5% were semi-detached, row, terrace or townhouse dwellings and 0.2% were flats or apartments. Most moves here are ground-level house moves, where the driveway and the carry to the door matter more than stairs or lifts.',
          'Nearly half of Munno Para homes (46.2%) were rented at the census, and 41.3% were owned with a mortgage. If your lease ends on moving day, book a start time that leaves room for the final clean and the key return, and tell us if the property manager has set an inspection time. Source: ABS 2021 Census QuickStats, Munno Para (SA).',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Munno Para',
        heading: 'Moves ZQ Removals handles in Munno Para',
        intro: 'From a single item to a whole house.',
        paragraphs: [
          'In Munno Para, ZQ Removals quotes house and townhouse moves, furniture-only jobs, and packing, which has its own quote. For a business or a move to another state, ask about office or interstate removals.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Around Munno Para',
        heading: 'When the other address is close by',
        intro: 'Several suburbs border Munno Para.',
        paragraphs: [
          'A move to Munno Para West, Munno Para Downs, Blakeview or Smithfield is a short trip, so send the stairs, parking and carry details for both homes. Andrews Farm, Elizabeth and Gawler have their own pages, linked below.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Where Munno Para moves go',
        heading: 'Gawler, Elizabeth, Salisbury or interstate',
        intro: 'Main North Road links Munno Para with Gawler, Elizabeth and Salisbury.',
        paragraphs: [
          'When the other address is in Andrews Farm, Elizabeth or Gawler, the access at each end usually matters more than the drive between them. For a move further across Adelaide, tell us the suburb early so the travel time is part of the plan.',
          'Heading interstate from Munno Para? Name the destination city in your first message, because interstate jobs are priced one by one from the inventory, the access at both addresses and the dates you can move.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Verify first',
        heading: 'Ratings and registration',
        intro: 'Both are public, so you can check them before you call.',
        paragraphs: [
          'ZQ Removals currently shows {{google.rating}} on Google from {{google.reviewCount}} reviews. They cover all kinds of moves across Adelaide rather than Munno Para alone, so look for reviews of jobs like yours.',
          `The business ABN is ${businessIdentity.abn.formatted}, trading as ZQ Removals Adelaide. Questions about cover are best asked before the booking is confirmed.`,
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Andrews Farm', copy: 'Andrews Farm has its own page for estate and new-build house moves.', href: '/removalists-andrews-farm/', cta: 'View Andrews Farm removalists' },
      { title: 'Removalists Elizabeth', copy: 'Elizabeth, home of the City of Playford civic centre, mixes houses, townhouses and units.', href: '/removalists-elizabeth/', cta: 'View Elizabeth removalists' },
      { title: 'Removalists Gawler', copy: 'Gawler, linked to Munno Para by Main North Road, has its own page.', href: '/removalists-gawler/', cta: 'View Gawler removalists' },
      { eyebrow: 'Area hub', title: 'Northern Adelaide removalists', copy: 'The northern suburb pages, gathered on one hub.', href: '/removalists-northern-adelaide/', cta: 'Northern Adelaide removals' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Whole-house moves where the garage and the yard are part of the job.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Packing services', copy: 'Packing is quoted separately from the move itself.', href: '/packing-services-adelaide/', cta: 'Packing services' },
    ],
    faqs: [
      { question: 'How is the cost of a Munno Para move worked out?', answer: 'From the hours the job takes: the furniture and boxes, the carry from the truck to each room, any stairs, plus packing or extra pick-ups. The prices page lists the published rates. ' + movingRates.policyFull },
      { question: 'Does it matter which side of the railway my Munno Para home is on?', answer: 'It can. Curtis Road is the only road across the railway line in the suburb, so tell us your street and the other address, and the route and timing can be planned with that in mind.' },
      { question: 'Can the truck use my driveway in a newer estate?', answer: 'Often it can, if the driveway is clear and the truck fits. Tell us whether cars or a trailer will be there on the day, and send a photo of the frontage so the plan suits the driveway or the street.' },
      { question: 'I am renting in Munno Para. When should the move start?', answer: 'Early enough to finish loading before the final clean and the key return. Tell us any inspection time the property manager has set, and we will discuss a start time that fits it.' },
      { question: 'Do you move between Munno Para, Andrews Farm and Elizabeth?', answer: 'Yes, and each of those suburbs has its own page. Short local moves still depend on the access at both homes, so send stairs, parking and carry notes for each.' },
    ],
  },
  // Elizabeth: City of Playford; 5112; adjoining Edinburgh North, Elizabeth North, Elizabeth Park, Edinburgh, Elizabeth
  // East, Elizabeth South, Elizabeth Grove; South Australian Housing Trust program; established 16 November 1955; Main
  // North Road to the city centre; Philip Highway; Elizabeth Way; Elizabeth railway station at Mountbatten Square, a major
  // bus interchange; Elizabeth Shopping Centre at the heart of the suburb; Playford civic centre; Elizabeth Oval. ABS SAL40397.
  'elizabeth': {
    h1: 'Elizabeth removalists: houses, townhouses and units in the Playford centre',
    lead: 'Elizabeth mixes separate houses with townhouses, units and flats around the shopping centre and the station. Send both addresses, the inventory and a note on where the truck can stop, and ZQ Removals will discuss the crew and the time the job needs.',
    points: ['Houses, townhouses and units in Elizabeth, SA 5112', 'Lease-end moves planned around the vacate date', 'Stairs, lifts and shared entries checked before booking'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Elizabeth at a glance',
        heading: 'Moving house or unit in Elizabeth',
        intro: 'Elizabeth is in the City of Playford, with Elizabeth Shopping Centre at the heart of the suburb.',
        paragraphs: [
          'The township of Elizabeth was established on 16 November 1955, after the South Australian Housing Trust began a housing development program in the area. The suburb is home to the City of Playford civic centre, Elizabeth Oval and Elizabeth railway station at Mountbatten Square, a major bus interchange for the region. Around it are Elizabeth North, Elizabeth East, Elizabeth South, Elizabeth Grove, Elizabeth Park, Edinburgh and Edinburgh North.',
          'Before quoting an Elizabeth move, the crew needs to know what is at each address: a house, a townhouse or a flat, how many bedrooms, and which pieces are too big or heavy for one person, such as a fridge, a washing machine or a sofa bed.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Getting the truck close',
        heading: 'Main North Road, Philip Highway and town-centre streets',
        intro: 'Where the truck stops decides how long every carry takes.',
        paragraphs: [
          'Main North Road connects Elizabeth to the Adelaide city centre, and Philip Highway and Elizabeth Way run through the suburb. Streets near the shopping centre, the station at Mountbatten Square and the civic centre can carry bus stops and time limits, so read the parking signs where the truck would wait and send us a photo of them. If your move falls on a match day at Elizabeth Oval, mention it.',
          'For a flat near Elizabeth station, check who can open the shared gate at both ends of the loading window. If the gate leads straight to a stairwell, measure the first turn as well as the doorway before moving a long sofa.',
          'In a block of flats or a townhouse complex, the question is where the truck waits while the crew carries: a visitor park, the shared driveway or the kerb. Count the stairs to your door, say whether there is a lift, and let us know if the entry is shared with neighbours.',
          'At a house, the crew wants to know whether the truck can back into the driveway, or whether a carport, a side gate or overhanging branches will keep it on the street. A photo taken from the road answers most of these questions.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Elizabeth',
        heading: 'What the census says about Elizabeth homes',
        intro: 'Separate houses lead in this City of Playford suburb, but more than one in ten homes is a flat or apartment, and over half are rented.',
        paragraphs: [
          'Of the 403 occupied private dwellings counted in the suburb of Elizabeth in 2021, 68.7% were separate houses, 17.9% were semi-detached, row, terrace or townhouse dwellings and 11.4% were flats or apartments. With more than one home in ten a flat, the crew often meets common stairwells here, so say which floor you are on at each address.',
          'More than half of Elizabeth homes (52.9%) were rented at the census. Tenants should check the vacate date and the inspection time in the lease before choosing a moving day, so the truck is loaded with time to spare for cleaning. Source: ABS 2021 Census QuickStats, Elizabeth (SA).',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Elizabeth',
        heading: 'Moves ZQ Removals handles in Elizabeth',
        intro: 'Homes, single items and small businesses.',
        paragraphs: [
          'ZQ Removals takes on Elizabeth house and unit moves, furniture-only jobs, shop and office relocations, and packing, which is quoted on its own. Moves to other states are handled as interstate removals.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Around Elizabeth',
        heading: 'Moving within the Elizabeth suburbs',
        intro: 'Several suburbs carry the Elizabeth name.',
        paragraphs: [
          'Elizabeth North, Elizabeth East, Elizabeth South, Elizabeth Grove and Elizabeth Park all border the suburb, so a move between them is mostly about the two properties rather than the drive. Munno Para, Salisbury and Andrews Farm each have a page, linked below.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Where Elizabeth moves go',
        heading: 'Across the north, into the city or interstate',
        intro: 'Main North Road links Elizabeth with the city centre and the northern suburbs.',
        paragraphs: [
          'Between Elizabeth and Munno Para, Salisbury or Andrews Farm the drive is short, and loading time at each home sets most of the cost. A business near the town centre should list its workstations, computers and reopening time, so the job fits around trading.',
          'If you are leaving South Australia, say where to when you first call. Each interstate job gets its own quote, based on what is going, the stairs and parking at each home, and the dates.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Verify first',
        heading: 'Ratings and registration',
        intro: 'Both are public, so you can check them before you call.',
        paragraphs: [
          'On Google, ZQ Removals has {{google.rating}} from {{google.reviewCount}} reviews, covering moves all over Adelaide; reviews that describe moves like yours are the most useful to read.',
          `ABN ${businessIdentity.abn.formatted}, trading as ZQ Removals Adelaide. If your unit block has moving rules, or you have questions about cover, raise them before the booking is confirmed.`,
        ],
      },
    ],
    routeLinks: [
      { href: '/removalists-gawler/', label: 'Moving farther north to Gawler' },
    ],
    nearby: [
      { title: 'Removalists Salisbury', copy: 'Salisbury, the seat of the City of Salisbury, covers house, townhouse and unit moves.', href: '/removalists-salisbury/', cta: 'View Salisbury removalists' },
      { title: 'Removalists Munno Para', copy: 'Munno Para, on the Gawler line in the City of Playford, is mostly separate houses.', href: '/removalists-munno-para/', cta: 'View Munno Para removalists' },
      { title: 'Removalists Andrews Farm', copy: 'Andrews Farm has its own page for estate and new-build house moves.', href: '/removalists-andrews-farm/', cta: 'View Andrews Farm removalists' },
      { eyebrow: 'Area hub', title: 'Northern Adelaide removalists', copy: 'The northern suburb pages, gathered on one hub.', href: '/removalists-northern-adelaide/', cta: 'Northern Adelaide removals' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Whole-home moves, with the crew matched to the inventory.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Packing services', copy: 'Packing is quoted separately from the move itself.', href: '/packing-services-adelaide/', cta: 'Packing services' },
    ],
    faqs: [
      { question: 'What affects the price of an Elizabeth move?', answer: 'By the time it takes. Furniture and box count, stairs, the length of each carry and any packing or extra stops all add time. The prices page lists the published rates. ' + movingRates.policyFull },
      { question: 'Can you move a unit or flat in Elizabeth?', answer: 'Yes. Tell us the floor, the number of steps, whether there is a lift, and where a truck can stand near the entrance, so the crew size and the time allowed suit the carry.' },
      { question: 'Where can the truck stop near the shopping centre or the station?', answer: 'Read the signs where the truck would stop and tell us what they allow on your moving day. If the nearest legal spot is a walk away, say how far, so the time allowed covers it.' },
      { question: 'I am renting in Elizabeth. What should I check first?', answer: 'The vacate date, the final inspection time and when the keys are due back. Share them with us and the start time can be set so loading finishes with room for cleaning.' },
      { question: 'Can you move me from Elizabeth to Salisbury or Munno Para?', answer: 'Yes. Both have their own pages. On a short move like this, the stairs, parking and carry at each home set the time, so send those details for both.' },
    ],
  },
  // Salisbury: City of Salisbury (its seat); 5108; adjoining Salisbury North, Elizabeth South, Salisbury Park, Paralowie,
  // Salisbury Plain, Salisbury Downs, Salisbury South, Brahma Lodge; John Harvey sold town allotments from 1848 and named
  // the town after Salisbury in Wiltshire; railway station 1857 on the main northern line to Gawler, bus-rail interchange
  // from 1985 (Salisbury Interchange); Parabanks Shopping Centre (about 1977, redeveloped 2017); John Street the main
  // thoroughfare. ABS SAL41288.
  'salisbury': {
    h1: 'Salisbury removalists: houses, townhouses and units around John Street',
    lead: 'Salisbury moves range from family houses to townhouses and units near Parabanks and the Salisbury Interchange. Send both addresses, the inventory and a note on where the truck can stop, and ZQ Removals will discuss the crew and the time the job needs.',
    points: ['Houses, townhouses and units in Salisbury, SA 5108', 'Shop and office moves planned around trading', 'Clearways, bays and shared driveways checked first'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Salisbury at a glance',
        heading: 'Moving house or unit in Salisbury',
        intro: 'Salisbury is the seat of the City of Salisbury and is home to Parabanks Shopping Centre and the Salisbury Interchange.',
        paragraphs: [
          'John Harvey began selling town allotments in 1848 and named the town after Salisbury in Wiltshire. The railway station dates from 1857, on the main northern line to Gawler, and since 1985 the site has been a bus and rail interchange. John Street is the main thoroughfare. Around Salisbury are Salisbury North, Salisbury Park, Salisbury Plain, Salisbury Downs, Salisbury South, Paralowie, Brahma Lodge and Elizabeth South.',
          'To scope a Salisbury move, the crew needs the home type at both addresses, the bedroom count and a list of the awkward pieces: a corner lounge, a dining suite, a fridge or anything else that needs two people and a trolley.',
          'If your Salisbury move includes a storage stop, share the facility’s access window, gate clearance and distance from the loading bay to the unit. List shelving or garage items separately so they are included in the quote.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Getting the truck close',
        heading: 'John Street, Parabanks and unit car parks',
        intro: 'The distance from the truck to your door matters more than the drive.',
        paragraphs: [
          'John Street, Salisbury Highway, the streets around Parabanks Shopping Centre and the Salisbury Interchange can have clearways, bus stops or time-limited bays. Look at the signs where the truck would stop on your moving day and photograph them; if the nearest legal spot is a short walk away, tell us roughly how far.',
          'For a pickup near John Street, note the time limit on the bay beside the building. If loading could take longer, ask the building manager about a rear entrance and mark its street name on the pickup instructions.',
          'Townhouse and flat moves in Salisbury usually turn on the shared areas: whether the truck can wait in a visitor bay or the common driveway, how many stairs lead to your door, and whether neighbours use the same path while the crew is carrying.',
          'For a house, tell us whether the truck can reverse up the driveway or will park on the street, and whether a carport, gate or low branches are in the way. A photo of the frontage taken from the road is usually enough.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Salisbury',
        heading: 'What the census says about Salisbury homes',
        intro: 'Six in ten homes in this City of Salisbury suburb are separate houses; most of the rest are townhouses or flats.',
        paragraphs: [
          'Of the 3,303 occupied private dwellings counted in Salisbury in 2021, 61.3% were separate houses, 23.9% were semi-detached, row, terrace or townhouse dwellings and 14.6% were flats or apartments. With close to four in ten homes a townhouse or a flat, stairs and shared entries come up on many Salisbury jobs, so count the steps and note any landing at both ends.',
          'At the census, 42.2% of Salisbury homes were rented. Renters should match the moving day to the lease: check when the keys are due back and when the final inspection is booked, and leave cleaning time after the truck is loaded. Source: ABS 2021 Census QuickStats, Salisbury (SA).',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Salisbury',
        heading: 'Moves ZQ Removals handles in Salisbury',
        intro: 'Homes, furniture and businesses.',
        paragraphs: [
          'For Salisbury, ZQ Removals quotes moves of houses, townhouses and units, single items and furniture, offices and shops, and packing as a separate quote. Leaving South Australia? Ask about interstate removals.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Around Salisbury',
        heading: 'Moving between Salisbury suburbs',
        intro: 'Several suburbs share the Salisbury name.',
        paragraphs: [
          'Salisbury North, Salisbury Park, Salisbury Downs, Paralowie and Brahma Lodge all border Salisbury, so a move between them is short and the two properties shape the job. Elizabeth, Mawson Lakes and Modbury have their own pages below.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Where Salisbury moves go',
        heading: 'Across the north, across Adelaide or interstate',
        intro: 'Many Salisbury moves stay in the northern suburbs, but not all.',
        paragraphs: [
          'A move to Elizabeth, Mawson Lakes or Modbury is a short drive, so loading and unloading make up most of the time. A shop or office near John Street or Parabanks should tell us the workstation count, the IT gear and when it has to reopen, and the loading order can follow that.',
          'Moving to another state? Tell us the destination early; an interstate quote is built around your furniture list, both properties and your timing.',
        ],
        links: [
          { href: '/adelaide-moving-guides/office-relocation-checklist-adelaide/', label: 'Office relocation checklist for your team' },
          { href: '/interstate-removals-adelaide/', label: 'Plan your interstate move from Adelaide' },
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Verify first',
        heading: 'Ratings and registration',
        intro: 'Both are public, so you can check them before you call.',
        paragraphs: [
          'Google currently lists ZQ Removals at {{google.rating}} from {{google.reviewCount}} reviews of jobs across Adelaide, so read the ones that describe moves similar to yours.',
          `Registered ABN ${businessIdentity.abn.formatted} (ZQ Removals Adelaide). Ask about cover, or check your unit group's moving rules, before you confirm the booking.`,
        ],
      },
    ],
    routeLinks: [
      { href: '/removalists-munno-para/', label: 'Plan a Munno Para move' },
      { href: '/removalists-andrews-farm/', label: 'Andrews Farm house moves' },
      { href: '/removalists-gawler/', label: 'Plan a Gawler move' },
    ],
    nearby: [
      { title: 'Removalists Mawson Lakes', copy: 'Mawson Lakes combines houses, townhouses and apartments around a recreation lake.', href: '/removalists-mawson-lakes/', cta: 'View Mawson Lakes removalists' },
      { title: 'Removalists Elizabeth', copy: 'Elizabeth, home of the City of Playford civic centre, mixes houses, townhouses and units.', href: '/removalists-elizabeth/', cta: 'View Elizabeth removalists' },
      { title: 'Removalists Modbury', copy: 'Modbury, at the end of the O-Bahn near Tea Tree Plaza, has its own page.', href: '/removalists-modbury/', cta: 'View Modbury removalists' },
      { eyebrow: 'Area hub', title: 'Northern Adelaide removalists', copy: 'The northern suburb pages, gathered on one hub.', href: '/removalists-northern-adelaide/', cta: 'Northern Adelaide removals' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Whole-home moves, with the crew matched to the inventory.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Packing services', copy: 'Packing is quoted separately from the move itself.', href: '/packing-services-adelaide/', cta: 'Packing services' },
    ],
    faqs: [
      { question: 'What affects the price of a Salisbury move?', answer: 'Time on the job. More furniture, more boxes, more stairs, longer carries and extra stops or packing all add to it. The prices page lists the published rates. ' + movingRates.policyFull },
      { question: 'Do you service Salisbury?', answer: 'Yes. ZQ Removals moves houses, townhouses, units, shops and offices in Salisbury. When you ask for a quote for Salisbury, include the street, the home type and the parking at both addresses.' },
      { question: 'Can you move furniture in Salisbury?', answer: 'Yes. One wardrobe, a lounge suite or a few heavy pieces can be booked on their own. Send the measurements and the steps at each end.' },
      { question: 'Can you take a last-minute Salisbury move?', answer: 'Get in touch once the date is known. Whether a last-minute or same-day job fits depends on the bookings already in the diary; a list of what is moving and both addresses lets us answer quickly.' },
      { question: 'Do you move townhouses and flats with stairs in Salisbury?', answer: 'Yes. Say how many flights there are, whether any landing is tight, and which furniture can be dismantled beforehand, so enough movers and time are booked.' },
      { question: 'Can you relocate a Salisbury office or shop?', answer: 'Yes. List the workstations and IT equipment and tell us when the business must reopen; the crew and the loading order are then planned to that deadline.' },
      { question: 'Where can the truck stop near Parabanks or the interchange?', answer: 'It depends on the signs in your street. Tell us what they allow on your moving day; if the closest legal bay is some distance away, the quote can allow for the longer carry.' },
      { question: 'Can you move me between Salisbury, Mawson Lakes and Elizabeth?', answer: 'Yes, each has a page of its own. Send the stairs, parking and carry details for both homes so the crew size suits the job.' },
    ],
  },
  // Tea Tree Gully (the suburb): City of Tea Tree Gully; 5091; adjoining Redwood Park, Banksia Park, Upper Hermitage,
  // Houghton, Ridgehaven, St Agnes, Vista; Highercombe Hotel (1854) on Perseverance Road, now the Tea Tree Gully Heritage
  // Museum; old council chambers on Haines Road; the gully as "a gradient negotiable by bullock wagons". ABS SAL41432.
  'tea-tree-gully': {
    h1: 'Tea Tree Gully removalists: house moves, driveways and heritage streets',
    lead: 'In Tea Tree Gully, SA 5091, nine in ten homes are separate houses, so most moves come down to the driveway, the garage and the path to the front door. Send both addresses, the inventory and a photo of the driveway, and ZQ Removals will discuss the crew size and moving time.',
    points: ['House moves in the suburb of Tea Tree Gully', 'Driveway grade and steps checked from photos', 'Garage, shed and garden items included in the plan'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Moving in Tea Tree Gully',
        heading: 'The suburb, not just the council',
        intro: 'Tea Tree Gully is a suburb as well as part of the name of the City of Tea Tree Gully, the council it sits in.',
        paragraphs: [
          'The Highercombe Hotel on Perseverance Road was built in 1854 and now houses the Tea Tree Gully Heritage Museum, and the old council chambers on Haines Road are on the South Australian Heritage Register. Part of Anstey Hill Recreation Park lies in the suburb, which adjoins Redwood Park, Banksia Park, Upper Hermitage, Houghton, Ridgehaven, St Agnes and Vista.',
          'The gully that gave the suburb its name was described as a gradient bullock wagons could manage. If your own driveway or front path rises or falls from the street, a photo taken from the kerb shows the crew more than a description can, and it helps decide where the truck should stop.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Driveways and steps',
        heading: 'Slopes, steps and where the truck stops',
        intro: 'Level ground near the truck makes loading quicker and safer.',
        paragraphs: [
          'If the driveway is steep, tell us whether a truck could stand on it safely or whether loading should happen from the street. A steep driveway can mean a longer carry from the kerb, so estimate the walk and count any steps between the footpath and the door.',
          'If your home is on Perseverance Road, Haines Road or another through road, check the posted parking signs for the day and time of the move and tell us what they say. On a narrow or winding street, say whether cars are usually parked on both sides.',
          'Retaining walls, garden beds and narrow side paths limit how wide an item can be carried around a house. Measure the narrowest point of any side path the crew may need, especially for a fridge, a washing machine or outdoor furniture stored behind the house.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Tea Tree Gully',
        heading: 'Separate houses, few units, mostly owner-occupied',
        intro: 'The census figures for this City of Tea Tree Gully suburb point to whole-house moves.',
        paragraphs: [
          'Separate houses were 90.0% of the 1,362 occupied private dwellings in Tea Tree Gully at the 2021 Census. Flats or apartments were 6.5%, and semi-detached, row, terrace or townhouse dwellings 3.4%. Very few moves here involve a lift; many involve a carport, a shed and a garden.',
          'With a whole house, the quickest way to an accurate time estimate is a room-by-room list plus the outside areas: the carport, the shed, the pergola and anything stored under the house. Mention pot plants, ride-on mowers or garden statues separately, because they need different handling.',
          'Only 14.0% of occupied homes were rented. If you own and are settling on moving day, check with your conveyancer when you can collect the keys at the new address before you set the start time. Source: ABS 2021 Census QuickStats, Tea Tree Gully (SA).',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Tea Tree Gully',
        heading: 'Moving services for Tea Tree Gully homes',
        intro: 'Most jobs here are whole-house moves.',
        paragraphs: [
          'ZQ Removals quotes house moves, furniture-only jobs, packing and interstate removals for addresses in the suburb of Tea Tree Gully, with packing quoted on its own. If you only need a few large pieces moved, such as a fridge and a lounge, say so; it may not need a whole-house booking.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Neighbouring suburbs',
        heading: 'Redwood Park, Vista and the other neighbours',
        intro: 'The same driveway and step checks apply next door.',
        paragraphs: [
          'If you are moving to Redwood Park, Banksia Park, Vista, Houghton or Upper Hermitage, send driveway photos for both homes. Modbury and Golden Grove, also in the City of Tea Tree Gully, have their own pages below.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Moving from Tea Tree Gully',
        heading: 'Nearby, into the city or further away',
        intro: 'Plan the route around both ends of the move.',
        paragraphs: [
          'Moves to Modbury or Golden Grove stay in the same council area and have their own pages. If the new home is in the Adelaide Hills, say whether that driveway is steep or unsealed too, because then both ends shape the plan.',
          'Heading into the inner suburbs, a city apartment or another state? Tell us about lifts, loading docks or a storage stop early.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Before you choose',
        heading: 'Look us up first',
        intro: 'Reviews and registration details are public.',
        paragraphs: [
          'Google lists ZQ Removals at {{google.rating}} from {{google.reviewCount}} reviews, gathered from jobs across Adelaide. Reading the reviews about house moves will tell you more than the overall number.',
          'You can look up ABN 97 954 095 119 for ZQ Removals Adelaide on the public ABN register. Ask about cover for fragile or valuable items before you book.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Modbury', copy: 'Modbury, in the same council area, has houses, townhouses and units near Tea Tree Plaza and the O-Bahn.', href: '/removalists-modbury/', cta: 'View Modbury removalists' },
      { title: 'Removalists Golden Grove', copy: 'Golden Grove, also in the City of Tea Tree Gully, is a planned suburb of estate houses.', href: '/removalists-golden-grove/', cta: 'View Golden Grove removalists' },
      { title: 'Removalists Campbelltown', copy: 'Campbelltown has its own page for home and unit moves in the eastern suburbs.', href: '/removalists-campbelltown/', cta: 'View Campbelltown removalists' },
      { title: 'Removalists Mawson Lakes', copy: 'Mawson Lakes has houses, townhouses and apartments, some with lifts to book.', href: '/removalists-mawson-lakes/', cta: 'View Mawson Lakes removalists' },
      { eyebrow: 'Area page', title: 'Adelaide Hills removalists', copy: 'Moving up into the hills? See what to send about driveways and access.', href: '/removalists-adelaide-hills/', cta: 'Adelaide Hills removals' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Whole-house moves, including the carport, the shed and the garden.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Local removals', copy: 'Moves within Adelaide, planned around access at both addresses.', href: '/local-removals-adelaide/', cta: 'Local removals' },
      { eyebrow: 'Planning guide', title: 'Preparing a house move', copy: 'What to sort, measure and book before a whole-house move.', href: '/adelaide-moving-guides/prepare-house-move-adelaide/', cta: 'Read the guide' },
    ],
    faqs: [
      { question: 'Is this page about the suburb or the council?', answer: 'The suburb of Tea Tree Gully, SA 5091, which is in the City of Tea Tree Gully. ZQ Removals also moves homes in the other suburbs of that council area, such as Modbury and Golden Grove.' },
      { question: 'My driveway is steep. Can the truck still load there?', answer: 'Send a photo from the street and one from the top of the driveway. If it is not safe for the truck, the crew loads from the kerb and the quote allows for the longer carry.' },
      { question: 'Do you move shed and garden items?', answer: 'Yes. List shed contents, garden furniture, pot plants and any machinery separately, and say whether anything needs dismantling or draining, such as a mower.' },
      { question: 'How should I time a move around settlement?', answer: 'Ask your conveyancer when the keys will be available at the new home, then choose a start time with some room either side. Tell us if the timing is tight and we will discuss it.' },
      { question: 'Can you move between Tea Tree Gully and the Adelaide Hills?', answer: 'Yes. Send the access notes for both addresses, especially driveway slope, steps and where the truck can stop at each end.' },
    ],
  },
  // Henley Beach: City of Charles Sturt; 5022; adjoining Grange, Henley Beach South, Fulham Gardens, Fulham and Gulf St
  // Vincent; Grange Road, Henley Beach Road, Seaview Road along the coast, the Esplanade; Henley Beach jetty; Henley
  // Square behind the jetty on the Esplanade. ABS SAL40584.
  'henley-beach': {
    h1: 'Henley Beach removalists for apartments, houses and townhouses',
    lead: 'More than one in five homes in Henley Beach, SA 5022 is a flat or apartment, so a move here often starts with the floor number and the lift. Send that for both addresses, with the inventory and the nearest place the truck can stop, and ZQ Removals will discuss the crew size and moving time.',
    points: ['Apartments, townhouses and houses by the coast', 'Lift bookings and stair carries planned ahead', 'Parking near the Esplanade and Henley Square checked'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Moving in Henley Beach',
        heading: 'Henley Beach moves, from the square to the side streets',
        intro: 'Henley Beach is a coastal suburb in the City of Charles Sturt, facing Gulf St Vincent.',
        paragraphs: [
          'Henley Square sits behind the Henley Beach jetty on the Esplanade, and Seaview Road runs along the coast through the suburb. Henley Beach adjoins Grange, Henley Beach South, Fulham Gardens and Fulham, and Grange Road and Henley Beach Road both lead inland from it.',
          'An apartment above street level, a townhouse in a small group and a house on a residential street each need a different plan, even within a few blocks. Tell us the type of home at each end, how many bedrooms, and which pieces are the largest or heaviest.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Lifts, stairs and parking',
        heading: 'Apartment buildings and the streets near the square',
        intro: 'For an apartment, the building often sets the timetable.',
        paragraphs: [
          'Ask your building manager or strata whether the lift has to be booked, whether it needs protective padding and which hours moves are allowed, and pass those details on with your enquiry. If there is no lift, tell us how many flights of stairs there are and whether the stairwell turns.',
          'If you are near Henley Square or the Esplanade, check the posted parking signs for the day and time of your move, and think about whether an event or a busy beach day could fill the street. A weekday start can be simpler; tell us which days suit you.',
          'For a house on Henley Beach Road, Grange Road or Seaview Road, say whether the truck can use a driveway or a rear lane, or whether it must stop on the road itself. On a side street, a photo of the kerb outside the house is usually enough.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Henley Beach',
        heading: 'Henley Beach homes by the numbers',
        intro: 'Houses lead in this City of Charles Sturt suburb, but flats and townhouses are a big part of the mix.',
        paragraphs: [
          'The 2021 Census counted 2,570 occupied private dwellings in Henley Beach. Separate houses made up 57.6%, flats or apartments 22.1%, and semi-detached, row, terrace or townhouse dwellings 19.8%. That is a wide spread of move types for one coastal suburb.',
          'Apartment moves here are often about fitting furniture into the lift and along the corridor rather than the size of the truck. Measure the lift door and the inside of the lift car, and compare them with your largest sofa, mattress and fridge well before moving day.',
          'Rentals made up 30.5% of occupied homes. If you are leaving a rented apartment, check whether the building wants notice of the move-out as well as your lease end date. Source: ABS 2021 Census QuickStats, Henley Beach (SA).',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Henley Beach',
        heading: 'Moving options for Henley Beach homes',
        intro: 'Apartment, house and furniture-only moves are all quoted.',
        paragraphs: [
          'For Henley Beach, ZQ Removals quotes apartment and unit moves, house and townhouse moves, furniture-only jobs and packing. Packing has a separate quote, and an interstate move is quoted for its route.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'The coast either side',
        heading: 'Henley Beach neighbours with their own pages',
        intro: 'Two adjoining suburbs have their own pages.',
        paragraphs: [
          'Grange and Henley Beach South adjoin Henley Beach, and each has a page with its own access notes. For Fulham Gardens and Fulham, inland, the advice on this page applies: check parking, stairs and the carry path at both ends.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Henley Beach and beyond',
        heading: 'Short coastal moves and longer trips',
        intro: 'Neighbouring suburbs keep the drive short; access sets the time.',
        paragraphs: [
          'A move to Grange, Henley Beach South or Fulham Gardens is short on the road, so most of the time goes into carrying and loading. West Beach is further south along the coast, past Henley Beach South, and several of these suburbs have pages below.',
          'Heading inland along Henley Beach Road or Grange Road towards the city, the eastern suburbs or the hills? Send the access notes for the destination too, such as an apartment loading dock or a long driveway.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Do your checks',
        heading: 'Ratings and business registration',
        intro: 'Check both before you choose a removalist for Henley Beach.',
        paragraphs: [
          'ZQ Removals has {{google.rating}} on Google from {{google.reviewCount}} reviews. The reviews span every kind of job the business does in Adelaide, so look for apartment or coastal moves if that is what you need.',
          'ZQ Removals Adelaide trades under ABN 97 954 095 119. Ask about cover, and about any rules your apartment building has for removalists, before you book.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Grange', copy: 'Grange adjoins Henley Beach and has coastal houses, townhouses and units of its own.', href: '/removalists-grange/', cta: 'View Grange removalists' },
      { title: 'Removalists Henley Beach South', copy: 'Henley Beach South adjoins Henley Beach to the south, down to the River Torrens outlet.', href: '/removalists-henley-beach-south/', cta: 'View Henley Beach South removalists' },
      { title: 'Removalists West Beach', copy: 'West Beach is further south along the coast, beside Adelaide Airport.', href: '/removalists-west-beach/', cta: 'View West Beach removalists' },
      { title: 'Removalists Semaphore', copy: 'Semaphore is further north along the coast, on the Lefevre Peninsula.', href: '/removalists-semaphore/', cta: 'View Semaphore removalists' },
      { eyebrow: 'Moving service', title: 'Apartment removals', copy: 'Lift bookings, stairwells and loading areas planned before the day.', href: '/apartment-removalists-adelaide/', cta: 'Apartment removalists' },
      { eyebrow: 'Moving service', title: 'Packing services', copy: 'Packing is quoted separately. Say which rooms you want packed.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Houses and townhouses, with stairs and parking planned ahead.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Planning guide', title: 'Apartment moving tips', copy: 'Lifts, building rules and measuring furniture for an apartment move.', href: '/adelaide-moving-guides/apartment-moving-tips-adelaide/', cta: 'Read the apartment tips' },
    ],
    faqs: [
      { question: 'Can you move a Henley Beach apartment with a lift?', answer: 'Yes. Tell us the floor, whether the lift must be booked or padded, and the hours your building allows moves, and we will plan the crew and the timing around them.' },
      { question: 'What if my Henley Beach building has no lift?', answer: 'Tell us how many flights of stairs there are, whether the stairwell turns, and which items are largest. Stair carries take longer, so the time allowed reflects them.' },
      { question: 'Is parking harder near Henley Square?', answer: 'It can be, depending on the day. Check the posted signs outside your address for the day and time of the move, and tell us what they say, so the plan allows for the nearest legal space.' },
      { question: 'Do you pack apartments in Henley Beach?', answer: 'Yes. Packing is quoted separately. Tell us which rooms or items you want packed, and whether anything fragile needs extra care.' },
      { question: 'Do you move between Henley Beach and Grange or Henley Beach South?', answer: 'Yes. All three suburbs have their own pages. Send the access notes for both addresses.' },
    ],
  },
  // Henley Beach South: City of Charles Sturt (Henley Ward); 5022; adjoining Henley Beach (north), Fulham (east), West
  // Beach (south), Gulf St Vincent (west); between Henley Beach Road and the River Torrens Outlet; Torrens Linear Park;
  // Seaview Road; Hazel Terrace (Henley Beach Primary School); William Atkin Reserve (Catalina Flying Boats Memorial).
  // ABS SAL40585.
  'henley-beach-south': {
    h1: 'Henley Beach South removalists between Henley Beach Road and the river',
    lead: 'Henley Beach South, SA 5022 runs from Henley Beach Road down to the River Torrens outlet, with a beach the length of the suburb. Tell us which street you are on, what kind of home it is and where a truck can stop, and ZQ Removals will discuss the crew size and moving time for both addresses.',
    points: ['Houses, townhouses and apartments in a compact coastal suburb', 'Stairs, lifts and carry paths noted before booking', 'Moves to Henley Beach, West Beach and beyond'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Henley Beach South moves',
        heading: 'A compact suburb between two larger ones',
        intro: 'Henley Beach South is in the City of Charles Sturt, with Henley Beach to the north, Fulham to the east and West Beach to the south.',
        paragraphs: [
          'The suburb lies between Henley Beach Road and the River Torrens outlet, with the Torrens Linear Park running along the outlet. Seaview Road runs north to south, roughly parallel with the coast, and William Atkin Reserve is home to the Catalina Flying Boats Memorial.',
          'Because Henley Beach South is compact, many moves start or finish just over its boundary, in Henley Beach or West Beach. Even then, the plan depends on each address: a ground-floor unit, a two-storey house and an apartment with a lift all take different amounts of time.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Access notes',
        heading: 'Seaview Road, the river end and the side streets',
        intro: 'Tell us which part of the suburb you are in and how the truck reaches the door.',
        paragraphs: [
          'If you are on Seaview Road or Henley Beach Road, check the posted signs for the day and time of the move, and tell us whether there is a driveway the truck can use or only street space. If you are near Hazel Terrace and the primary school, mention it, because school times can change how full the street is.',
          'If your home backs onto the linear park, or is reached by a footpath or shared driveway rather than straight from the road, walk the path the crew would take with a loaded trolley and note any steps, gates or tight corners.',
          'For a two-storey house, tell us which bedrooms are upstairs and whether the stairs turn. Bed bases, wardrobes and desks may need to be taken apart to come down; say which ones you can dismantle yourself.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Henley Beach South',
        heading: 'The housing mix in Henley Beach South',
        intro: 'A suburb of houses, with apartments and townhouses alongside.',
        paragraphs: [
          'In 2021 Henley Beach South had 1,101 occupied private dwellings. Separate houses were 63.2% of them, flats or apartments 19.0%, and semi-detached, row, terrace or townhouse dwellings 17.2%. With nearly a fifth of homes being flats or apartments, lift and stair details matter here as much as parking does.',
          'If you live near the beach, gear stored in the garage or carport is easy to forget: boards, wetsuits, umbrellas, storage tubs and bikes. Count it in, so the truck space and loading time are right.',
          'Just over a quarter of occupied dwellings (26.5%) were rented. If you rent, ask your property manager about the final inspection time before you choose the move date. Source: ABS 2021 Census QuickStats, Henley Beach South (SA).',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Where you are headed',
        heading: 'Next door, across Adelaide or interstate',
        intro: 'A short move still needs both addresses planned.',
        paragraphs: [
          'West Beach and Henley Beach both adjoin the suburb and have their own pages, and Grange is further north along the coast. For these short trips the drive is the smaller part of the job; carrying, stairs and loading make up most of the time.',
          'If you are moving to the eastern suburbs, the north, the hills or another state, include the destination in your first message. Longer and interstate moves are planned around the whole route and any storage.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Checks you can make',
        heading: 'Reviews, ABN and cover questions',
        intro: 'Everything here can be checked independently.',
        paragraphs: [
          'ZQ Removals is listed on Google with a {{google.rating}} rating from {{google.reviewCount}} reviews, covering moves across Adelaide, not just Henley Beach South.',
          'The ABN for ZQ Removals Adelaide is 97 954 095 119. If you have antiques, artwork or other items you are worried about, ask what cover applies before booking.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Henley Beach', copy: 'Henley Beach adjoins Henley Beach South to the north, around Henley Square and the jetty.', href: '/removalists-henley-beach/', cta: 'View Henley Beach removalists' },
      { title: 'Removalists West Beach', copy: 'West Beach adjoins to the south, across the River Torrens outlet, and borders Adelaide Airport.', href: '/removalists-west-beach/', cta: 'View West Beach removalists' },
      { title: 'Removalists Grange', copy: 'Grange is further north along the coast, past Henley Beach.', href: '/removalists-grange/', cta: 'View Grange removalists' },
      { title: 'Removalists Glenelg', copy: 'Glenelg is further south along the coast, past West Beach and Glenelg North.', href: '/removalists-glenelg/', cta: 'View Glenelg removalists' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Two-storey and single-level houses, with the crew matched to the inventory.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Apartment removals', copy: 'Lift and stair moves planned with your building in advance.', href: '/apartment-removalists-adelaide/', cta: 'Apartment removalists' },
      { eyebrow: 'Moving service', title: 'Interstate removals', copy: 'Leaving Henley Beach South for another state? See what to send first.', href: '/interstate-removals-adelaide/', cta: 'Interstate moving information' },
      { eyebrow: 'Planning guide', title: 'Preparing furniture for moving', copy: 'How to empty, dismantle and protect furniture before the crew arrives.', href: '/adelaide-moving-guides/how-to-prepare-furniture-for-moving/', cta: 'Read the furniture guide' },
    ],
    faqs: [
      { question: 'Do you move apartments and houses in Henley Beach South?', answer: 'Yes. Tell us the property type at each address, the floor and lift details for an apartment, and which rooms are upstairs in a house, and we will suggest a crew size.' },
      { question: 'My home is near the linear park. What should I tell you?', answer: 'Tell us how the crew reaches your door: straight from the road, along a footpath or through a shared driveway, plus any steps, gates or tight corners on the way.' },
      { question: 'Can you take apart beds and wardrobes in a two-storey house?', answer: 'Yes. List the pieces that need dismantling and which floor they are on, and say which ones you will take apart yourself, so the time allowed is right.' },
      { question: 'Do you move bikes, boards and beach gear?', answer: 'Yes. Add them to the inventory with any storage tubs or outdoor items, so there is room for them on the truck.' },
      { question: 'Do you move between Henley Beach South and West Beach?', answer: 'Yes. West Beach adjoins Henley Beach South and has its own page. Send the access notes for both addresses.' },
    ],
  },
  // Semaphore: City of Port Adelaide Enfield; 5019; adjoining Largs Bay (north), Exeter and Glanville (east), Semaphore
  // South (south), Ethelton (south-east), Gulf St Vincent (west); the Esplanade, Semaphore Road, Military Road;
  // boundaries Union and Hargrave streets, Hart Street, Woolnough Road and Swan Terrace; Semaphore jetty; Timeball Tower;
  // Soldiers Memorial Clock and Odeon Star cinema on Semaphore Road; Fort Glanville Conservation Park; Lefevre
  // Peninsula. ABS SAL41329.
  'semaphore': {
    h1: 'Semaphore removalists for Semaphore Road, the Esplanade and the streets between',
    lead: 'Semaphore, SA 5019 is a seaside suburb on the Lefevre Peninsula, home to the Semaphore Jetty, Semaphore Road and the Esplanade. Send both addresses, your inventory and what is outside each front door, and ZQ Removals will discuss the crew size and moving time.',
    points: ['Houses, townhouses and apartments by the sea', 'Main-street and Esplanade parking checked first', 'Moves around Port Adelaide and the western suburbs'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Moving in Semaphore',
        heading: 'Semaphore moves, street by street',
        intro: 'Semaphore is in the City of Port Adelaide Enfield, facing Gulf St Vincent.',
        paragraphs: [
          'Largs Bay lies to the north, Exeter and Glanville to the east, Ethelton to the south-east and Semaphore South to the south. The suburb is bounded by Union Street and Hargrave Street to the north, Hart Street to the south and Woolnough Road and Swan Terrace to the east, and it includes the Semaphore Jetty, the Timeball Tower and Fort Glanville Conservation Park.',
          'Homes range from houses on residential streets to townhouses and apartments, and a move on Semaphore Road itself is different again, because the street is also home to the Odeon Star cinema and the Soldiers Memorial Clock. Tell us exactly where your entrance is and what is outside it.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Parking and entrances',
        heading: 'Semaphore Road, the Esplanade and Military Road',
        intro: 'The busier the street outside, the more the loading plan matters.',
        paragraphs: [
          'If your home or apartment is on Semaphore Road, the Esplanade or Military Road, check the posted parking and loading signs for the day and time you want to move, and send us a photo of them. If the space outside is a bus stop, a loading bay or time-limited parking, estimate how far the nearest legal space is.',
          'On the quieter residential streets, tell us whether you have off-street parking the truck could use, or whether it must stay on the road. If a corner block has a side gate that is closer to the back of the house than the front door, say so.',
          'If an event is on near the foreshore on your chosen day, the streets around it may fill early. If you have a choice of days, tell us, and we will discuss a time that gives the truck a better chance of parking close.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Semaphore',
        heading: 'Houses, townhouses and a share of apartments',
        intro: 'Almost a quarter of homes in this City of Port Adelaide Enfield suburb are townhouses or similar.',
        paragraphs: [
          'At the 2021 Census, Semaphore had 1,141 occupied private dwellings: 65.2% separate houses, 22.9% semi-detached, row, terrace or townhouse dwellings, 11.2% flats or apartments and 0.4% other dwellings.',
          'Semi-detached and townhouse moves can mean narrow hallways and steep internal stairs. Measure the tightest turn for your sofa and fridge, and say if anything was originally brought in through a window or a back door.',
          'Rented homes made up 30.2% of occupied dwellings. If you are a tenant moving out, agree the cleaning and inspection times with the agent before you choose a start time. Source: ABS 2021 Census QuickStats, Semaphore (SA).',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Semaphore',
        heading: 'What can be moved in Semaphore',
        intro: 'Whole homes, single pieces and packing.',
        paragraphs: [
          'ZQ Removals quotes house, townhouse and apartment moves in Semaphore, furniture-only jobs and packing, which is priced on its own. Older or fragile pieces can be listed for extra wrapping, and interstate moves are quoted for the route.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Around Semaphore',
        heading: 'Largs Bay, Exeter, Glanville and Ethelton',
        intro: 'Moves into the adjoining suburbs are short drives.',
        paragraphs: [
          'A move to Largs Bay, Exeter, Glanville, Ethelton or Semaphore South is short, so the stairs, parking and carry at each end decide the time. Port Adelaide, Pennington, West Lakes and Grange have their own pages, linked below.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Moves around the peninsula',
        heading: 'Port Adelaide, the western suburbs and further',
        intro: 'Plenty of Semaphore moves stay on or near the peninsula.',
        paragraphs: [
          'Port Adelaide, Pennington and West Lakes each have their own page, and Grange and Henley Beach are further south along the coast. When both addresses are close, carrying and loading make up most of the day.',
          'For a move into the city, the eastern suburbs or interstate, tell us early about lifts, stairs or storage at the other end, so the truck and crew are planned for the whole day.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Check before you book',
        heading: 'What you can verify about ZQ Removals',
        intro: 'Ratings and registration are on public listings.',
        paragraphs: [
          'ZQ Removals holds a {{google.rating}} rating on Google from {{google.reviewCount}} reviews, drawn from moves all around Adelaide rather than Semaphore alone.',
          'Search ABN 97 954 095 119 to confirm the ZQ Removals Adelaide registration. Ask about cover for older or fragile furniture before confirming the job.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Port Adelaide', copy: 'Port Adelaide has its own page for heritage and dockside access.', href: '/removalists-port-adelaide/', cta: 'View Port Adelaide removalists' },
      { title: 'Removalists Pennington', copy: 'Pennington, in the City of Charles Sturt, is another western-suburbs page, covering mostly residential streets with a light industrial pocket to the south.', href: '/removalists-pennington/', cta: 'View Pennington removalists' },
      { title: 'Removalists West Lakes', copy: 'West Lakes has its own notes on waterfront homes and unit access.', href: '/removalists-west-lakes/', cta: 'View West Lakes removalists' },
      { title: 'Removalists Grange', copy: 'Grange is further south along the coast, with houses, townhouses and units near the beach.', href: '/removalists-grange/', cta: 'View Grange removalists' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Houses and townhouses, with stairs and tight turns planned in advance.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Apartment removals', copy: 'Esplanade and main-street apartments, with lifts and stairwells planned.', href: '/apartment-removalists-adelaide/', cta: 'Apartment removalists' },
      { eyebrow: 'Moving service', title: 'Packing help', copy: 'Packing is quoted separately; flag older or fragile pieces.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Planning guide', title: 'Best time to move', copy: 'Choosing a day and a start time that suit both addresses.', href: '/adelaide-moving-guides/best-time-to-move-adelaide/', cta: 'Read the timing guide' },
    ],
    faqs: [
      { question: 'Can you move a home on Semaphore Road?', answer: 'Yes. Send a photo of the parking and loading signs outside your entrance for the day of the move, and tell us how far the nearest legal space is from the door.' },
      { question: 'What about an apartment on the Esplanade?', answer: 'Tell us the floor, whether there is a lift and whether it must be booked, and any hours your building sets for moves. Those details decide the timing more than the drive does.' },
      { question: 'Do you move townhouses with steep stairs?', answer: 'Yes. Measure the tightest turn on the stairs and in the hall, and tell us which pieces can be taken apart, so the crew size suits the carry.' },
      { question: 'Which suburbs are next to Semaphore?', answer: 'Largs Bay, Exeter, Glanville, Ethelton and Semaphore South. Port Adelaide, Pennington and West Lakes each have their own ZQ Removals page.' },
      { question: 'Can you move older or antique furniture?', answer: 'Yes. Tell us which pieces are old or fragile, their sizes, and whether any can be taken apart, so they can be wrapped and loaded with care.' },
    ],
  },
  // St Peters (SA): inner-eastern suburb; City of Norwood Payneham & St Peters; 5069; adjoining Walkerville, Joslin,
  // Gilberton, Evandale, College Park, Stepney (Stepney's article also lists St Peters); St Peters Town Hall and 1911
  // banquet hall (SA Heritage Register); Spicer Uniting Church; post office opened 1886; St Peter's College site in what
  // is now Hackney (1854). No roads are named in the source, so none are used. ABS SAL41375.
  'st-peters': {
    h1: 'St Peters removalists: measuring large pieces for inner-eastern homes',
    lead: 'Before a St Peters move, measure the large pieces, such as sideboards, wardrobes, dining tables and sofas, against the doorways and halls they must pass through. Send those furniture measurements with both addresses, and ZQ Removals will discuss the crew size and moving time.',
    points: ['Houses and apartments in St Peters, SA 5069', 'Large furniture measured against doors and halls', 'Fragile and older pieces wrapped and protected'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Moving in St Peters',
        heading: 'An inner-eastern suburb with heritage buildings',
        intro: 'St Peters is an inner-eastern Adelaide suburb in the City of Norwood Payneham & St Peters.',
        paragraphs: [
          'Its neighbours are Walkerville, Joslin, Gilberton, Evandale, College Park and Stepney. St Peters Town Hall and its 1911 banquet hall are on the South Australian Heritage Register, the suburb is home to the Spicer Uniting Church, and its post office opened in 1886. St Peter\'s College moved in 1854 to a site in what is now Hackney.',
          'Older homes and apartment blocks can both have doorways, halls and stairwells that were not built with modern furniture in mind. That is why the measurements matter more here than the size of the truck: if a piece will not turn into a hall, the crew needs to know before the day, not on it.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Doors, halls and parking',
        heading: 'Getting large furniture in and out',
        intro: 'Plan the path for each big item, then the parking.',
        paragraphs: [
          'For each large item, measure its height, width and depth, then measure the narrowest door, hall or stair it has to pass through at both addresses. If a piece was assembled inside the room, say so; it may need to be taken apart again to leave.',
          'Tell us whether the truck can use a driveway or has to stay on the street. If your street has time-limited or resident parking, check the posted signs for the day and time of the move, and tell us what they say so the quote allows for the walk from the nearest legal space.',
          'In an apartment block, find out whether there is a lift, whether it has to be reserved, and its internal height. Tall wardrobes and bookcases are the pieces most likely not to stand up inside it.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in St Peters',
        heading: 'Mostly houses, with a sizeable share of apartments',
        intro: 'The census mix explains why both house and apartment questions come up.',
        paragraphs: [
          'Of the 1,231 occupied private dwellings in St Peters at the 2021 Census, 71.5% were separate houses, 16.9% flats or apartments and 10.6% semi-detached, row, terrace or townhouse dwellings.',
          'In a house move, rugs, artwork, mirrors and glass-fronted cabinets need more time to wrap than ordinary furniture. List them separately and say which rooms they are in, so the crew can bring enough blankets and plan the loading order.',
          'Homes owned outright made up 43.1% of occupied dwellings, and rented homes 26.6%. If you have lived in the same house for a long time, allow time to sort the garage and storage spaces before the inventory goes in. Source: ABS 2021 Census QuickStats, St Peters (SA).',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'From St Peters',
        heading: 'Eastern-suburb moves and longer ones',
        intro: 'Neighbouring suburbs keep the drive short.',
        paragraphs: [
          'Stepney and Walkerville adjoin St Peters and have their own pages, and Stepney is in the same council area. For moves like these, the time goes into carrying and loading the big pieces, not the drive.',
          'If you are moving to the hills, the coast or another state, tell us the destination with your enquiry, and whether anything needs to go into storage first.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Before you decide',
        heading: 'How to check us',
        intro: 'Use public sources to check ZQ Removals.',
        paragraphs: [
          'There are {{google.reviewCount}} Google reviews of ZQ Removals, with an overall rating of {{google.rating}}. They come from jobs across Adelaide; read a few about furniture handling if that is your main concern.',
          'ZQ Removals Adelaide is registered with ABN 97 954 095 119. If you are moving antiques or high-value pieces, ask what cover applies before you book.',
        ],
      },
    ],
    routeLinks: [
      { href: '/removalists-burnside/', label: 'Moving east to Burnside' },
    ],
    nearby: [
      { title: 'Removalists Stepney', copy: 'Stepney adjoins St Peters and is also in the City of Norwood Payneham & St Peters.', href: '/removalists-stepney/', cta: 'View Stepney removalists' },
      { title: 'Removalists Walkerville', copy: 'Walkerville adjoins St Peters and is the main suburb of the Town of Walkerville.', href: '/removalists-walkerville/', cta: 'View Walkerville removalists' },
      { title: 'Removalists Norwood', copy: 'Norwood has its own page for eastern-suburbs moves, including access around The Parade.', href: '/removalists-norwood/', cta: 'View Norwood removalists' },
      { title: 'Removalists Kensington Gardens', copy: 'Kensington Gardens has its own page, mostly for family-home moves.', href: '/removalists-kensington-gardens/', cta: 'View Kensington Gardens removalists' },
      { eyebrow: 'Moving service', title: 'Packing services', copy: 'Packing is quoted separately. Mention fragile items and artwork.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Moving service', title: 'Apartment removals', copy: 'Lift reservations and stairwells planned with the building.', href: '/apartment-removalists-adelaide/', cta: 'Apartment removalists' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Whole-house moves with large pieces measured first.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Planning guide', title: 'Preparing furniture for moving', copy: 'Measuring, emptying and dismantling large pieces before the day.', href: '/adelaide-moving-guides/how-to-prepare-furniture-for-moving/', cta: 'Read the furniture guide' },
    ],
    faqs: [
      { question: 'What should I measure before a St Peters move?', answer: 'The height, width and depth of each large piece, and the narrowest door, hall, stair or lift it has to pass through at both addresses. Send the figures with your inventory.' },
      { question: 'Can you move antiques or glass cabinets?', answer: 'Yes. List them separately with their sizes and say which rooms they are in, so the crew can bring enough blankets and plan the loading order.' },
      { question: 'Do you move apartments in St Peters?', answer: 'Yes. Tell us the floor, whether there is a lift and whether it must be reserved, and its internal height if you have tall items such as wardrobes.' },
      { question: 'What if a piece will not fit through the door?', answer: 'Tell us before the day. Some pieces can be taken apart, and others may fit through another door. If neither works, we will talk it through with you before booking.' },
      { question: 'Do you move between St Peters, Stepney and Walkerville?', answer: 'Yes. Both neighbouring suburbs have their own pages. Send the access notes for each address.' },
    ],
  },
  // Walkerville (SA): seat and main suburb of the Town of Walkerville; 5081; adjoining Collinswood, Manningham, Vale
  // Park, Medindie Gardens, Medindie, Marden, Gilberton, St Peters, Royston Park, Joslin; Town Hall on Walkerville
  // Terrace; Walkerville Wesleyan Cemetery on Smith Street; St Andrew's Anglican Church. ABS SAL41514.
  'walkerville': {
    h1: 'Walkerville removalists for townhouses, units and houses',
    lead: 'Only about half the homes in Walkerville, SA 5081 are separate houses; most of the rest are townhouses, units and apartments. Tell us which you are moving from and to, how the entrance is reached and where the truck can wait, and ZQ Removals will discuss the crew size and moving time.',
    points: ['Townhouses, units and houses in the Town of Walkerville', 'Shared driveways and common areas planned ahead', 'Moves to Medindie, St Peters and nearby suburbs'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Walkerville moves',
        heading: 'Moving in the main suburb of the Town of Walkerville',
        intro: 'Walkerville is the seat and main suburb of the Town of Walkerville, its own council area.',
        paragraphs: [
          'The Town Hall stands on Walkerville Terrace, the Walkerville Wesleyan Cemetery is on Smith Street and St Andrew\'s Anglican Church appears on the town seal. The suburb adjoins Medindie, Medindie Gardens, Collinswood, Manningham, Vale Park, Marden, Royston Park, Joslin, Gilberton and St Peters.',
          'With almost half of its homes being townhouses, units or apartments, many Walkerville moves involve a shared driveway, a common hallway or a strata group with its own rules. Tell us about those before the day, along with the bedrooms and the largest items.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Shared access',
        heading: 'Common driveways, visitor parking and the street',
        intro: 'In a townhouse or unit group, the neighbours share the access with you.',
        paragraphs: [
          'If your townhouse or unit is reached by a common driveway, ask the strata manager or neighbours whether a truck can stand in it, for how long, and whether it must leave room for other cars. If it cannot, tell us where the nearest street space is and how far the walk is to your door.',
          'On Walkerville Terrace or another main street, check the posted parking signs for the day and time of your move and tell us what they say. On side streets, mention whether cars usually park on both sides, because that affects how close the truck can get.',
          'If your garage is small or shared and holds boxes, bikes or furniture, list them, and tell us whether the garage door can stay open while the crew loads.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Walkerville',
        heading: 'How Walkerville homes are split',
        intro: 'Houses and attached homes are close to an even split.',
        paragraphs: [
          'Walkerville had 1,151 occupied private dwellings at the 2021 Census. Separate houses were 50.3%, semi-detached, row, terrace or townhouse dwellings 29.9%, flats or apartments 19.7%, and other dwellings 0.4%.',
          'A townhouse move is mostly about stairs: count them inside and outside, and note any landing where a long item has to turn. A unit move depends on the floor, the lift and whether the hallway takes a fridge on a trolley. A house move adds the garage and garden to the list.',
          'One in three homes (32.5%) was rented. If you are moving out of a rental, confirm the time the keys are due back, so the start time leaves room for cleaning. Source: ABS 2021 Census QuickStats, Walkerville (SA).',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Moving on from Walkerville',
        heading: 'Neighbouring suburbs and longer moves',
        intro: 'Walkerville borders several suburbs with their own pages.',
        paragraphs: [
          'Medindie and St Peters both adjoin Walkerville and have pages below, and Prospect and Stepney have their own pages too. Moves between neighbouring suburbs are short on the road, so the access at each address decides how long they take.',
          'For a move to the coast, the hills or interstate, tell us the destination early so the truck and crew can be planned for the whole day.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Before booking',
        heading: 'Reviews and registration details',
        intro: 'Check them on public sites.',
        paragraphs: [
          'Google shows {{google.reviewCount}} reviews for ZQ Removals and an average of {{google.rating}}. They are not limited to Walkerville, so look for reviews of townhouse or unit moves.',
          'The ABN of ZQ Removals Adelaide is 97 954 095 119. If your strata group has rules for removalists, such as set hours or protected common areas, send them with your enquiry.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Medindie', copy: 'Medindie adjoins Walkerville and has its own planning notes for house moves.', href: '/removalists-medindie/', cta: 'View Medindie removalists' },
      { title: 'Removalists St Peters', copy: 'St Peters adjoins Walkerville and has its own notes on measuring large furniture.', href: '/removalists-st-peters/', cta: 'View St Peters removalists' },
      { title: 'Removalists Prospect', copy: 'Prospect, in the City of Prospect, has houses, townhouses and units of its own.', href: '/removalists-prospect/', cta: 'View Prospect removalists' },
      { title: 'Removalists Stepney', copy: 'Stepney has its own page for inner-eastern moves.', href: '/removalists-stepney/', cta: 'View Stepney removalists' },
      { eyebrow: 'Moving service', title: 'Apartment removals', copy: 'Units and apartments, with lifts and common areas planned in advance.', href: '/apartment-removalists-adelaide/', cta: 'Apartment removalists' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Houses and townhouses, with the crew matched to the inventory.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Packing services', copy: 'Packing is quoted separately, room by room if you prefer.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Planning guide', title: 'When to book removalists', copy: 'How far ahead to book, and what to have ready when you do.', href: '/adelaide-moving-guides/best-time-to-book-removalists-adelaide/', cta: 'Read the booking guide' },
    ],
    faqs: [
      { question: 'Can you move a Walkerville townhouse with a shared driveway?', answer: 'Yes. Ask your strata manager or neighbours whether the truck can stand in the driveway and for how long, and tell us the answer with your inventory.' },
      { question: 'Do you move units and apartments in Walkerville?', answer: 'Yes. Tell us the floor, whether there is a lift, and how wide the hallway is, especially for a fridge or a large sofa.' },
      { question: 'What if my strata group has rules for moving day?', answer: 'Send them with your enquiry, such as permitted hours or areas that must be protected, so the plan and the start time follow them.' },
      { question: 'Which suburbs adjoin Walkerville?', answer: 'Medindie, Medindie Gardens, Collinswood, Manningham, Vale Park, Marden, Royston Park, Joslin, Gilberton and St Peters. Medindie and St Peters have their own ZQ Removals pages.' },
      { question: 'Do you move between Walkerville and Medindie?', answer: 'Yes. The two suburbs adjoin, so the drive is short; send the access notes for both addresses so the time allowed is right.' },
    ],
  },
  // Linden Park: City of Burnside; 5065; Hood, Keyes, Sturdee, Jellicoe, Beatty and Wemyss streets named after British
  // First Sea Lords and admiralty; Hay Road. Its own infobox lists no neighbours; Toorak Gardens' infobox lists Linden
  // Park among the suburbs around it. ABS SAL40764.
  'linden-park': {
    h1: 'Linden Park removalists for houses, townhouses and driveways',
    lead: 'For a Linden Park quote, separate the driveway slope from the walk to the front door: send a photo of the driveway, say whether a truck could stand on it on level ground, and count the steps to the entrance. Add both addresses and the inventory, and ZQ Removals will discuss the crew size and moving time.',
    points: ['Houses and townhouses in the City of Burnside', 'Driveway grade, steps and gates checked from photos', 'Moves to Toorak Gardens and the eastern suburbs'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Linden Park moves',
        heading: 'Planning a move in Linden Park, SA 5065',
        intro: 'Linden Park is a suburb in the City of Burnside, and Toorak Gardens is one of the suburbs around it.',
        paragraphs: [
          'Several Linden Park streets, including Hood Street, Keyes Street, Sturdee Street, Jellicoe Street, Beatty Street and Wemyss Street, are named after British First Sea Lords and admiralty figures. Hay Road is another of its named streets.',
          'Almost a third of Linden Park homes are townhouses or similar, so a move may start at a house with its own driveway and end at a townhouse with a common one, or the other way round. Tell us which you have at each end, and send photos of the frontage.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Driveways and gates',
        heading: 'Slope, gates and the carry to the door',
        intro: 'Two separate questions: where the truck stands, and how far each item travels.',
        paragraphs: [
          'If the driveway is level enough for the truck, the crew loads close to the garage or front door. If it slopes, or a carport, gate or low branch blocks it, the truck stays on the street and every item is carried further. A photo from the kerb answers most of this.',
          'Measure the gate, or the gap between the house and the fence, if the crew will use a side path, and count every step between the street and the entrance. Tell us about any loose paving or garden edging on the route.',
          'If your address is on Hay Road or another through street, check the posted parking signs for the day and time of the move and tell us what they say. In a townhouse group, ask whether the truck may stand in the common driveway, and for how long.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Linden Park',
        heading: 'Houses, and plenty of townhouses',
        intro: 'A suburb of 819 occupied homes, with a strong townhouse share.',
        paragraphs: [
          'In 2021, separate houses made up 61.4% of the 819 occupied private dwellings in Linden Park. Semi-detached, row, terrace or townhouse dwellings were 31.3%, and flats or apartments 7.9%.',
          'Townhouse moves come with their own checks: the width of the front door and the internal stairs, whether the garage is under the house, and whether tall items such as wardrobes and fridges fit up the stairwell. Measure the tightest point before the day.',
          'Renters occupied 22.5% of homes, and 43.3% were owned outright. If you are downsizing from a house to a townhouse, decide what is going before the inventory goes in, so the crew moves only what fits the new home. Source: ABS 2021 Census QuickStats, Linden Park (SA).',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Linden Park and nearby',
        heading: 'Eastern-suburb moves and further afield',
        intro: 'Plan around the access at both ends.',
        paragraphs: [
          'Toorak Gardens is one of the suburbs around Linden Park and has its own page, as do Burnside, Kensington Gardens and Norwood. Moving between these suburbs, most of the time goes into carrying, loading and setting up rather than the drive.',
          'If you are moving to the hills, the coast or interstate, send the access notes for the destination with your enquiry, such as a steep driveway or an apartment loading dock at the other end.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Checking us',
        heading: 'Public details about ZQ Removals',
        intro: 'You can confirm these yourself.',
        paragraphs: [
          'Across {{google.reviewCount}} Google reviews, ZQ Removals is rated {{google.rating}}. The reviews cover moves across Adelaide, so read the ones that match your type of move.',
          'ZQ Removals Adelaide uses ABN 97 954 095 119. Ask about cover, and about any requirements your townhouse group has for removalists, before booking.',
        ],
      },
    ],
    routeLinks: [
      { href: '/removalists-mount-barker/', label: 'Plan a Mount Barker move' },
    ],
    nearby: [
      { title: 'Removalists Toorak Gardens', copy: 'Toorak Gardens is one of the suburbs around Linden Park, with its own page for careful furniture handling.', href: '/removalists-toorak-gardens/', cta: 'View Toorak Gardens removalists' },
      { title: 'Removalists Burnside', copy: 'Burnside has its own page for eastern-suburbs house moves.', href: '/removalists-burnside/', cta: 'View Burnside removalists' },
      { title: 'Removalists Kensington Gardens', copy: 'Kensington Gardens has its own page for family-home moves with garages and outdoor items.', href: '/removalists-kensington-gardens/', cta: 'View Kensington Gardens removalists' },
      { title: 'Removalists Norwood', copy: 'Norwood has its own page, with terraces and access around The Parade.', href: '/removalists-norwood/', cta: 'View Norwood removalists' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Houses and townhouses, planned around driveways and steps.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Packing services', copy: 'Packing is quoted separately, for a whole home or a few rooms.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Planning guide', title: 'Choosing a removalist', copy: 'What to ask and compare before you book a move.', href: '/adelaide-moving-guides/how-to-choose-removalists-adelaide/', cta: 'Read the guide' },
    ],
    faqs: [
      { question: 'Why do you ask about driveway slope in Linden Park?', answer: 'Because it decides where the truck stands. On a level driveway the crew loads close to the door; on a sloping or blocked one the truck stays on the street and each item is carried further.' },
      { question: 'Can you move a townhouse with a garage under the house?', answer: 'Yes. Tell us how the garage is reached, the height of the door, and how many stairs lead from it to the living areas.' },
      { question: 'Can you help when downsizing to a townhouse?', answer: 'Yes. Tell us what is going to the new home and what is not, and whether anything is going to storage or another address on the same day, so each stop is planned.' },
      { question: 'Is Linden Park in the City of Burnside?', answer: 'Yes. If your townhouse group or street has its own arrangements for vehicles or moving hours, check them and tell us before booking.' },
      { question: 'Do you move between Linden Park and Toorak Gardens?', answer: 'Yes. Toorak Gardens has its own page. Send the driveway and access notes for both addresses.' },
    ],
  },
  // Mawson Lakes: City of Salisbury; 5095; adjoining Green Fields, Parafield Gardens, Para Hills West, Dry Creek, Ingle
  // Farm, Cavan, Pooraka; connected to Main North Road, Salisbury Highway and Port Wakefield Road; Mawson Interchange on
  // the Gawler railway line; Parafield Airport to the north; 7-hectare Sir Douglas Mawson Lake; Adelaide University
  // campus; Technology Park Adelaide; Mawson Central between Main Street and Garden Terrace; Mawson Lakes Boulevard;
  // named villages. ABS SAL40844.
  'mawson-lakes': {
    h1: 'Mawson Lakes removalists for houses, apartments and Mawson Central',
    lead: 'Mawson Lakes moves range from houses in the named villages to townhouses and apartments, including mixed-use buildings in Mawson Central. Send both addresses, the floor and lift details if there are any, and where the truck can stop, and ZQ Removals will discuss the crew size and moving time.',
    points: ['Houses, townhouses and apartments in Mawson Lakes, SA 5095', 'Office moves near Technology Park and Mawson Central', 'Lift, stairs and loading spot agreed before booking'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Moving in Mawson Lakes',
        heading: 'A planned suburb built around a lake',
        intro: 'Mawson Lakes is in the City of Salisbury, around the 7-hectare Sir Douglas Mawson Lake.',
        paragraphs: [
          'The suburb includes the Mawson Lakes campus of Adelaide University (formerly the UniSA Mawson Lakes Campus), Technology Park Adelaide and Mawson Central, the commercial area between Main Street and Garden Terrace. Mawson Interchange is on the Gawler railway line, and Parafield Airport lies to the north. Its neighbours are Green Fields, Parafield Gardens, Para Hills West, Dry Creek, Ingle Farm, Cavan and Pooraka.',
          'Mawson Lakes is divided into named villages, such as The Bridges, The Cascades, The Peninsula and The Sanctuary. Tell us the village and the street name, and which side of the building or block your front door faces, in case the entrance is on a different street from the one in the address.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Getting in and parking',
        heading: 'Village streets, apartment buildings and main roads',
        intro: 'Every Mawson Lakes address has its own loading question.',
        paragraphs: [
          'If you are on or near Mawson Lakes Boulevard, Main Street or Salisbury Highway, check the posted parking and loading signs for the day and time of the move and send us what they say. In Mawson Central, find out whether your building has a loading area and who controls access to it.',
          'For an apartment, ask the building manager whether the lift must be booked or padded, the hours moves are allowed, and whether the crew needs a fob or a code. If the car park is underground, tell us its clearance height, because a truck may not fit and loading may have to happen from the street.',
          'For a house or townhouse in one of the villages, say whether the truck can use the driveway, whether the street is narrow, and whether there is a rear lane to the garage. A photo of the frontage helps.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Mawson Lakes',
        heading: 'Houses, townhouses, apartments and many renters',
        intro: 'More homes in this City of Salisbury suburb were rented than owned outright.',
        paragraphs: [
          'There were 5,057 occupied private dwellings in Mawson Lakes at the 2021 Census. Separate houses made up 66.5%, semi-detached, row, terrace or townhouse dwellings 17.9%, flats or apartments 14.9% and other dwellings 0.1%.',
          'Rented homes were 38.6% of occupied dwellings, more than the 17.3% owned outright. If you are moving a share-house room, a student apartment or a small unit, say so, because a small truck may suit a smaller load.',
          'If your lease ends on moving day, confirm the key-return and inspection times with your agent before you choose a start time. Source: ABS 2021 Census QuickStats, Mawson Lakes (SA).',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Mawson Lakes',
        heading: 'Moving services for Mawson Lakes',
        intro: 'From a student room to an office.',
        paragraphs: [
          'In Mawson Lakes, ZQ Removals quotes house, townhouse and apartment moves, furniture-only jobs, office relocations and packing. Packing gets its own quote, and interstate moves are quoted for the route.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Next to Mawson Lakes',
        heading: 'Pooraka, Parafield Gardens and the other neighbours',
        intro: 'Adjoining suburbs mean short drives.',
        paragraphs: [
          'If your other address is in Pooraka, Parafield Gardens, Para Hills West, Ingle Farm or Green Fields, the drive is short and the access notes matter most. Salisbury, Golden Grove, Modbury and Prospect have their own pages below.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Moves from Mawson Lakes',
        heading: 'Northern suburbs, the city and interstate',
        intro: 'Main North Road, Salisbury Highway and Port Wakefield Road all connect to the suburb.',
        paragraphs: [
          'Salisbury, Golden Grove and Modbury have their own pages, as does Prospect for moves towards the inner north. Whatever the destination, the access at the other end, whether a lift, stairs or a long driveway, decides much of the time.',
          'For an office move from Technology Park Adelaide or Mawson Central, tell us the number of desks and workstations, any IT equipment, and when the business must be running again. For an interstate move, include the destination and any storage stop in your first message.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Verify before booking',
        heading: 'Ratings and the business ABN',
        intro: 'Both are on public listings.',
        paragraphs: [
          'Across all its Adelaide jobs, ZQ Removals has {{google.reviewCount}} Google reviews and a {{google.rating}} rating. Look for reviews of apartment or office moves if those match yours.',
          'The registered ABN for ZQ Removals Adelaide is 97 954 095 119. Ask what cover applies, and send your building\'s move-in or move-out rules with your enquiry.',
        ],
      },
    ],
    routeLinks: [
      { href: '/removalists-andrews-farm/', label: 'Plan an Andrews Farm move' },
    ],
    nearby: [
      { title: 'Removalists Salisbury', copy: 'Salisbury has its own page for northern-suburbs moves from houses, townhouses and units.', href: '/removalists-salisbury/', cta: 'View Salisbury removalists' },
      { title: 'Removalists Golden Grove', copy: 'Golden Grove, in the City of Tea Tree Gully, is a planned suburb of estate houses.', href: '/removalists-golden-grove/', cta: 'View Golden Grove removalists' },
      { title: 'Removalists Modbury', copy: 'Modbury, in the City of Tea Tree Gully, covers houses, townhouses and the Tea Tree Plaza area.', href: '/removalists-modbury/', cta: 'View Modbury removalists' },
      { title: 'Removalists Prospect', copy: 'Prospect is an inner northern suburb with its own page for houses, townhouses and units.', href: '/removalists-prospect/', cta: 'View Prospect removalists' },
      { eyebrow: 'Area hub', title: 'Northern Adelaide removalists', copy: 'All of the northern suburb pages, in one place.', href: '/removalists-northern-adelaide/', cta: 'Northern Adelaide removals' },
      { eyebrow: 'Moving service', title: 'Office removals', copy: 'Workstations, IT equipment and business restart times planned ahead.', href: '/office-removals-adelaide/', cta: 'Office removals' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'Village houses and townhouses, with the crew matched to the load.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Moving service', title: 'Packing services', copy: 'Packing is quoted separately, for a whole home or a single room.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Planning guide', title: 'Apartment moving tips', copy: 'Lifts, fobs, building rules and measuring furniture.', href: '/adelaide-moving-guides/apartment-moving-tips-adelaide/', cta: 'Read the apartment tips' },
    ],
    faqs: [
      { question: 'What affects the price of a Mawson Lakes move?', answer: 'Mostly the time on site: how much furniture and how many boxes, the stairs or lift at each address, how far each item is carried, and any packing or extra stops. The prices page lists the published rates. ' + movingRates.policyFull },
      { question: 'Do you service Mawson Lakes?', answer: 'Yes. ZQ Removals moves houses, townhouses, apartments and offices in Mawson Lakes. When you ask for a quote for Mawson Lakes, include the village or building name and the access at both addresses.' },
      { question: 'Can you move furniture in Mawson Lakes?', answer: 'Yes. A single sofa, a bed or a few large pieces can be moved without a whole-home booking. Send the sizes and the stairs or lift at each end.' },
      { question: 'Can you do a last-minute Mawson Lakes move?', answer: 'Ask as soon as you know the date. Whether a short-notice or same-day move can be done depends on existing bookings, so send both addresses and the inventory and we will tell you what is possible.' },
      { question: 'Can you move a Mawson Central apartment?', answer: 'Yes. Tell us the floor, whether the lift must be booked or padded, the hours your building allows, and whether the crew needs a fob or a code to get in.' },
      { question: 'Do you move offices in Technology Park Adelaide?', answer: 'Yes. Tell us the number of workstations, any IT equipment, and when the business must be running again, and we will plan the crew and the loading order.' },
      { question: 'Can a truck fit in an underground car park?', answer: 'It depends on the clearance height. Check it with your building manager and tell us; if the truck will not fit, the crew loads from the street or a loading area.' },
      { question: 'Is a small truck enough for a student or share-house move?', answer: 'It can be, for a small load. Tell us what you have, including any desk, bed and boxes, and the stairs or lift at each address, and the truck and crew will be confirmed with your quote.' },
    ],
  },
  // Prospect (SA): inner northern suburb; City of Prospect; 5082; adjoining Regency Park, Kilburn, Blair Athol, Enfield,
  // Dudley Park, Devon Park, Nailsworth, Medindie Gardens, Ovingham, Fitzroy, Thorngate, Medindie; Main North Road
  // (east), Carter Street, Audley Avenue and Avenue Road (south), Gawler railway line (west); Prospect Road, Regency
  // Road, Churchill Road; Prospect Oval; Audley House on Prospect Road; Soldier's Memorial Gardens; Islington station.
  // ABS SAL41220.
  'prospect': {
    h1: 'Prospect removalists for houses, units and Prospect Road addresses',
    lead: 'Prospect, SA 5082 runs from Main North Road across to the Gawler railway line, with houses, townhouses and units on the streets either side of Prospect Road. Send both addresses, the inventory and what is outside each entrance, and ZQ Removals will discuss the crew size and moving time.',
    points: ['Houses, townhouses and units in the City of Prospect', 'Main-road parking and side-street access checked', 'Moves to Medindie, Walkerville and the north'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Moving in Prospect',
        heading: 'An inner northern suburb between Main North Road and the railway line',
        intro: 'Prospect is an inner northern Adelaide suburb and the namesake of the City of Prospect.',
        paragraphs: [
          'Main North Road forms its eastern boundary and the Gawler railway line its western one, with Carter Street, Audley Avenue and Avenue Road along the south. Its named roads include Prospect Road, Regency Road and Churchill Road, and its landmarks include Prospect Oval, Audley House on Prospect Road and the Soldier\'s Memorial Gardens.',
          'Prospect adjoins a long list of suburbs, including Medindie, Medindie Gardens, Nailsworth, Kilburn, Blair Athol, Enfield, Regency Park, Fitzroy, Ovingham, Thorngate, Dudley Park and Devon Park. That means many moves here are short hops to a neighbouring suburb, where the access at each address decides the time.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Main roads and side streets',
        heading: 'Parking on Prospect Road, Main North Road and the streets behind',
        intro: 'Main-road addresses and quiet side streets need different plans.',
        paragraphs: [
          'If your address is on Prospect Road, Main North Road, Regency Road or Churchill Road, check the posted signs outside for the day and time of the move, including any clearway or bus stop, and tell us what they say. If the truck cannot stop outside, say where the nearest side-street space is.',
          'For a unit at the back of a group, estimate the walk from the street to your door, and note gates, steps and any narrow path beside the front unit. For a house, tell us whether the truck can use the driveway or must stay on the street.',
          'If your home is near Prospect Oval and the move falls on a match or event day, the surrounding streets may be busier. Tell us the date early so the start time can be discussed.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Homes in Prospect',
        heading: 'What Prospect homes are like to move',
        intro: 'Houses lead in the namesake suburb of the City of Prospect, with townhouses, units and a high share of renters.',
        paragraphs: [
          'Prospect had 5,597 occupied private dwellings in 2021. Separate houses accounted for 67.9%, semi-detached, row, terrace or townhouse dwellings for 17.1%, flats or apartments for 14.5%, and other dwellings for 0.3%.',
          'With almost a third of homes being townhouses, units or apartments, a move here often ends in a smaller home or starts from one. When a house move ends in a unit, decide early what will not fit, and tell us whether anything is going to storage or another address on the same day.',
          'At 34.5%, the share of rented homes was higher than the share owned outright (29.4%). Tenants should check the bond inspection time before choosing a start time. Source: ABS 2021 Census QuickStats, Prospect (SA).',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Prospect',
        heading: 'How ZQ Removals can help in Prospect',
        intro: 'Units, houses and single items.',
        paragraphs: [
          'ZQ Removals quotes unit, townhouse and house moves in Prospect, furniture-only jobs and packing, with the packing priced apart from the move. Interstate moves are quoted for the route; tell us the destination early.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Prospect neighbours',
        heading: 'Short moves around the inner north',
        intro: 'Many suburbs border Prospect.',
        paragraphs: [
          'For a move to Nailsworth, Kilburn, Enfield, Fitzroy or another adjoining suburb, send the parking and access notes for both homes. Medindie adjoins Prospect and has its own page, and Walkerville, the Adelaide CBD and Mawson Lakes are linked below too.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'From Prospect',
        heading: 'Next-door suburbs, the north and interstate',
        intro: 'Medindie adjoins Prospect; other nearby pages follow below.',
        paragraphs: [
          'Medindie has its own page, and so do Walkerville and the Adelaide CBD. For a move into the city, tell us about apartment lifts, loading docks and building rules at the other end.',
          'Moving north to Mawson Lakes or Salisbury, or out of the state? Include the destination and any storage stop when you ask for a quote, so the truck and crew are planned for the whole route.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Look us up',
        heading: 'Ratings, reviews and ABN',
        intro: 'Check them before you get in touch.',
        paragraphs: [
          'ZQ Removals has a Google rating of {{google.rating}} across {{google.reviewCount}} reviews. Those reviews describe moves all over Adelaide, so search them for unit or apartment jobs if that is what you are planning.',
          'ZQ Removals Adelaide holds ABN 97 954 095 119. If your unit group or building has rules for moving day, send them with your enquiry so they can be planned for.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Medindie', copy: 'Medindie adjoins Prospect and has its own planning notes for larger house moves.', href: '/removalists-medindie/', cta: 'View Medindie removalists' },
      { title: 'Removalists Walkerville', copy: 'Walkerville, the main suburb of the Town of Walkerville, has many townhouses and units.', href: '/removalists-walkerville/', cta: 'View Walkerville removalists' },
      { title: 'Removalists Adelaide CBD', copy: 'The Adelaide CBD page covers apartment lifts, loading zones and building rules.', href: '/removalists-adelaide-cbd/', cta: 'View Adelaide CBD removalists' },
      { title: 'Removalists Mawson Lakes', copy: 'Mawson Lakes has houses, townhouses and apartments around Mawson Central.', href: '/removalists-mawson-lakes/', cta: 'View Mawson Lakes removalists' },
      { eyebrow: 'Moving service', title: 'Apartment removals', copy: 'Units and apartments, with stairs and lifts planned before the day.', href: '/apartment-removalists-adelaide/', cta: 'Apartment removalists' },
      { eyebrow: 'Moving service', title: 'Packing services', copy: 'Packing is quoted separately. List the rooms you want packed.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Moving service', title: 'House removals', copy: 'House moves on main roads and side streets, planned around parking.', href: '/house-removals-adelaide/', cta: 'House removals' },
      { eyebrow: 'Planning guide', title: 'Moving house checklist', copy: 'What to sort and book in the weeks before the move.', href: '/adelaide-moving-guides/moving-house-checklist-adelaide/', cta: 'Read the checklist' },
    ],
    faqs: [
      { question: 'Can you move a unit at the back of a Prospect unit group?', answer: 'Yes. Tell us how far it is from the street to your door, and about any gates, steps or narrow paths on the way, so the time allowed covers the carry.' },
      { question: 'Where should the truck stop on Prospect Road?', answer: 'Check the posted signs outside your address for the day and time of the move and tell us what they say. If the truck cannot stop outside, tell us where the nearest side-street space is.' },
      { question: 'Do you pack before a Prospect move?', answer: 'Yes. Packing is quoted separately from the move. Tell us which rooms or items you want packed and anything fragile.' },
      { question: 'Which suburbs are next to Prospect?', answer: 'Its neighbours include Medindie, Medindie Gardens, Nailsworth, Kilburn, Blair Athol, Enfield, Regency Park, Fitzroy, Ovingham, Thorngate, Dudley Park and Devon Park. Medindie has its own ZQ Removals page.' },
      { question: 'Do you move between Prospect, Medindie and Walkerville?', answer: 'Yes. Each has its own page. Send the access notes for both addresses and we will discuss the crew size.' },
    ],
  },
  // Gawler facts used: Gawler SA 5118 sits at the northern edge of the Adelaide metropolitan area and is a gateway to the
  // Barossa; Murray Street is the main street; the older town has historic stone buildings. No distances are claimed.
  'gawler': {
    h1: 'Gawler removalists: heritage homes, estates and northern moves',
    lead: 'Moving in or out of Gawler, SA 5118? ZQ Removals moves houses, units and furniture in Gawler and across the northern suburbs. Send both addresses, the inventory and any access limits, and we will discuss the crew size and moving time.',
    points: ['Older character homes and newer estates', movingRates.policyCompact, 'Access and parking reviewed before booking'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Your Gawler move',
        heading: 'Moving house or furniture in Gawler',
        intro: 'Gawler mixes older streets with newer housing, so the property type decides the plan.',
        paragraphs: [
          'Gawler sits at the northern edge of metropolitan Adelaide, and its homes range from older stone cottages and villas near the town centre to newer family homes in estates around it. Tell us which kind of property you are moving from and to, because they need different loading plans.',
          'List furniture room by room, including shed, garage and outdoor items, and send photos of larger pieces and the path to the truck.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Access matters',
        heading: 'Older streets, steps and parking in Gawler',
        intro: 'Access around the town centre can be tighter than in a newer estate.',
        paragraphs: [
          'Around the older parts of town, check front steps, narrow side access and the width of doorways and hallways in older stone homes. Measure the tightest doorway on the carry path and compare it with your largest wardrobe, sofa or table.',
          'If the move is near Murray Street or another busy street, check the posted parking and loading restrictions for the day and time, and tell us the distance from the nearest place the truck can stop to the front door.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Character homes',
        heading: 'Moving out of an older Gawler home',
        intro: 'Older homes need more planning at the doorways than at the truck.',
        paragraphs: [
          'Heritage-style homes often have timber floors, internal steps and decorative features along the carry path. Tell us about floors, door frames and anything fragile at the entry, so protection can be planned before moving day.',
          'Note heavy timber furniture, antiques and any piano separately, because they change the crew size and the handling time. For a newer estate home, the questions are usually garage contents, outdoor items and whether the truck can reach the driveway.',
          'Gawler is in the Town of Gawler council area. If your address is near Pioneer Park, the Gawler River or Gawler Central Station, tell us where the truck can stop, because streets near the station and the river can limit parking.',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Gawler',
        heading: 'Moving services available in Gawler',
        intro: 'Choose the service that matches your move, then send both addresses.',
        paragraphs: [
          'ZQ Removals can quote house and unit moves, furniture-only moves, packing help and interstate removals for Gawler addresses. Published local rates: ' + movingRates.summary + ' Interstate moves need a route-specific quote.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Nearby suburbs',
        heading: 'Gawler and the northern suburbs around it',
        intro: 'Moves between these suburbs share the same northern corridor.',
        paragraphs: [
          'Gawler sits north of Munno Para, Elizabeth, Andrews Farm and Salisbury, and each has its own page with local access notes. Use the nearby suburb cards below when your other address is in one of them.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Moves from the north',
        heading: 'Moving to or from Gawler',
        intro: 'Gawler is on the northern fringe, so the drive is part of the job.',
        paragraphs: [
          'Moves between Gawler and the closer northern suburbs are a mix of driving and loading. Moves to the city, the coast or the southern suburbs involve a longer drive.',
          'ZQ Removals is based in Andrews Farm, in the same northern corridor. For a move to another state, ask about interstate removals and start planning early.',
          'Moving interstate from Gawler needs a route-specific quote. Send the destination suburb, your preferred dates, a list of what is going and the access at both ends.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Before you book',
        heading: 'What you can check about ZQ Removals first',
        intro: 'Ratings and business details are listed so you can verify them before you request a quote.',
        paragraphs: [
          'ZQ Removals is rated {{google.rating}} from {{google.reviewCount}} Google reviews across all jobs, not only Gawler. You can read them on the ZQ Removals Google Business Profile before you request a quote.',
          'ZQ Removals Adelaide trades under ABN 97 954 095 119. Ask about current cover details, building requirements and move protection before booking.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Andrews Farm', copy: 'ZQ Removals is based in Andrews Farm, in the same northern corridor as Gawler.', href: '/removalists-andrews-farm/', cta: 'View Andrews Farm removalists' },
      { title: 'Removalists Munno Para', copy: 'Estate homes and newer builds in Munno Para.', href: '/removalists-munno-para/', cta: 'View Munno Para removalists' },
      { title: 'Removalists Elizabeth', copy: 'Family-home access and staging in Elizabeth.', href: '/removalists-elizabeth/', cta: 'View Elizabeth removalists' },
      { title: 'Removalists Salisbury', copy: 'Houses, townhouses and units around John Street and Parabanks.', href: '/removalists-salisbury/', cta: 'View Salisbury removalists' },
      { eyebrow: 'Service area', title: 'Northern Adelaide removalists', copy: 'The northern suburbs hub covers the wider service area.', href: '/removalists-northern-adelaide/', cta: 'Northern Adelaide hub' },
      { eyebrow: 'Moving service', title: 'Packing help', copy: 'Fragile items, glassware and antiques can be packed before the move.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Moving service', title: 'Interstate removals', copy: 'Moving from Gawler to another state? Check what to send first.', href: '/interstate-removals-adelaide/', cta: 'Interstate moving information' },
    ],
    faqs: [
      { question: 'What affects the price of a Gawler move?', answer: 'Gawler moves are charged by time on site, so the total depends on the volume of items, access, stairs, carry distance and the drive from your other address. ZQ Removals gives a transparent-rate quote using its published rates. ' + movingRates.summary },
      { question: 'Do you offer removalists in Gawler?', answer: 'Yes. ZQ Removals moves homes, units and furniture in Gawler and across the northern suburbs.' },
      { question: 'Can you move furniture out of an older stone home in Gawler?', answer: 'Yes. Tell us about steps, narrow doorways, timber floors and heavy or antique pieces when you request a quote, so protection and crew size can be planned.' },
      { question: 'Can you move a piano or antique furniture in Gawler?', answer: 'Antique and heavy timber pieces can be planned for when they are disclosed before booking. Piano moves are assessed case by case: send the piano type, the steps at both addresses and photos, and the team confirms whether the move can be accepted before the day.' },
      { question: 'Do you move homes from Gawler to Adelaide or interstate?', answer: 'Yes. Send both addresses and the inventory. Interstate pricing is route-specific.' },
      { question: 'Is a 2-man or 3-man crew better for a Gawler house move?', answer: 'For a Gawler move, crew size depends on the property. An older home with steps and narrow doorways can need a different plan from a newer estate house. Send the inventory and access notes and we will discuss whether 2 men or 3 men suits the move.' },
    ],
  },
  // Mount Barker facts used: Mount Barker SA 5251 is a large Adelaide Hills town with a lot of newer housing, reached from
  // Adelaide by the South Eastern Freeway; the terrain is hilly. No distances, travel times or council rules are claimed.
  'mount-barker': {
    h1: 'Mount Barker removalists: Adelaide Hills house and furniture moves',
    lead: 'Moving in or out of Mount Barker, SA 5251? ZQ Removals moves houses, units and furniture between Mount Barker, the Adelaide Hills and metropolitan Adelaide. Send both addresses, the inventory and any access limits, and we will discuss the crew size and moving time.',
    points: ['Hills and metro Adelaide moves', movingRates.policyCompact, 'Sloping driveways and access reviewed before booking'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Your Mount Barker move',
        heading: 'Moving house or furniture in Mount Barker',
        intro: 'Mount Barker is a growing Hills town, with a lot of newer housing alongside older streets.',
        paragraphs: [
          'Many Mount Barker moves are family homes in newer estates, with a double garage, a driveway and outdoor items to list. Others are older homes closer to the town centre, where access can be tighter.',
          'List furniture room by room, including garage, shed and outdoor items, and send photos of larger pieces and the path to the truck. If you are moving to or from metropolitan Adelaide, say which suburb, so both addresses can be planned together.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Access matters',
        heading: 'Slopes, driveways and wet weather in the Hills',
        intro: 'Hills properties often have more slope than a typical metro block.',
        paragraphs: [
          'Check whether the driveway is steep, long or gravel, and whether the truck can reach the garage or the front door. A sloping drive, a long carry from the street or steps down to the entry all add to the time on site, so tell us before the move.',
          'Wet conditions can make sloping driveways and paths slippery. Clear the carry path, keep pets away from the loading area and ask whether the date and time suit the weather forecast.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Bigger blocks',
        heading: 'Sheds, outbuildings and outdoor items',
        intro: 'Hills blocks tend to come with more to move outside the house.',
        paragraphs: [
          'A move from a larger block can include a shed or workshop, garden equipment, firewood, outdoor settings and a trailer or boat stored on site. List these separately, because bulky and awkward items change the crew size and the loading order.',
          'If a water tank, play equipment or large outdoor structure is part of the sale or the move, say so in the brief so the time allowed is realistic. Anything that needs dismantling should be flagged early.',
          'Mount Barker is in the District Council of Mount Barker area. If your address is on a slope near Mount Barker Summit, or close to Gawler Street or Keith Stephenson Park, tell us where the truck can stop and how far the carry is, because hillside and town-centre streets can limit parking.',
        ],
      },
      {
        module: 'local-service-summary',
        eyebrow: 'Services in Mount Barker',
        heading: 'Moving services available in Mount Barker',
        intro: 'Choose the service that matches your move, then send both addresses.',
        paragraphs: [
          'ZQ Removals can quote house and unit moves, furniture-only moves, packing help and interstate removals for Mount Barker addresses. Published local rates: ' + movingRates.summary + ' Interstate moves need a route-specific quote.',
        ],
      },
      {
        module: 'nearby-suburbs',
        eyebrow: 'Nearby suburbs',
        heading: 'Mount Barker and the Adelaide Hills around it',
        intro: 'Moves between Hills suburbs have their own access notes.',
        paragraphs: [
          'Bridgewater, Blackwood, Belair and Mitcham each have their own page with local access notes, and the Adelaide Hills page covers the wider service area. Use the nearby suburb cards below when your other address is in one of them.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Hills and metro routes',
        heading: 'Moving to or from Mount Barker',
        intro: 'Mount Barker moves include a drive between the Hills and the metro address.',
        paragraphs: [
          'Adelaide is reached from Mount Barker by the South Eastern Freeway, so a move to or from the metro area includes a drive in addition to the loading and unloading.',
          'For moves within the Hills, see the nearby suburb pages below. For a move to another state, ask about interstate removals and start planning early.',
        ],
      },
      {
        module: 'trust',
        eyebrow: 'Before you book',
        heading: 'What you can check about ZQ Removals first',
        intro: 'Ratings and business details are listed so you can verify them before you request a quote.',
        paragraphs: [
          'ZQ Removals is rated {{google.rating}} from {{google.reviewCount}} Google reviews across all jobs, not only Mount Barker. You can read them on the ZQ Removals Google Business Profile before you request a quote.',
          'ZQ Removals Adelaide trades under ABN 97 954 095 119. Ask about current cover details, building requirements and move protection before booking.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Mitcham', copy: 'Premium home and driveway planning in Mitcham.', href: '/removalists-mitcham/', cta: 'View Mitcham removalists' },
      { eyebrow: 'Service area', title: 'Adelaide Hills removalists', copy: 'The Adelaide Hills page covers the wider Hills service area.', href: '/removalists-adelaide-hills/', cta: 'Adelaide Hills removalists' },
      { eyebrow: 'Moving service', title: 'Packing help', copy: 'Fragile items, glassware and kitchen contents can be packed before the move.', href: '/packing-services-adelaide/', cta: 'Packing services' },
      { eyebrow: 'Moving service', title: 'Interstate removals', copy: 'Moving from Mount Barker to another state? Check what to send first.', href: '/interstate-removals-adelaide/', cta: 'Interstate moving information' },
    ],
    faqs: [
      { question: 'What affects the price of a Mount Barker move?', answer: 'Mount Barker moves are charged by time on site, so the total depends on the volume of items, driveway access, carry distance and the drive between the Hills and your other address. ZQ Removals gives a transparent-rate quote using its published rates. ' + movingRates.summary },
      { question: 'Do you offer removalists in Mount Barker?', answer: 'Yes. ZQ Removals moves homes, units and furniture in Mount Barker and across the Adelaide Hills and metropolitan Adelaide.' },
      { question: 'Can you move from a sloping or gravel driveway?', answer: 'Yes. Tell us about the slope, the surface and the carry distance when you request a quote, so the time allowed matches the access.' },
      { question: 'Can you move shed and outdoor items as well as the house?', answer: 'Yes. List shed contents, garden equipment, outdoor settings and any items that need dismantling in the brief, so the time allowed matches the work.' },
      { question: 'Do you move homes from Mount Barker to Adelaide or interstate?', answer: 'Yes. Send both addresses and the inventory. Interstate pricing is route-specific.' },
      { question: 'Is a 2-man or 3-man crew better for a Mount Barker house move?', answer: 'For a Mount Barker move, crew size depends on the slope, the carry distance and what is stored outside. Send the inventory and access notes and we will discuss whether 2 men or 3 men suits the move.' },
    ],
  },
  'hyde-park': {
    h1: 'Hyde Park removalists: local home and furniture moves',
    lead: 'Moving a house, unit or individual pieces of furniture in Hyde Park? Send both addresses and your inventory. For a unit, tell us about stairs, shared entries and any booked loading space so we can discuss crew size and moving time.',
    points: ['House, unit and furniture moves in Hyde Park', movingRates.policyCompact, 'Access and parking reviewed before booking'],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Your Hyde Park move',
        heading: 'Moving house or furniture in Hyde Park',
        intro: 'Tell us what is moving and how the truck can reach it.',
        paragraphs: [
          'For a house move, list beds, sofas, dining furniture, boxes and anything stored in sheds or garages. Measure narrow entries and mention pieces that may need dismantling, so the handling plan is agreed before moving day.',
          'For a unit or apartment move, check building rules, stairs, lift availability and where the truck can stop. Tell us if there is a long walk between the entrance and the loading point, because carry distance adds to moving time.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Access matters',
        heading: 'Parking and loading around Hyde Park',
        intro: 'Street conditions at both addresses affect how long the move takes.',
        paragraphs: [
          'If your pickup or delivery address is on or near King William Road, check the posted parking and loading restrictions for the day and time of your move. Where the truck cannot stop at the door, tell us the distance to the nearest legal spot.',
          'On side streets, check driveway width, overhanging trees and whether neighbours need notice. Photos of the entry, stairs and any tight turns help us allow the right time for large furniture.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Character homes',
        heading: 'Moving out of a Hyde Park villa or bungalow',
        intro: 'Older homes need more planning at the doorways than at the truck.',
        paragraphs: [
          'Many Hyde Park homes are character villas and bungalows with long central hallways, narrow front doors, return verandas and polished timber floors. Measure the front door, hallway and any turns into bedrooms, and compare them with your largest pieces before moving day. A sofa or wardrobe that came in through a back door may need to leave the same way.',
          'Tell us about timber floors, leadlight doors, fireplaces and ornate architraves along the carry path, so floor and door protection can be planned. Note antique furniture, heavy timber pieces and any piano separately, because they change the crew size and the handling time.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Moves in the inner south',
        heading: 'Moving to or from Hyde Park',
        intro: 'Most Hyde Park moves start or finish within a few kilometres.',
        paragraphs: [
          'Hyde Park sits in the City of Unley, between Unley, Unley Park and Malvern, with King William Road running through it. Short moves between these inner-south suburbs are mostly loading and unloading time rather than driving, so the access at each address matters more than the distance.',
          'If the truck needs to stand on the footpath or in a restricted zone, check with the City of Unley whether a permit applies before the moving date. For a move to another state, start planning earlier and ask about interstate removals when you request a quote.',
        ],
      },
    ],
    routeLinks: [
      { href: '/removalists-burnside/', label: 'Plan a Burnside move' },
    ],
    nearby: [
      { title: 'Removalists Unley Park', copy: 'Moving between Hyde Park and Unley Park? Include the access details for both addresses.', href: '/removalists-unley-park/', cta: 'View Unley Park removalists' },
      { title: 'Removalists Unley', copy: 'Unley moves along Unley Road have their own parking and building-access checks.', href: '/removalists-unley/', cta: 'View Unley removalists' },
      { title: 'Removalists Malvern', copy: 'A nearby inner-south suburb with villa and townhouse moves.', href: '/removalists-malvern/', cta: 'View Malvern removalists' },
      { title: 'Removalists Goodwood', copy: 'Planning a move that starts or ends in Goodwood? Check the local access notes.', href: '/removalists-goodwood/', cta: 'View Goodwood removalists' },
      { eyebrow: 'Moving service', title: 'Piano moving', copy: 'Moving a piano out of a Hyde Park home? Piano moves are assessed case by case, so check what to send first.', href: '/services/piano-movers-adelaide/', cta: 'Piano moving information' },
      { eyebrow: 'Moving service', title: 'Packing help', copy: 'Fragile glassware, artwork and antiques can be packed before the move.', href: '/packing-services-adelaide/', cta: 'Packing services' },
    ],
    faqs: [
      { question: 'Do you offer local removalists for Hyde Park?', answer: 'Yes. ZQ Removals is based in Andrews Farm and moves homes, units and furniture across metropolitan Adelaide, including Hyde Park.' },
      { question: 'Can you move furniture only, without a full house move?', answer: 'Yes. Send the item list, dimensions and access notes for the pieces that need moving, and ask about the crew size and time that suits a smaller job.' },
      { question: 'Do you move unit and apartment contents in Hyde Park?', answer: 'Yes. Include stairs, lift availability, building rules and the distance from the entrance to the truck so the moving time can be estimated realistically.' },
      { question: 'How do you protect floors and doorways in an older Hyde Park home?', answer: 'Tell us about timber floors, leadlight doors and narrow hallways when you request a quote, so floor and door protection can be allowed for. Measurements of the tightest doorway help confirm whether large pieces need dismantling.' },
      { question: 'Can you move a piano or antique furniture in Hyde Park?', answer: 'Antique and heavy timber pieces can be planned for when they are disclosed before booking. Piano moves are assessed case by case: send the piano type, any steps on the carry path and photos, and the team confirms whether the move can be accepted.' },
      { question: 'Is a 2-man or 3-man crew better for a Hyde Park house move?', answer: 'A 2-man crew suits smaller homes, units and furniture-only jobs. A 3-man crew can suit larger family homes or moves with heavy pieces and long carries. Send the inventory and access notes and we will discuss which fits.' },
    ],
  },
  'unley-park': {
    h1: 'Unley Park removalists: home, townhouse and furniture moves',
    lead: 'Moving in Unley Park? ZQ Removals handles house, townhouse and furniture moves in Unley Park and nearby inner-south suburbs. Include driveway and gate clearances, upstairs furniture and the distance from the truck to each entrance when asking for a quote.',
    points: ['Houses, townhouses and furniture', 'Packing help can be discussed before booking', movingRates.policyCompact],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Your Unley Park move',
        heading: 'Home and townhouse moves in Unley Park',
        intro: 'List the whole household, including the items that are easy to forget.',
        paragraphs: [
          'List furniture room by room, including garage, outdoor and storage items. Photos of larger pieces and the path to the truck help explain the work involved.',
          'For a premium home with mirrors, artwork, glass-top tables or timber furniture, note the fragile items early. Wrapping and packing take time, so ask about packing help before booking if you need it.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Access matters',
        heading: 'Streets, driveways and stairs in Unley Park',
        intro: 'Tighter residential streets make the access notes more important.',
        paragraphs: [
          'Check where a truck can legally stop, how long the driveway is and whether the street is narrow enough that parked cars limit access. If a townhouse has shared entrances or stairs, include them in the brief.',
          'Confirm any body-corporate or building requirements for loading times and lift bookings, and tell us if heavy items need to go up or down stairs.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Hyde Park', copy: 'Moving between Unley Park and Hyde Park? Include the access details for that address too.', href: '/removalists-hyde-park/', cta: 'View Hyde Park removalists' },
      { title: 'Removalists Unley', copy: 'Unley is a separate suburb with its own page, covering moves around Unley Road.', href: '/removalists-unley/', cta: 'View Unley removalists' },
      { title: 'Removalists Malvern', copy: 'Villa and townhouse moves in nearby Malvern.', href: '/removalists-malvern/', cta: 'View Malvern removalists' },
      { title: 'Removalists Mitcham', copy: 'Planning a move to or from Mitcham? Check the Mitcham page.', href: '/removalists-mitcham/', cta: 'View Mitcham removalists' },
    ],
    faqs: [
      { question: 'Is this page for Unley Park or Unley?', answer: 'This page covers Unley Park. Unley is a separate suburb with its own page, so use the Unley removalists page if your address is around Unley Road.' },
      { question: 'Do you offer local removalists for Unley Park?', answer: 'Yes. ZQ Removals is based in Andrews Farm and moves homes, townhouses and furniture across metropolitan Adelaide, including Unley Park.' },
      { question: 'Can you help pack fragile items before an Unley Park move?', answer: 'Packing help can be discussed before booking. List mirrors, artwork, glassware and delicate furniture in the brief so the time allowed matches the work.' },
    ],
  },
  // Toorak Gardens facts: postcode 5065, City of Burnside, bounded by Kensington Road (north), Portrush Road (east)
  // and Greenhill Road (south) per Wikipedia "Toorak Gardens, South Australia". No distances or council rules are claimed.
  'toorak-gardens': {
    h1: 'Toorak Gardens removalists: careful moves for eastern-suburbs homes',
    lead: 'Moving in Toorak Gardens, SA 5065? ZQ Removals handles house, unit and furniture moves in Toorak Gardens and the nearby eastern suburbs. Send both addresses, the inventory and any fragile or valuable pieces, and we will discuss the crew and moving time.',
    points: ['Houses, units and furniture in Toorak Gardens 5065', 'Wrapping and fragile items planned before the day', movingRates.policyCompact],
    sections: [
      {
        module: 'local-intro',
        eyebrow: 'Toorak Gardens, Adelaide, SA 5065',
        heading: 'Where Toorak Gardens sits, and why it matters for your move',
        intro: 'Toorak Gardens is a small suburb in the City of Burnside, not to be confused with Toorak in Melbourne.',
        paragraphs: [
          'Toorak Gardens is bounded by Kensington Road to the north, Portrush Road to the east and Greenhill Road to the south. Those three main roads carry heavy traffic, so ask which road each address is closest to and whether the truck will turn off onto a quieter side street to load.',
          'Give South Australian addresses with the 5065 postcode when you request a quote so the right suburb is booked.',
        ],
      },
      {
        module: 'logistics-access',
        eyebrow: 'Streets and driveways',
        heading: 'Side streets, gates and driveways inside the main roads',
        intro: 'The access at the door usually matters more than the route on the map.',
        paragraphs: [
          'Away from the boundary roads, the streets are residential. Check whether the driveway is wide enough for a truck, whether there is a gate or an automatic door to open, and whether parked cars narrow the street at the time of the move.',
          'If a property sits close to Kensington Road, Portrush Road or Greenhill Road, look at the posted parking and clearway signs for the day and time of the move. Tell us how far the nearest legal place to stop is from the front door.',
        ],
      },
      {
        module: 'local-insights',
        eyebrow: 'Houses, units and townhouses',
        heading: 'Planning for the mix of homes in Toorak Gardens',
        intro: 'A larger house, a unit and a townhouse each raise different questions.',
        paragraphs: [
          'For a larger house, list each living area, the garage and any garden shed separately, then walk the route from the furthest room to the truck and note every step and doorway. A long carry adds handling time, and a household can hold more than it looks from the street.',
          'For a unit or townhouse, ask the building or body corporate about lift bookings, loading areas and permitted move-in times, and pass the answers on. Count internal stairs and say whether the entrance is shared with neighbours.',
        ],
      },
      {
        module: 'local-route',
        eyebrow: 'Short moves in the east',
        heading: 'Moving to or from Toorak Gardens',
        intro: 'Many moves here start or finish in a neighbouring eastern suburb.',
        paragraphs: [
          'Toorak Gardens is close to Norwood and to other City of Burnside suburbs, so many jobs are short drives with most of the time spent loading and unloading. Send the access notes for both addresses and the day each property must be vacated or can be entered.',
          'If the move continues interstate or into storage first, say so in the brief so the stops are planned together.',
        ],
      },
    ],
    nearby: [
      { title: 'Removalists Norwood', copy: 'Moving between Toorak Gardens and Norwood? Include access notes for terraces and parking around The Parade.', href: '/removalists-norwood/', cta: 'View Norwood removalists' },
      { title: 'Removalists Burnside', copy: 'Another City of Burnside page covering heritage and larger-home moves.', href: '/removalists-burnside/', cta: 'View Burnside removalists' },
      { title: 'Removalists Kensington Gardens', copy: 'Family-home moves with garages and outdoor inventory in nearby Kensington Gardens.', href: '/removalists-kensington-gardens/', cta: 'View Kensington Gardens removalists' },
      { title: 'Removalists Linden Park', copy: 'Planning a move that starts or ends in Linden Park? Check the local access notes.', href: '/removalists-linden-park/', cta: 'View Linden Park removalists' },
      { eyebrow: 'Moving service', title: 'Packing help', copy: 'Mirrors, artwork and glassware can be packed before the move.', href: '/packing-services-adelaide/', cta: 'Packing services' },
    ],
    faqs: [
      { question: 'Is this page for Toorak Gardens in Adelaide or Toorak in Melbourne?', answer: 'This page covers Toorak Gardens, SA 5065, in the City of Burnside. Toorak in Melbourne is a different suburb, so give South Australian addresses with postcodes when you request a quote.' },
      { question: 'Do you offer local removalists for Toorak Gardens?', answer: 'Yes. ZQ Removals is based in Andrews Farm and moves homes, units and furniture across metropolitan Adelaide, including Toorak Gardens.' },
      { question: 'Can you move mirrors, artwork and glass furniture?', answer: 'Yes, when they are disclosed before booking. Send photos and approximate dimensions so wrapping and handling time can be allowed for, and ask about packing help for fragile items.' },
      { question: 'What should I check about parking near the main roads?', answer: 'If an address is close to Kensington Road, Portrush Road or Greenhill Road, check the posted parking and clearway signs for the day and time of the move, and tell us the distance from the nearest legal stop to the door.' },
    ],
  },
};

// Per-suburb planning sections for the priority suburb landing pages. Every paragraph is general move-planning
// guidance built from the suburb descriptors already held in this file. Nothing here is a customer claim, a
// completed-job claim, a travel time or a council rule. Each entry must stay materially different from the others.
const suburbMoveBriefs = {
  'malvern': {
    eyebrow: 'Malvern, Adelaide, SA 5061',
    heading: 'Villa and townhouse moves in Malvern, SA',
    intro: 'Planning notes for a Malvern removal before the crew size and moving time are discussed.',
    paragraphs: [
      'This page is about Malvern in Adelaide\'s inner south, postcode 5061, which sits beside Hyde Park, Unley Park and Unley. Malvern in Melbourne, Victoria is a different suburb, so give South Australian addresses with postcodes in your quote request.',
      'A villa and a townhouse raise different questions. For a villa, measure the front door and the hallway and list what is stored in a shed or garage. For a townhouse, count the stairs, check whether the entrance is shared and work out how far the truck will be from the door.',
      'In the brief, name the property type at both ends, the heaviest pieces, anything that needs dismantling and the day the keys change hands. A move between neighbouring suburbs is mostly handling time, so those details matter more than the distance.',
    ],
  },
  'medindie': {
    eyebrow: 'Larger homes',
    heading: 'Planning the carry path in a Medindie home',
    intro: 'Premium and larger homes need a clear walk-through before the quote, not after.',
    paragraphs: [
      'Medindie sits just north of North Adelaide and the Parklands, and moves here are often larger-home moves with several living areas, a garage and outdoor furniture. List each room and any outbuilding separately, because a household that looks modest from the street can hold a lot.',
      'Walk the route from the furthest room to the spot where the truck can stand, and note every step, turn and doorway on the way. A long carry through a big house adds time. Mention pieces such as artwork, mirrors or a large dining table that need wrapping or dismantling.',
      'If you are sorting a big household as part of a downsize, say which items are going, which are staying and whether any are headed for storage, so the sorting is not left to moving day. Polished floors, stair rails and door frames along the route are worth a mention so protection can be planned.',
    ],
  },
  'toorak-gardens': {
    eyebrow: 'Careful handling',
    heading: 'Protecting fragile and valuable pieces in Toorak Gardens',
    intro: 'In premium moves the contents often decide the plan more than the distance does.',
    paragraphs: [
      'Take photos of valuable or delicate pieces such as mirrors, artwork, glass-top tables, display cabinets and timber furniture, and send approximate dimensions with them. That lets wrapping and handling time be allowed for in the estimate rather than discovered on the day.',
      'Eastern-suburb access varies from a wide driveway to a narrow street with little room to stop. Tell us where a truck can stand, whether the entry has steps or a gate, and whether any piece must be turned or tilted to clear a doorway.',
      'For an apartment or unit, ask the building about lift bookings and loading rules early and pass the answers on. Say which items you want boxed and which should travel unpacked; packing help can be discussed before booking.',
    ],
  },
  'brighton': {
    eyebrow: 'Coastal access',
    heading: 'Brighton homes and apartments near the coast',
    intro: 'Parking, buildings and weather are the three things to settle before a Brighton move.',
    paragraphs: [
      'Brighton is in the City of Holdfast Bay, so the first question for any address is where the truck can stop. Near Jetty Road Brighton and the streets close to the beach, find the nearest place the truck can legally stand and measure the walk from there to the door. If the move is on a weekend, mention it in the brief.',
      'For a Brighton apartment, ask the building about lift bookings, loading areas and move-in times, and send us what you learn. For a family home, list the garage, the shed and the outdoor furniture, which often make up a large part of the load.',
      'Coastal moves also depend on the weather. If rain or wind is forecast, tell us about upholstered furniture and mattresses so that covering and wrapping can be planned for the day.',
    ],
  },
  'kensington-gardens': {
    eyebrow: 'Family homes',
    heading: 'Counting the inventory of a Kensington Gardens family home',
    intro: 'Family-home moves go smoothly when the whole household is listed once, room by room.',
    paragraphs: [
      'Kensington Gardens is in the City of Burnside, and a typical enquiry here is a family home with several bedrooms, living and dining areas and a garage or shed behind. Count beds, wardrobes, desks, sofas, appliances and boxed items, then add the garage and garden so the crew size is discussed against a realistic inventory.',
      'Children\'s furniture and outdoor items are easy to overlook until moving day. Bunk beds, trampolines, bikes and play equipment may need taking apart, so decide who will dismantle each one and say so in the brief.',
      'Decide early whether you will pack the boxes yourself. Boxes stacked by room near the door load quickly, while loose items add handling time. Give us the day you must be out of the old home and the day you can get into the new one, so the schedule suits both ends.',
    ],
  },
  'hyde-park': {
    eyebrow: 'Loading order',
    heading: 'Getting the load order right at a compact Hyde Park address',
    intro: 'Where streets are compact, what leaves the house first makes a real difference.',
    paragraphs: [
      'Keep one doorway and the path to the truck clear before the crew arrives, and ask whoever is at home to stay out of the hallway. Label each box with its destination room so unloading follows the same order as loading.',
      'Large furniture usually goes first and boxes fill the gaps, so tell us early about any piece that cannot be moved in one go. Set aside keys, documents, medication and valuables to carry yourself rather than putting them on the truck.',
      'If premium furniture or artwork is involved, group it in one room and mark it clearly. The crew can then wrap and load those pieces together instead of finding them throughout the house.',
    ],
  },
  'unley-park': {
    eyebrow: 'Final week',
    heading: 'The final week before an Unley Park move',
    intro: 'Most delays on the day trace back to something that could have been settled a week earlier.',
    paragraphs: [
      'A week out, confirm any body-corporate or building approvals, confirm lift bookings if there is a lift, and tell neighbours that a truck will be on the street. Re-measure the largest piece of furniture against the narrowest doorway on its route.',
      'Two or three days before, finish packing everything that will not be used again, take heavy contents out of drawers and wardrobes, and put mirrors and artwork where the crew can find them. Disconnect appliances and empty the fridge and freezer.',
      'On the morning, leave the driveway clear, keep pets away from open doors and be ready to walk the crew through the rooms. A short walk-through tells them what is going and what is staying, which saves time that would otherwise be charged by the half hour.',
    ],
  },
  'port-adelaide': {
    eyebrow: 'Two-address planning',
    heading: 'Connecting a Port Adelaide move with Pennington',
    intro: 'Plan loading access separately at each end of the route. Check council parking and driveway rules individually for both addresses.',
    paragraphs: [
      'For a Pennington pickup or delivery, use the Pennington page in the nearby-suburb links below to prepare your house, unit or apartment access notes. Send the legal loading location, carry distance, steps and furniture list for both properties; do not assume the same truck access at the two addresses.',
      'Around Port Adelaide River, Fisherman\'s Wharf, the National Railway Museum and Port Canal, streets mix converted warehouses, apartments, townhouses and older cottages. Check whether the entrance opens onto a main road, a shared courtyard or a rear lane, and share a quick photo of any tight turn before the crew is scheduled.',
      'On unit or multi-level bookings, confirm loading-bay height limits, lift reservation times and key-collection steps ahead of move day. Listing heavy items such as fridges, washing machines and flat-pack wardrobes separately helps the quote reflect the actual handling work required.',
    ],
  },
  'stepney': {
    eyebrow: 'Inner-east access',
    heading: 'Narrow streets and mixed housing in Stepney',
    intro: 'Stepney sits between the city fringe and Norwood, where short distances often hide tight loading conditions.',
    paragraphs: [
      'Stepney moves commonly involve heritage cottages, rear-lane extensions, modern townhouses and small commercial-adjacent units. Measure narrow front halls, verandah steps and internal turns before moving day so bulky sofas, bed bases and dining tables are accounted for early.',
      'Because kerbside parking fills quickly near main arterial corners and busy side streets, identify the closest legal spot where a truck can stand without obstructing driveways or cycle lanes. Note the carry distance in metres or paces from that space to your main door.',
      'When relocating between Stepney and nearby inner-east suburbs, packing small items into sealed, room-labelled cartons makes loading faster and leaves space to wrap glass cabinets, mirrors and polished timber pieces properly.',
    ],
  },
  'goodwood': {
    eyebrow: 'Inner-south corridors',
    heading: 'Coordinating shared lanes and older homes in Goodwood',
    intro: 'Goodwood combines character villas, subdivided units and busy tram-corridor streets.',
    paragraphs: [
      'A Goodwood move often balances narrow front paths, street-tree overhangs and shared rear driveways serving two or more dwellings. Tell us whether the truck can pull inside without blocking neighbours, and confirm any gate latch or intercom code before arrival.',
      'Many older properties in Goodwood feature high-ceilinged rooms alongside narrower doorways and stepped porches. Measuring large lounges, upright cabinets and wide fridges against the narrowest doorway on the route reduces surprises during loading.',
      'If a unit complex or townhouse sits close to Goodwood Road or the tram line, flag peak-hour restrictions or timed kerb zones in your brief so the crew arrival and unloading sequence suit the street.',
    ],
  },
  'allenby-gardens': {
    eyebrow: 'Inner-west planning',
    heading: 'Preparing a smooth Allenby Gardens house or unit move',
    intro: 'Clear driveway, side-gate and inventory details keep inner-west move quotes realistic.',
    paragraphs: [
      'Allenby Gardens features a mix of detached character homes, newer infill townhouses and low-rise units. Start your brief by noting whether the loading point is a private driveway, a kerbside bay or a shared complex path, and flag any low branches or narrow carports.',
      'Sheds, verandahs and back patios often hold more volume than expected. Walk through outdoor furniture, garden shelving, bikes and bulky laundry items when writing your list so the right truck capacity and crew size are discussed upfront.',
      'Label every box by destination room and keep tools, remotes and fasteners from dismantled beds in one sealed bag. Clear pathways inside the house let heavy pieces move out in one safe pass.',
    ],
  },
  'woodcroft': {
    eyebrow: 'Southern family homes',
    heading: 'Mapping full-house and garage loads in Woodcroft',
    intro: 'Larger southern-suburbs properties reward separating house rooms from shed and outdoor gear.',
    paragraphs: [
      'Woodcroft moves frequently involve three- and four-bedroom homes with double garages, sheds and outdoor entertaining areas. Count bedroom suites, living furniture, whitegoods and stacked cartons room by room before adding workshop benches, lawn gear and patio settings.',
      'Sloping driveways and curved court entries are common in pockets of Woodcroft. Mention whether the truck can park level near the garage door or must stop out on the street, and note any retaining-wall steps leading down to the front entry.',
      'Where a family move includes a storage drop or a split handover between settlement dates, separate the items going into storage from everyday essentials so they can be loaded in the right sequence.',
    ],
  },
  'campbelltown': {
    eyebrow: 'Eastern corridor logistics',
    heading: 'Planning family and unit moves across Campbelltown',
    intro: 'Campbelltown sits in the City of Campbelltown, bordered by Lochiel Park and the River Torrens Linear Park.',
    paragraphs: [
      'Residential streets around Campbelltown Memorial Oval, Lochiel Park and the River Torrens Linear Park range from established family blocks to newer two-storey townhouses. Identify whether the upstairs rooms hold beds, desks or modular lounges that require tight stair turns.',
      'When quoting a Campbelltown house move, list heavy garage items, outdoor BBQs, pot plants and flat-pack wardrobes alongside indoor furniture. Detailing what you plan to dismantle yourself versus what needs crew assistance makes the scope straightforward.',
      'Provide parking notes for both the pickup and delivery properties, including any steep driveway aprons or visitor-bay rules in subdivided developments, so loading equipment and trolley routes are ready on arrival.',
    ],
  },
  'west-lakes': {
    eyebrow: 'Lakeside access',
    heading: 'Handling townhouses, apartments and homes in West Lakes',
    intro: 'West Lakes sits in the City of Charles Sturt around Westfield West Lakes, West Lakes Golf Club and the Football Park Precinct.',
    paragraphs: [
      'Properties near Westfield West Lakes, West Lakes Golf Club and the Football Park Precinct span waterfront townhouses, strata apartments and larger suburban homes. Each property type calls for different access checks, especially around underground car parks and basement height clearances.',
      'If your building has a service lift, swipe-card foyer or booked loading slot, share the permitted hours and lift dimensions early. For townhouses overlooking the lake, check pedestrian-only frontage paths and measure the walk from the rear garage or legal street bay.',
      'Coastal breezes and humidity can affect exposed mattresses and fabric lounges during loading. Flag delicate upholstery and glass-panel tables in your enquiry so suitable wrapping and trolley movement are planned.',
    ],
  },
  'mitcham': {
    eyebrow: 'Foothills access',
    heading: 'Accounting for slopes and larger homes in Mitcham',
    intro: 'Mitcham sits in the City of Mitcham near Mitcham Shopping Centre, Mitcham Reserve, Brownhill Creek and Carrick Hill.',
    paragraphs: [
      'Around Mitcham Shopping Centre, Mitcham Reserve, Brownhill Creek and Carrick Hill, homes often occupy sloped blocks with long driveways, stepped garden paths and mature trees. Tell us whether a truck can safely turn on site or should load from the kerb.',
      'Larger foothill homes frequently hold dining extensions, heavy timber bookcases, piano-sized cabinets and multi-bay shed contents. Supplying approximate dimensions and photos of steep stairs or narrow side gates helps avoid day-of bottlenecks.',
      'During warmer or busier school-holiday weeks, clarify any narrow-street parking considerations with neighbours ahead of move day so there is clear space for the truck to set up safely.',
    ],
  },
  'unley': {
    eyebrow: 'City of Unley moves',
    heading: 'Moving villas, units and townhouses around Unley Road',
    intro: 'Unley sits in the City of Unley around Unley Road, King William Road, Unley Oval and Orphanage Park.',
    paragraphs: [
      'Streets feeding off Unley Road, King William Road, Unley Oval and Orphanage Park hold character villas, boutique apartments and modern infill townhouses. Timed kerbside zones and tight side setbacks mean knowing where the truck can legally wait is essential.',
      'For older villas, double-check front porch steps, ornate hallway arches and wide freestanding wardrobes. For boutique apartments, confirm whether there is a dedicated lift booking procedure or body-corporate floor protection rule.',
      'Grouping boxed belongings near the clearest exit room and separating fragile glassware or framed art speeds up the load while keeping hallway access unobstructed.',
    ],
  },
  'magill': {
    eyebrow: 'Eastern-foothills corridor',
    heading: 'Inventory and driveway checks for Magill moves',
    intro: 'Magill spans the City of Campbelltown and City of Burnside near UniSA Magill Campus, Penfolds Grange Winery and Morialta Conservation Park.',
    paragraphs: [
      'Homes near UniSA Magill Campus, Penfolds Grange Winery and Morialta Conservation Park cover everything from student share-units to multi-level family residences. Let us know whether the job is a smaller partial load or a full household relocation.',
      'Closer to the foothills, steeper driveways, split-level floor plans and long front paths can slow down heavy furniture carries. Mention external steps, carport clearance heights and whether fridges or washing machines sit down a rear staircase.',
      'When two generations share a household or part of the load is heading to a different drop-off, tag items by destination ahead of arrival so unloading stays organised at each address.',
    ],
  },
  'norwood': {
    eyebrow: 'City of Norwood Payneham & St Peters',
    heading: 'Terrace, apartment and townhouse logistics in Norwood',
    intro: 'Norwood sits around The Parade, Osmond Terrace, Norwood Town Hall and Norwood Oval.',
    paragraphs: [
      'Moving near The Parade, Osmond Terrace, Norwood Town Hall and Norwood Oval often means working around busy shopping strips, timed clearways and narrow heritage side streets. Confirm the exact access lane or loading zone for the day and time of your move.',
      'Victorian terraces and modern walk-up apartments require different preparation. Note spiral or steep staircases, low balcony overhangs and shared internal corridors, and measure large couches or queen mattresses before they are wrapped.',
      'Where furniture is moving out of a courtyard home or rear studio, share clear photos of the gate opening and turning corner so the crew knows what trolleys and dismantling tools to bring.',
    ],
  },
  'burnside': {
    eyebrow: 'City of Burnside moves',
    heading: 'Heritage doorways and hillside access in Burnside',
    intro: 'Burnside features Burnside Village, Hazelwood Park, Tusmore Park and Waterfall Gully.',
    paragraphs: [
      'Across Burnside Village, Hazelwood Park, Tusmore Park and Waterfall Gully, properties range from established heritage residences to renovated hillside family homes. Longer garden paths, stone steps and steep garage aprons can all influence loading time.',
      'Before moving day, review heavy timber sideboards, antique cabinets, large outdoor settings and garden equipment separately from standard bedroom furniture. Confirm which wardrobes or dining tables can be safely dismantled prior to arrival.',
      'Send street-parking notes and photos of any sharp driveway bend or overhanging tree canopy. Early access clarity helps match crew size and truck positioning to the property rather than relying on assumptions.',
    ],
  },
  'marion': {
    eyebrow: 'City of Marion moves',
    heading: 'Coordinating family homes and townhouses in Marion',
    intro: 'Marion surrounds Westfield Marion, Marion Cultural Centre, SA Aquatic and Leisure Centre and the Sturt River.',
    paragraphs: [
      'Residential moves near Westfield Marion, Marion Cultural Centre, SA Aquatic and Leisure Centre and the Sturt River span spacious brick family homes, subdivided courtyard villas and newer apartment builds. Name both property types so the quote accounts for stairs, shared lanes or garage volume.',
      'Check busy arterial timing around major retail zones if your pickup or delivery sits near main feeder roads. Reserving driveway space for the truck cuts carry distance and protects furniture during hot or wet weather.',
      'If you are relocating out of a rental or juggling settlement handover times on the same day, keep essential documents, keys and overnight bags with you in your own vehicle.',
    ],
  },
  'adelaide-cbd': {
    eyebrow: 'City of Adelaide moves',
    heading: 'Service lifts, loading docks and tower rules in Adelaide CBD',
    intro: 'Adelaide CBD encompasses Rundle Mall, Adelaide Oval, Central Market, Victoria Square and the River Torrens precinct.',
    paragraphs: [
      'Apartments and residences around Rundle Mall, Adelaide Oval, Central Market, Victoria Square and the River Torrens almost always depend on building management approvals. Request service-lift reservations, protective blanket rules, dock height clearances and permitted move hours as soon as your date is known.',
      'Inner-city kerbside loading zones carry strict time limits and clearway windows. Share the building\'s loading bay entry street, intercom instructions and swipe-key pickup point so the truck does not circle the block wasting billable time.',
      'Consolidating small items into uniform, taped boxes reduces lift trips dramatically. Keep laptops, passports, parking passes and fragile personal items separate from the main load.',
    ],
  },
  'glenelg': {
    eyebrow: 'Coastal Holdfast Bay moves',
    heading: 'Beachside apartment and home access in Glenelg',
    intro: 'Glenelg sits in the City of Holdfast Bay around Jetty Road, Glenelg Beach, Moseley Square and Holdfast Marina.',
    paragraphs: [
      'Moving near Jetty Road, Glenelg Beach, Moseley Square and Holdfast Marina brings weekend foot traffic, seasonal beach parking pressure and busy tram corridors. Morning starts and weekday slots often offer easier kerbside access where your schedule allows.',
      'For high-rise and mid-rise complexes, check whether the lift opens onto a loading dock or underground car park, and verify roof height clearance before the truck approaches. Mention any long foyer walk between the bay and your apartment door.',
      'For coastal family homes, list shed items, surfboards, bikes and outdoor furniture separately so nothing is missed from the inventory. On windy or damp days, keep upholstered lounges indoors until they are wrapped and ready to load.',
    ],
  },
  // Pennington facts: ABS 2021 Census QuickStats (SAL41136) and Wikipedia "Pennington, South Australia"
  // (council, bordering suburbs, light industrial pocket). See docs/seo/pennington-sources.md.
  'pennington': {
    eyebrow: 'Pennington housing and access',
    heading: 'What the Census says about moving in Pennington',
    intro: 'Pennington is in the City of Charles Sturt and borders Ottoway, Rosewater, Athol Park, Cheltenham, St Clair and Woodville North.',
    paragraphs: [
      'Most Pennington streets are residential, with a light industrial pocket to the south. Tell us which street each address is on and where a truck can stop, because loading distance changes the time more than the suburb does.',
      'At the 2021 Census, 70.2% of occupied dwellings in Pennington were separate houses, 28.0% were semi-detached, row, terrace or townhouse dwellings and 0.9% were flats or apartments. Those figures describe the suburb as a whole, not your street, so list the details of your own two addresses in the quote brief: driveway width, side access, front steps, and any garage or shed contents.',
      'For a Pennington quote, say whether each property is a house, unit or apartment. Send photos of the carry path at both addresses, note loading restrictions and the distance from legal parking to the entrance, and list stairs, landings and narrow turns. Include the furniture and box inventory, requested date and any lift or shared-driveway arrangements so the team can assess access before booking.',
      'The same census recorded 38.8% of occupied dwellings as rented. If you are leaving a rental, confirm the key-return and cleaning deadline before choosing a start time. Source: ABS 2021 Census QuickStats, Pennington.',
    ],
  },
  'queens-park': {
    eyebrow: 'Sydney pickup',
    heading: 'Preparing the Queens Park pickup',
    intro: 'For an interstate move, the Sydney end decides a good share of the loading time.',
    paragraphs: [
      'Queens Park is in the Waverley Council area of Sydney, close to Centennial Park. Many properties nearby are Victorian terraces, semi-detached homes and low-rise apartments, so check the width of the front door and hallway and count every internal and external step.',
      'Streets in this part of Sydney can be narrow and tree-lined, with timed parking. Look at the posted restrictions for the day and time of the pickup and tell us how far the nearest place to stop is from your door.',
      'Send the Adelaide delivery address at the same time, with its own access notes, because an interstate job is planned across both ends. Say which furniture needs dismantling, whether anything goes to storage first and how flexible your dates are, then confirm timing and charges with ZQ Removals before booking.',
    ],
  },
};

const suburbHeroOverrides = {
  brighton: {
    lead: 'For a Brighton unit move, check whether the entrance is reached from the street or through a shared driveway. Tell us where the truck can legally stop and whether the route to the unit includes steps.',
    supporting: ['If a long sofa will need to turn from the shared entry into a corridor, measure the turn and send a photo with the furniture list.'],
  },
  'allenby-gardens': {
    lead: 'For an Allenby Gardens move, note whether the truck can load from the driveway or needs to stop on the street. Send the carry distance and any steps between the truck and the entrance at both addresses.',
    supporting: ['If a side gate gives better access to outdoor furniture, measure the opening and tell us what must come through it.'],
  },
  glenelg: {
    lead: 'Moving out of a Glenelg apartment near Jetty Road? Check whether the building has a loading bay and whether the lift needs to be booked separately.',
    supporting: ['Send the lift booking window and the distance from the nearest permitted truck space to the entrance with your furniture list.'],
  },
  burnside: {
    lead: 'For a heritage home in Burnside, measure the narrowest doorway and any tight hallway turns along the route out to the truck.',
    supporting: ['If a wardrobe or dining table came in flat-packed, tell us whether it can come apart again. Include a photo of the fittings with your quote request.'],
  },
  grange: {
    lead: 'For a Grange address, start with the street parking nearest the entrance. If that space is unavailable, measure the carry from the next legal stop so the quote reflects the longer walk.',
    supporting: ['For coastal frontage, tell us where a loaded trolley can turn from the footpath into the property. Leave loose outdoor items off that route.'],
  },
  'west-beach': {
    lead: 'For an airport-side West Beach move, send the pickup street and the entrance the crew should use. A side entrance may change where the truck parks and how items reach it.',
    supporting: ['Before packing, separate outdoor items that need cleaning or dismantling. Include their dimensions and their path to the truck in the inventory.'],
  },
  'st-peters': {
    lead: 'For a St Peters house move, list the large pieces early: measure cabinets, tables and sofas against the doorways they need to pass through.',
    supporting: ['Flag older finishes or tight internal turns that need protection, and tell us which pieces can be dismantled before collection.'],
  },
  'linden-park': {
    lead: 'A Linden Park quote should distinguish driveway slope from the walk to the front door. Send a driveway photo and note whether a truck can stop there on level ground.',
    supporting: ['If loading needs to happen from the street, measure the turning space at the gate and count any steps between the kerb and the entrance.'],
  },
  goodwood: {
    lead: 'For a Goodwood address with a shared driveway, tell us when the lane must remain open and where the truck can wait without blocking access.',
    supporting: ['If the road-side entrance and the address on your booking differ, send the actual access point and tell us who can open it.'],
  },
  woodcroft: {
    lead: 'For a Woodcroft family move, inventory the garage and shed separately from the house. Note tool benches, shelving and garden gear that need dismantling or a separate carry.',
    supporting: ['If a storage stop is part of the move, list it as a separate drop and identify which items need to be loaded last for that stop.'],
  },
  malvern: {
    title: 'Removalists in Malvern, Adelaide, SA 5061',
    lead: 'ZQ Removals moves villas, townhouses and furniture in Malvern, Adelaide, SA 5061, and the surrounding inner-south suburbs. Send both addresses and an inventory so we can discuss crew size and timing.',
    supporting: ['For a villa with side access, measure the gate opening. For a townhouse, list the upstairs items and flag any tight turns on the stair landing.'],
  },
};

// Suburbs with measured search impressions but no review proof on the page (GSC export 2026-11-06).
// Uses the build-time Google review tokens, so the figures always match site-src/data/google-reviews.json.
const SUBURB_REVIEW_PROOF_SLUGS = new Set(['hyde-park', 'unley-park', 'malvern']);

function renderSuburbReviewProof(slug) {
  if (!SUBURB_REVIEW_PROOF_SLUGS.has(slug)) return '';
  return renderTextSection({
    module: 'suburb-review-proof',
    eyebrow: 'Customer feedback',
    heading: 'What customers say about ZQ Removals',
    intro: 'Ratings cover all ZQ Removals jobs, not only this suburb.',
    paragraphs: [
      'ZQ Removals is rated {{google.rating}} from {{google.reviewCount}} Google reviews. You can read them on the ZQ Removals Google Business Profile before you request a quote.',
    ],
  });
}

const suburbClearanceContext = {
  'elizabeth': 'Before packing an Elizabeth garage, mark the tools and shelving that need to travel. For a <a href="/garage-clearance-adelaide/">garage clearance assessment</a>, photograph the remaining items and flag anything fixed to a wall. You can also review our <a href="/house-clearance-northern-suburbs-adelaide/">northern suburbs house clearance</a> coverage.',
  'munno-para': 'Returning keys in Munno Para? Confirm which items belong to the landlord before requesting <a href="/rental-property-clearance-adelaide/">rental property clearance</a>. Include the inspection date and see our <a href="/house-clearance-northern-suburbs-adelaide/">northern Adelaide clearance</a> notes.',
  'gawler': 'Clearing a Gawler shed, workshop or outbuilding before moving? Separate tools and equipment to keep from items ready for a <a href="/garage-clearance-adelaide/">garage and shed clearance assessment</a>. View <a href="/house-clearance-northern-suburbs-adelaide/">northern suburbs clearance coverage</a> for surrounding streets.',
  'mawson-lakes': 'Preparing a Mawson Lakes townhouse or apartment for handover? Confirm body-corporate lift or loading rules and list leftover items for <a href="/rental-property-clearance-adelaide/">rental property clearance</a>. See <a href="/house-clearance-northern-suburbs-adelaide/">northern suburbs house clearance</a> details for assessment planning.',
  'medindie': 'Coordinating a family handover in Medindie? Separate keepsakes and items moving to another home before requesting a <a href="/deceased-estate-clearance-adelaide/">deceased estate clearance</a> assessment, or browse <a href="/clearance-guides/">our clearance planning guides</a>.',
  'unley-park': 'Getting an Unley Park property ready for photography or sale? Agree with your agent which staging furniture stays and schedule a <a href="/pre-sale-property-clearance-adelaide/">pre-sale property clearance</a> for the rest.',
  'adelaide-cbd': 'If unwanted furniture or appliances will not go to the next address, tell our <a href="/furniture-disposal-adelaide/">furniture disposal service</a> or <a href="/white-goods-removal-adelaide/">white goods removal team</a> about the lift booking window, dimensions and loading-bay route.',
  'andrews-farm': 'For an Andrews Farm property handover, separate items for the move from any garage or shed contents to clear. See what to list for a <a href="/garage-clearance-adelaide/">garage and shed clearance assessment</a> or explore <a href="/house-clearance-northern-suburbs-adelaide/">northern suburbs clearance</a>.',
  'glenelg': 'For a Glenelg flat that needs clearing before handover, give the <a href="/rental-property-clearance-adelaide/">rental clearance team</a> the lift booking, inspection date and fittings that must stay, or review <a href="/house-clearance-southern-suburbs-adelaide/">southern suburbs clearance</a> options.',
  'salisbury': 'If you are clearing a Salisbury home as part of a downsizing move, list the pieces going to the new home separately from those that may be cleared. See the <a href="/downsizing-services-adelaide/">downsizing planning checklist</a> and <a href="/house-clearance-northern-suburbs-adelaide/">northern suburbs house clearance</a> coverage.',
  'marion': 'Downsizing or emptying a family home in Marion? Keep moving items separate from unwanted furniture, garage contents or appliances, and explore <a href="/house-clearance-southern-suburbs-adelaide/">southern suburbs house clearance</a> or <a href="/storage-unit-clearance-adelaide/">storage unit clearance</a>.',
  'brighton': 'Clearing a Brighton home or coastal unit before sale or handover? Review <a href="/pre-sale-property-clearance-adelaide/">pre-sale property clearance</a> and <a href="/house-clearance-southern-suburbs-adelaide/">southern suburbs clearance</a> for scope and access guidance.',
  'mitcham': 'Sorting a larger foothills property in Mitcham? Check <a href="/aged-care-clearance-adelaide/">aged care and retirement clearance</a> for family-assisted transitions or <a href="/house-clearance-southern-suburbs-adelaide/">southern suburbs house clearance</a>.',
  'woodcroft': 'Clearing surplus household, shed or bulky items in Woodcroft? List what stays separately from unwanted contents for <a href="/house-clearance-southern-suburbs-adelaide/">southern suburbs house clearance</a> or <a href="/garage-clearance-adelaide/">garage and shed clearance</a>.',
  'mount-barker': 'Emptying a larger property, outbuilding or family home in Mount Barker? Review our <a href="/property-clearance-adelaide-hills/">Adelaide Hills property clearance</a> page for access, volume and written assessment steps.',
  'burnside': 'Arranging an estate or downsizing clear-out in Burnside? Separate keepsakes first, then review <a href="/deceased-estate-clearance-adelaide/">deceased estate clearance</a> or <a href="/aged-care-clearance-adelaide/">aged care clearance</a>.',
  'norwood': 'Need unwanted desks, sofas or leftover unit contents removed in Norwood? Compare <a href="/furniture-disposal-adelaide/">furniture disposal</a> and <a href="/commercial-clearance-adelaide/">commercial clearance</a> before booking.',
  'unley': 'Clearing a villa or townhouse near Unley Road? Plan unwanted furniture or appliances separately through <a href="/furniture-disposal-adelaide/">furniture disposal</a> or <a href="/white-goods-removal-adelaide/">white goods removal</a>.',
  'malvern': 'Preparing a Malvern villa or townhouse for sale or family settlement? See <a href="/pre-sale-property-clearance-adelaide/">pre-sale property clearance</a> and <a href="/clearance-guides/">our house clearance guides</a>.',
  'hyde-park': 'Helping family sort a Hyde Park home before sale or relocation? Review <a href="/downsizing-services-adelaide/">downsizing clearance</a> or <a href="/pre-sale-property-clearance-adelaide/">pre-sale property clearance</a>.',
  'toorak-gardens': 'Planning a calm, staged clear-out in Toorak Gardens? Review <a href="/deceased-estate-clearance-adelaide/">deceased estate clearance</a> and confirm any items held aside before requesting an assessment.',
  'kensington-gardens': 'Sorting family-home rooms, sheds or surplus furniture in Kensington Gardens? See <a href="/downsizing-services-adelaide/">downsizing services</a> and <a href="/furniture-disposal-adelaide/">furniture disposal</a>.',
  'modbury': 'Emptying a Modbury house, spare room or overflow storage locker? Review <a href="/storage-unit-clearance-adelaide/">storage unit clearance</a> and <a href="/house-clearance-northern-suburbs-adelaide/">northern suburbs house clearance</a>.',
  'golden-grove': 'Clearing a Golden Grove family home, garage or retired appliances? Check <a href="/white-goods-removal-adelaide/">white goods removal</a> and <a href="/house-clearance-northern-suburbs-adelaide/">northern suburbs clearance</a>.',
  'tea-tree-gully': 'Planning a household or shed clear-out in Tea Tree Gully? Review <a href="/garage-clearance-adelaide/">garage clearance</a> alongside <a href="/house-clearance-northern-suburbs-adelaide/">northern suburbs clearance</a>.',
  'port-adelaide': 'Clearing a Port Adelaide rental, townhouse or storage facility? See <a href="/storage-unit-clearance-adelaide/">storage unit clearance</a> and <a href="/rental-property-clearance-adelaide/">rental property clearance</a>.',
  'semaphore': 'Removing unwanted lounges, beds or disconnected appliances in Semaphore? Compare <a href="/furniture-disposal-adelaide/">furniture disposal</a> and <a href="/white-goods-removal-adelaide/">white goods removal</a>.',
  'west-lakes': 'Transitioning out of a West Lakes home or retirement unit? Review <a href="/aged-care-clearance-adelaide/">aged care clearance</a> and <a href="/downsizing-services-adelaide/">downsizing support</a>.',
  'henley-beach': 'Preparing a Henley Beach property for handover or new tenants? Review <a href="/rental-property-clearance-adelaide/">rental property clearance</a> and <a href="/furniture-disposal-adelaide/">furniture disposal</a>.',
  'henley-beach-south': 'Clearing bulky household items after a move in Henley Beach South? Check <a href="/rubbish-removal-adelaide/">rubbish and junk removal</a> or <a href="/furniture-disposal-adelaide/">furniture disposal</a>.',
  'grange': 'Downsizing or preparing a Grange property for market? See <a href="/pre-sale-property-clearance-adelaide/">pre-sale property clearance</a> and <a href="/clearance-guides/">clearance planning guides</a>.',
  'west-beach': 'Sorting coastal home contents or old appliances in West Beach? Check <a href="/white-goods-removal-adelaide/">white goods removal</a> before moving day.',
  'prospect': 'Clearing a Prospect character home, shed or rental unit? Compare <a href="/pre-sale-property-clearance-adelaide/">pre-sale clearance</a> and <a href="/rental-property-clearance-adelaide/">rental property clearance</a>.',
  'walkerville': 'Managing a family or estate clear-out in Walkerville? Review <a href="/deceased-estate-clearance-adelaide/">deceased estate clearance</a> and <a href="/aged-care-clearance-adelaide/">aged care clearance</a>.',
  'st-peters': 'Separating items to keep from unwanted furniture in St Peters? Check <a href="/furniture-disposal-adelaide/">furniture disposal</a> and <a href="/property-clearance-adelaide/">house clearance Adelaide</a>.',
  'stepney': 'Clearing leftover household goods or commercial fit-out items in Stepney? Review <a href="/commercial-clearance-adelaide/">commercial clearance</a> and <a href="/furniture-disposal-adelaide/">furniture disposal</a>.',
  'goodwood': 'Emptying a Goodwood villa, shared unit or garage? See <a href="/garage-clearance-adelaide/">garage clearance</a> and <a href="/rental-property-clearance-adelaide/">rental property clearance</a>.',
  'allenby-gardens': 'Clearing unwanted furniture or white goods during an Allenby Gardens move? Check <a href="/white-goods-removal-adelaide/">white goods removal</a> and <a href="/furniture-disposal-adelaide/">furniture disposal</a>.',
  'pennington': 'Sorting leftover contents, shed items or appliances in Pennington? Review <a href="/rubbish-removal-adelaide/">rubbish removal</a> and <a href="/garage-clearance-adelaide/">garage clearance</a>.',
  'campbelltown': 'Preparing a Campbelltown home for sale or aged care transition? Check <a href="/aged-care-clearance-adelaide/">aged care clearance</a> and <a href="/pre-sale-property-clearance-adelaide/">pre-sale clearance</a>.',
  'magill': 'Clearing a Magill student unit, rental or family garage? Compare <a href="/rental-property-clearance-adelaide/">rental property clearance</a> and <a href="/garage-clearance-adelaide/">garage clearance</a>.',
  'linden-park': 'Organising a downsize or estate clean-out in Linden Park? See <a href="/downsizing-services-adelaide/">downsizing clearance</a> and <a href="/deceased-estate-clearance-adelaide/">deceased estate clearance</a>.',
};

function renderSuburbMoveBrief(slug) {
  const brief = suburbMoveBriefs[slug];
  const moveBrief = brief ? renderTextSection({ module: 'suburb-move-brief', ...brief }) : '';
  const clearanceCopy = suburbClearanceContext[slug];
  const clearanceNote = clearanceCopy ? `<!-- zq:clearance-enabled -->
<section class="section"><div class="container"><h2>Clearing belongings that are not moving?</h2><p>${clearanceCopy}</p></div></section>
<!-- /zq:clearance-enabled -->` : '';
  return `${moveBrief}${clearanceNote}${renderSuburbReviewProof(slug)}`;
}

// Curated nearby pages for the priority suburbs that use the shared suburb template. Pairs are adjacent suburbs or
// same-corridor suburbs that already have a live page; the copy avoids distances, travel times and council rules.
const SUBURB_LINK_COPY = {
  'malvern': [
    ['hyde-park', 'Hyde Park is on the north-western side of Malvern. If a move runs between the two, send the access notes for both addresses.'],
    ['unley-park', 'Unley Park lies to the west of Malvern and has its own page for townhouse and larger-home moves.'],
    ['unley', 'Unley, to the north, covers moves around Unley Road, which come with their own building-access checks.'],
  ],
  'medindie': [
    ['adelaide-cbd', 'Adelaide CBD is south of Medindie, past North Adelaide and the Parklands, and has its own lift and loading-zone planning.'],
    ['walkerville', 'Walkerville adjoins Medindie to the east and has a page for townhouse, unit and house moves.'],
    ['prospect', 'Prospect, to the north-west, covers houses, units and main-road access.'],
  ],
  'toorak-gardens': [
    ['norwood', 'Norwood, to the north, covers terraces and mixed residential-commercial access around The Parade.'],
    ['linden-park', 'Linden Park, to the south-east, has its own notes on driveways, townhouses and houses.'],
    ['burnside', 'Burnside is another eastern-suburbs page, covering heritage and premium home moves.'],
    ['kensington-gardens', 'Kensington Gardens, also in the eastern suburbs, is mainly family-home moves.'],
  ],
  'brighton': [
    ['glenelg', 'Glenelg, up the coast in the same City of Holdfast Bay, covers beachside apartments and weekend parking pressure.'],
    ['marion', 'Marion, inland from the coast, covers family homes and townhouse access.'],
    ['west-beach', 'West Beach is further along the coastal corridor and covers coastal homes and airport-side access.'],
  ],
  'kensington-gardens': [
    ['magill', 'Magill adjoins Kensington Gardens on its north-eastern side and covers family-home and university-adjacent moves.'],
    ['norwood', 'Norwood is the nearest terrace-and-townhouse area, with parking and access around The Parade.'],
    ['burnside', 'Burnside covers heritage and premium home moves in the eastern suburbs.'],
    ['toorak-gardens', 'Toorak Gardens covers premium homes where careful handling shapes the plan.'],
  ],
};

// Reverse links: nearby suburb pages that point at the priority suburbs (adjacent or same-corridor pages only).
const SUBURB_INBOUND_COPY = {
  'glenelg': [['brighton', 'Brighton, further south in the City of Holdfast Bay, has family homes and apartment access to plan around.']],
  'marion': [['brighton', 'Brighton is a coastal suburb to the west of Marion with its own apartment and family-home notes.']],
  'norwood': [
    ['toorak-gardens', 'Toorak Gardens, just south of Norwood, centres on careful handling of premium furniture.'],
    ['kensington-gardens', 'Kensington Gardens, east of Norwood, is mainly a family-home move with garages and outdoor items.'],
  ],
  'burnside': [
    ['toorak-gardens', 'Toorak Gardens is a neighbouring eastern-suburbs page for premium homes and careful handling.'],
    ['kensington-gardens', 'Kensington Gardens is a neighbouring eastern-suburbs page for family-home moves.'],
  ],
  'semaphore': [['pennington', 'Pennington, in the City of Charles Sturt, is another western-suburbs page, covering mostly residential streets with a light industrial pocket to the south.']],
  'magill': [
    ['kensington-gardens', 'Kensington Gardens adjoins Magill and covers family-home moves with garage and outdoor inventory.'],
    ['campbelltown', 'Campbelltown sits north of Magill in the same council corridor and covers family-home and two-storey townhouse moves.'],
  ],
  'modbury': [
    ['campbelltown', 'Campbelltown connects directly down the north-eastern corridor with its own access and inventory notes.'],
  ],
  'linden-park': [['toorak-gardens', 'Toorak Gardens, to the north-west of Linden Park, covers premium homes and careful handling.']],
  'walkerville': [['medindie', 'Medindie adjoins Walkerville to the west and covers larger-home moves, with long carries and outbuildings to list.']],
  'prospect': [['medindie', 'Medindie is a neighbouring northern suburb, with larger homes where the carry path and outbuildings shape the quote.']],
  'adelaide-cbd': [['medindie', 'Medindie lies north of the CBD, past North Adelaide and the Parklands, and covers larger-home moves.']],
  'unley': [
    ['hyde-park', 'Hyde Park is a neighbouring inner-south page covering character villas and King William Road access.'],
    ['unley-park', 'Unley Park is a neighbouring inner-south page covering townhouse and larger-home moves.'],
    ['malvern', 'Malvern is another inner-south page, covering villa and townhouse moves.'],
  ],
  'goodwood': [
    ['hyde-park', 'Hyde Park is an inner-south page covering character villas and furniture moves.'],
    ['unley-park', 'Unley Park is an inner-south page covering townhouse and larger-home moves.'],
    ['malvern', 'Malvern is an inner-south page covering villa and townhouse moves.'],
  ],
};

function buildNeighbourItems(entries = []) {
  return entries.map(([neighbourSlug, copy]) => {
    const name = suburbDataBySlug.get(neighbourSlug)?.suburb || toTitle(neighbourSlug);
    return { href: `/removalists-${neighbourSlug}/`, label: `removalists in ${name}`, suburb: name, copy };
  });
}

function hasPrioritySuburbProfile(slug) {
  return Object.hasOwn(prioritySuburbProfiles, slug);
}

function getPrioritySuburbFaqItems(slug) {
  const profile = prioritySuburbProfiles[slug];
  return [...(profile?.faqs || []), rateFaqFor(slug), priorityQuoteFaq];
}

function renderPriorityPlanningFaq(slug) {
  return renderFaqSectionBlock({ id: 'moving-questions', module: 'suburb-faq', eyebrow: 'Moving questions', heading: 'Questions about moving in this suburb', intro: 'Confirm your requirements before booking.', items: getPrioritySuburbFaqItems(slug) });
}

function renderPrioritySuburb({ slug, suburb, image }) {
  const profile = prioritySuburbProfiles[slug];
  return `<main id="main-content" data-generated-page="suburb-v5">
${renderPageHero({ eyebrow: 'Local Adelaide moves', title: profile.h1, lead: profile.lead, supporting: [], points: profile.points, primaryCta: { href: '/contact-us/?move_scope=house-removal&property_type=house#quote-form', label: 'Request a moving quote' }, secondaryCta: { href: 'tel:+61433819989', label: 'Call 0433 819 989' }, image, breadcrumbs: [{ href: '/', label: 'Home' }, { href: '/removalists-adelaide/', label: 'Adelaide removals' }, { label: suburb }], pageType: 'suburb' })}
${profile.sections.map((section) => renderTextSection(section)).join('\n')}
${renderSuburbMoveBrief(slug)}
${renderTextSection({ module: 'pricing', links: profile.routeLinks, eyebrow: 'Published local rates', heading: `What does ${withArticle(suburb)} move cost?`, intro: `Small truck ${movingRates.smallTruck}, crew confirmed with your quote. 2 men and a truck ${movingRates.twoMenAndTruck}. 3 men and a truck ${movingRates.threeMenAndTruck}.`, paragraphs: [movingRates.travelCharge + ' Total cost depends on moving time, the volume of items, access, travel and packing requirements. See the Adelaide removalist prices page for the full rate breakdown, then confirm the applicable charges with ZQ Removals before booking.'] })}
${renderRouteCardSection({ module: 'related-services', eyebrow: 'Plan your move', heading: 'Nearby suburbs and related moving services', intro: 'Choose the page that matches your move.', cards: [...profile.nearby.map((card) => ({ eyebrow: 'Nearby suburb', ...card })), { eyebrow: 'Moving service', title: 'Furniture moving', copy: 'Discuss large items, dimensions and access before booking.', href: '/furniture-removalists-adelaide/', cta: 'Furniture moving advice' }, { eyebrow: 'Rates', title: 'Rates and charges', copy: 'Check the published crew rates and what affects total moving time.', href: '/removalists-adelaide-prices/', cta: 'View moving rates' }] })}
${renderPriorityPlanningFaq(slug)}${renderQuoteStrip({ eyebrow: 'Talk to ZQ Removals', heading: `Request your ${suburb} moving quote`, copy: 'Send your addresses, date, inventory and access notes, or call to discuss the move.', primaryCta:{href:'/contact-us/?move_scope=house-removal&property_type=house#quote-form',label:'Request a quote'},secondaryCta:{href:'tel:+61433819989',label:'Call 0433 819 989'},pageType:'suburb' })}
</main>`;
}

// Rate tables on the prices page are generated from business.mjs: the GST-inclusive amount leads, the ex-GST amount
// follows in the same cell, labelled. Worked totals use the same pricing helper as the estimator.
const rateTableStyle = '<style>.table-wrap table.rate-table{min-width:0}.table-wrap table.rate-table th,.table-wrap table.rate-table td{padding:.65rem .5rem;font-size:.92rem}.table-wrap table.rate-table caption{text-align:left;padding:.5rem}</style>';
const incEx = (lines) => `${formatMoney(lines.inc)} inc GST (${formatMoney(lines.ex)} ex GST)`;

const rateCardsHtml = `<div class="value-grid" data-pricing-cards="true" style="margin-top: 1.5rem;">
${[
  ['small', 'Small truck', 'Crew confirmed with your quote', 'Suits small loads, single items, studio moves or compact units.'],
  ['large2', '2 men and a truck', '2 movers included', 'Common fit for 1&ndash;3 bedroom homes, apartments and standard furniture loads.'],
  ['large3', '3 men and a truck', '3 movers included', 'Suits larger 3&ndash;4+ bedroom homes, stair-heavy access or heavier inventories.'],
].map(([key, title, crewLabel, fit]) => {
  const pack = ratePackages[key];
  return `  <article class="value-card">
    <h3>${title}</h3>
    <p><strong>${formatMoney(pack.halfHour.inc)} / 30 min inc GST</strong> (${formatMoney(pack.halfHour.ex)} ex GST)</p>
    <ul>
      <li>Hourly equivalent: ${incEx(pack.hourly)}</li>
      <li>${callOutHours}-hour call-out: ${incEx(pack.callOut)}</li>
      <li><strong>Minimum total (${minimumBookingHours}h + ${callOutHours}h call-out): ${incEx(pack.minimum)}</strong></li>
      <li>${crewLabel}. ${fit}</li>
    </ul>
    <p style="margin-top: 0.75rem;"><a class="button-link" href="/contact-us/#quote-form">Request a quote for this option</a></p>
  </article>`;
}).join('\n')}
</div>
<div class="cta-cluster" style="margin-top: 1.25rem;">
  <a class="button button-primary" href="/contact-us/#quote-form">Request a written moving quote</a>
  <a class="button button-secondary" href="tel:+61433819989">Call 0433 819 989</a>
</div>`;

const rateTableHtml = `${rateCardsHtml}
${rateTableStyle}<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable table: published truck and crew rates" style="margin-top: 1.5rem;">
  <table class="rate-table">
    <caption>Published truck and crew rates</caption>
    <thead>
      <tr><th scope="col">Truck and crew</th><th scope="col">Per 30 minutes</th><th scope="col">Hourly equivalent</th><th scope="col">Minimum charge</th></tr>
    </thead>
    <tbody>
${[
  ['small', 'Small truck<br>Crew confirmed with your quote'],
  ['large2', 'Large truck: 2 men and a truck'],
  ['large3', 'Large truck: 3 men and a truck'],
].map(([key, label]) => `      <tr><th scope="row">${label}</th><td>${incEx(ratePackages[key].halfHour)}</td><td>${incEx(ratePackages[key].hourly)}</td><td>${incEx(ratePackages[key].minimum)}</td></tr>`).join('\n')}
    </tbody>
  </table>
</div>
<p class="field-note" style="margin-top: 1rem;">The published package rates exclude GST, so each rate is shown with GST included first. The hourly equivalent is the 30-minute rate doubled. The minimum charge is the ${movingRates.policyCompact} ${movingRates.minimumTotalCopy} It applies to hourly moving bookings only. ${movingRates.travelCharge}</p>`;

const estimateFor = (key, requestedHours) => calculateMovingEstimate({
  requestedHours,
  ratePerHalfHour: ratePackages[key].halfHour.ex,
});
const durationCell = (key, hours) => incEx(estimateFor(key, hours).total);
const rateExamplesTableHtml = `${rateTableStyle}<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable table: example move totals" style="margin-top: 1.5rem;">
  <table class="rate-table">
    <caption>Hypothetical example totals including the ${callOutHours}-hour call-out/travel charge</caption>
    <thead>
      <tr><th scope="col">Moving time</th><th scope="col">2 men and a truck</th><th scope="col">3 men and a truck</th></tr>
    </thead>
    <tbody>
${[minimumBookingHours - 1, minimumBookingHours, minimumBookingHours + 1].map((hours) => `      <tr><th scope="row">${hours} hours</th><td>${durationCell('large2', hours)}</td><td>${durationCell('large3', hours)}</td></tr>`).join('\n')}
    </tbody>
  </table>
</div>
<p class="field-note" style="margin-top: 1rem;">Hypothetical examples, not quotes. The first two examples cost the same because the shorter move is billed at the minimum. The call-out fee is added once. ${movingRates.minimumTotalCopy}</p>`;

// Preserve the separate request and billed duration for worked examples, including a subminimum job.
function renderCalloutExampleRow({ key, crew, requestedHours }) {
  const pack = ratePackages[key];
  const { billedHours, billedHalfHours, moving, callOut, total } = estimateFor(key, requestedHours);
  const cents = (value) => (value / 100).toFixed(2).replace(/\.00$/, '');
  return `      <tr data-crew="${crew}" data-rate="${cents(pack.halfHour.ex)}" data-requested-hours="${requestedHours}" data-half-hours="${billedHalfHours}" data-callout="${cents(callOut.ex)}" data-subtotal-ex="${cents(total.ex)}" data-gst="${cents(total.gst)}" data-total="${cents(total.inc)}"><th scope="row">${crew} men and a truck, ${requestedHours} hours moving</th><td>${billedHours} billable hours (${billedHalfHours} x 30 minutes): ${incEx(moving)}</td><td>${incEx(callOut)}</td><td>${formatMoney(total.inc)} inc GST (${formatMoney(total.ex)} ex GST + ${formatMoney(total.gst)} GST)</td></tr>`;
}

const rateCalloutExamplesHtml = `<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable hypothetical examples with call-out" style="margin-top: 1.5rem;">
  <table class="rate-table" data-hypothetical-example="callout">
    <caption>Hypothetical examples with the call-out/travel charge</caption>
    <thead>
      <tr><th scope="col">Assumptions</th><th scope="col">Time charge</th><th scope="col">Call-out/travel</th><th scope="col">Total</th></tr>
    </thead>
    <tbody>
${renderCalloutExampleRow({ key: 'large2', crew: 2, requestedHours: minimumBookingHours })}
${renderCalloutExampleRow({ key: 'large2', crew: 2, requestedHours: 4.5 })}
${renderCalloutExampleRow({ key: 'large2', crew: 2, requestedHours: 5 })}
${renderCalloutExampleRow({ key: 'large3', crew: 3, requestedHours: minimumBookingHours - 0.5 })}
${renderCalloutExampleRow({ key: 'large3', crew: 3, requestedHours: 3.5 })}
    </tbody>
  </table>
</div>
<p class="field-note" style="margin-top: 1rem;">Hypothetical examples, not quotes. They assume the stated moving time and exclude separately quoted work such as packing. GST is added once to the ex-GST subtotal. ${movingRates.policyFull}</p>
<p class="field-note" style="margin-top: 0.5rem;"><strong>Small truck minimum worked example:</strong> ${minimumBookingHours} hours moving (${incEx(ratePackages.small.hourly)} &times; ${minimumBookingHours}) plus ${callOutHours}-hour call-out (${incEx(ratePackages.small.callOut)}) = <strong>${formatMoney(ratePackages.small.minimum.inc)} inc GST</strong> (${formatMoney(ratePackages.small.minimum.ex)} ex GST). Crew for the small-truck package is confirmed with your quote.</p>
<div class="cta-cluster" style="margin-top: 1.25rem;">
  <a class="button button-primary" href="/contact-us/#quote-form">Send your move details for a quote</a>
  <a class="button button-secondary" href="tel:+61433819989">Call 0433 819 989</a>
</div>
<h3>What could a three-bedroom house move cost?</h3>
<p>Suppose a large truck with two movers takes four and a half hours to load, travel and unload. Compare the 4.5-hour and five-hour rows above to see what an extra half hour of carrying adds. Each includes one hour for call-out. Both examples exclude extras such as packing.</p>
<p>Bedroom count alone cannot predict the time. Add the contents of the shed and garage to the <a href="/#calculator">furniture volume and truck size calculator</a>, then include the walking distance at each address in your quote request.</p>`;

const priorityCommercialProfiles = {
  'removalists-adelaide-prices': {
    h1: 'Removalists Adelaide prices and hourly rates',
    lead: `Compare small- and large-truck packages below. Small-truck rates start at ${movingRates.smallTruck}; crew confirmed with your quote. ${movingRates.policyFull} Request a written quote to confirm the truck, crew and inclusions.`,
    blocks: [
      { type: 'html', module: 'pricing-rates', eyebrow: 'Current rates', heading: 'Adelaide removalist rates', intro: 'Rates are quoted per 30 minutes and shown including GST, with the ex-GST amount in brackets. Confirm the truck and crew package before booking.', html: `${rateTableHtml}<p><a href="#budget-planner">Estimate your own move with the moving budget planner</a> or <a href="/adelaide-moving-guides/estimate-moving-volume-adelaide/">prepare a room-by-room inventory</a> before comparing packages.</p>` },
      { type: 'html', module: 'pricing-get-quote', eyebrow: 'Quotes', heading: 'How to get a removal quote', intro: 'Tell us about the move and we will confirm the truck, crew and charging basis.', html: '<div id="get-a-quote"><p><a href="/contact-us/#quote-form">Send a moving quote request online</a> or call <a href="tel:0433819989">0433 819 989</a>. Include both suburbs, your preferred date, a list of the large items and any stairs, lifts or long carries.</p><p>Photos of bulky or awkward pieces help. Before booking, check that your quote shows the hourly package, the call-out fee, any packing or extra stops, and what is not included.</p></div>' },
      { type: 'text', module: 'pricing-billing', eyebrow: 'How billing works', heading: 'Rates are charged in 30-minute increments', intro: 'Comparing two quotes? Check whether each shows an hourly or half-hour rate, includes GST and lists the call-out fee separately from the minimum moving time.', paragraphs: [
        `The small truck is ${movingRates.smallTruck}, equivalent to ${movingRates.smallTruckHourly}, with crew confirmed in your quote. Large-truck packages are ${movingRates.twoMenAndTruck} for 2 movers or ${movingRates.threeMenAndTruck} for 3 movers. Two half-hours make the hourly equivalent shown in the table.`,
        'How a part-increment at the end of a job is counted is confirmed in your quote, so ask before booking. A 3-man crew has a higher rate, but it can finish sooner on larger inventories, so ask which crew suits your move.',
      ] },
      { type: 'text', module: 'pricing-package-fit', eyebrow: 'Confirm the scope', heading: 'When to request two movers and a truck', paragraphs: [
        'If you need two movers with a truck, select the large truck with two movers as your preference. For a smaller load, you can ask about the small truck and have the crew confirmed in your quote.',
        'Send your inventory, the dimensions of your largest pieces and any stairs, lifts or long carries at both addresses. Those details help us assess whether the two-mover package suits the job or whether to quote for three movers. Truck and crew availability is confirmed at booking.',
        'The examples below illustrate the large-truck packages only. Confirm part-increment treatment, packing or dismantling needs and any other applicable charges in your quote. Interstate moves require a route-specific quote; piano and office work need their own access and handling review.',
      ] },
      { type: 'html', module: 'pricing-examples', eyebrow: 'How the rates add up', heading: 'Hypothetical example totals at the published rates', intro: 'These examples use the large-truck crew rates, not the small-truck package.', html: rateExamplesTableHtml },
      { type: 'text', module: 'pricing-callout', eyebrow: 'Call-out and travel', heading: 'Call-out and travel charges', paragraphs: [
        `The call-out fee for an hourly move is ${callOutHours} hour at the selected rate: ${incEx(ratePackages.small.callOut)} for the small truck, ${incEx(ratePackages.large2.callOut)} for 2 movers or ${incEx(ratePackages.large3.callOut)} for 3 movers. It is charged once, separately from billable moving time. ${movingRates.minimumTotalCopy}`,
      ] },
      { type: 'html', module: 'pricing-callout-examples', eyebrow: 'Putting it together', heading: 'Hypothetical examples including call-out', intro: 'Time charge plus call-out/travel, with the assumptions shown.', html: rateCalloutExamplesHtml },
      { type: 'text', module: 'pricing-compare-quotes', eyebrow: 'Removalist cost and quotes', heading: 'How to compare removal quotes in Adelaide', intro: 'Compare written estimates for the same addresses, inventory and move window. Separate the moving time from the call-out and ask what falls outside the estimate.', paragraphs: [
        'When you ask for removal quotes, give each company the same inventory, the same access notes for both addresses and the same moving date. Then compare the crew size, the hourly or half-hourly rate, how the call-out or travel charge is treated and what is excluded.',
        `ZQ Removals publishes its rates so the first two are easy to check: ${movingRates.smallTruck} for the small truck, ${movingRates.twoMenAndTruck} for 2 men and a truck, and ${movingRates.threeMenAndTruck} for 3 men and a truck. Ask any other removalist how a part-increment is counted, whether travel is charged and whether a rate includes GST, because those terms change the total as much as the headline rate does.`,
        'If you are working to a budget, the quickest saving is less time on site: boxes packed and labelled, furniture dismantled in advance and a short, clear carry from the truck to the door. The affordable moving guide linked below explains those preparation steps.',
      ] },
      { type: 'html', module: 'pricing-budget-guide', eyebrow: 'Budget moves', heading: 'Compare the right rates for your move', intro: 'Good preparation can reduce the moving time billed above the minimum.', html: '<p>Our <a href="/cheap-removalists-adelaide/">guide to planning a budget move</a> covers the preparation that shortens a job, what a low quote can leave out, and how to describe a smaller load when you enquire.</p><p>For a household move, start with <a href="/house-removals-adelaide/">home moving options</a>. For business premises, request a <a href="/office-removals-adelaide/">written office moving quote</a>. If the move needs to happen today, <a href="/same-day-removalists-adelaide/">call to check availability</a> before making plans.</p><!-- zq:clearance-enabled --><p>These rates apply to moves. If items are staying behind, <a href="/house-clearance-prices-adelaide/">see how clearance quotes are calculated</a> separately for contents, access, labour and disposal.</p><!-- /zq:clearance-enabled -->' },
      { type: 'html', module: 'pricing-suburb-links', eyebrow: 'Local move pages', heading: 'Access notes across Adelaide suburbs and corridors', intro: 'Time on site depends on access, so these local pages list what to check at each address before you request a quote.', html: '<div class="inline-link-group" style="justify-content: flex-start;"><a href="/removalists-northern-adelaide/">Northern Adelaide hub</a><a href="/removalists-salisbury/">Salisbury removalists</a><a href="/removalists-elizabeth/">Elizabeth removalists</a><a href="/removalists-munno-para/">Munno Para removalists</a><a href="/removalists-gawler/">Gawler removalists</a><a href="/removalists-adelaide-hills/">Adelaide Hills removalists</a><a href="/removalists-hyde-park/">Hyde Park removalists</a><a href="/removalists-unley-park/">Unley Park home moves</a><a href="/removalists-malvern/">Malvern removalists</a><a href="/removalists-medindie/">Medindie house moves</a><a href="/removalists-toorak-gardens/">Toorak Gardens moving help</a><a href="/removalists-kensington-gardens/">Kensington Gardens family moves</a></div>' },
      { type: 'text', module: 'move-planning', eyebrow: 'What changes the total', heading: 'What changes the time on site', intro: 'The rate is fixed. The time on site is the variable.', paragraphs: [
        'These are time-based rates, not a fixed total for every move. Volume, stairs, lifts, parking, carry distance and packing change the time, and a prepared inventory with clear access shortens the job.',
        'When requesting a quote, ask ZQ to confirm the package, call-out, billing increments and any packing or extra stops in writing. Use the moving cost guide below to prepare the inventory and access notes.',
      ] },
    ],
    faqs: [
      { question: 'What is the hourly rate for removalists in Adelaide?', answer: `The small truck is ${movingRates.smallTruck}, equivalent to ${movingRates.smallTruckHourly}, with crew confirmed in the quote. Large-truck packages are 2 movers at ${movingRates.twoMenAndTruck} (${movingRates.twoMenAndTruckHourly.replace(' per hour', '/hour')}) or 3 movers at ${movingRates.threeMenAndTruck} (${movingRates.threeMenAndTruckHourly.replace(' per hour', '/hour')}). ${movingRates.travelCharge}` },
      { question: 'How is time billed?', answer: `${movingRates.policyFull} Time is charged per 30 minutes at the agreed package rate. Confirm how a part-increment is counted when you request a quote.` },
      { question: 'Is the call-out fee included in the moving minimum?', answer: `No. The ${callOutHours}-hour call-out fee is additional to the ${minimumBookingHours}-hour moving minimum and is charged once for each hourly booking. ${movingRates.minimumTotalCopy}` },
      { question: 'Can I get a fixed total from these rates?', answer: 'The published rates describe time-based charging. Request an estimate based on your inventory and access, then confirm the charging basis and inclusions with ZQ Removals.' },
      { question: 'How much do removalists cost in Adelaide?', answer: `ZQ Removals charges ${movingRates.smallTruck} for the small truck, ${movingRates.twoMenAndTruck} for 2 men and a truck and ${movingRates.threeMenAndTruck} for 3 men and a truck. ${movingRates.policyFull}` },
      { question: 'How do I get a removalist quote in Adelaide?', answer: 'Send the online moving quote request or call 0433 819 989 with both suburbs, your preferred date, the large items and any access limits. ZQ Removals then confirms the truck, crew and charging basis.' },
      { question: 'How do I compare removal quotes?', answer: 'Give each company the same inventory, access notes and date, then compare the crew size, rate, call-out or travel treatment, how part-increments are counted and what is excluded.' },
      { question: 'Do stairs or long carries change the cost?', answer: 'They can, because they add time on site. Include stairs, lift access and the distance from the truck to the door in your enquiry.' },
    ],
    links: [
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'Moving cost guide: what drives moving time' },
      { href: '/cheap-removalists-adelaide/', label: 'Affordable moving guide: prepare a budget move' },
      { href: '/removalists-adelaide/', label: 'Removalists Adelaide' },
      { href: '/office-removals-adelaide/', label: 'Office removalists Adelaide' },
    ],
  },
  'cheap-removalists-adelaide': {
    h1: 'Cheap removalists Adelaide: plan a budget move',
    lead: `Looking for cheap removalists in Adelaide? ZQ Removals' published rates start at ${movingRates.smallTruck} for the small truck. Start with the total cost, not just the advertised rate. These preparation steps can help our crew spend more time moving and less time waiting, while keeping your budget and handling needs in view.`,
    blocks: [
      { type: 'text', module: 'move-planning', eyebrow: 'Practical ways to prepare', heading: 'Ways to keep a move short', intro: 'Each of these removes time from the job.', paragraphs: [
        'Pack and label boxes before the crew arrives, and keep essentials separate. Make a room-by-room furniture list and arrange any dismantling before moving day.',
        'Arrange legal loading access at both addresses and confirm building lift bookings. A short carry and a prepared inventory reduce time spent on the move; the final total depends on the actual work and applicable charges.',
      ] },
      { type: 'text', module: 'budget-compare', eyebrow: 'Comparing low quotes', heading: 'Check what a low price leaves out', intro: 'A low headline price is only useful if it covers your real move.', paragraphs: [
        'Ask whether a quote covers stairs, long carries, lift waits, travel and packing, and whether the crew size matches the inventory. Separate items you will move yourself from the removal inventory. Compare quotes against the same inventory and access notes, and check how billing increments and call-out charges affect the total.',
        `ZQ Removals publishes its rates so you can compare on the same terms: ${movingRates.smallTruck} for the small truck (crew confirmed in your quote), ${movingRates.twoMenAndTruck} for 2 men and a truck, and ${movingRates.threeMenAndTruck} for 3 men and a truck. ${movingRates.policyFull} The prices page shows worked totals.`,
      ] },
      { type: 'html', module: 'budget-rates-reference', eyebrow: 'Published rates', heading: 'Check the rate table before you compare quotes', intro: 'The steps on this page reduce time on site. The prices page shows what that time costs.', html: '<p>The <a href="/removalists-adelaide-prices/">full rate table and billing examples</a> show each package per 30 minutes, how time is billed in half-hours, the call-out charge for each truck and example totals at the published rates.</p>' },
      { type: 'text', module: 'budget-small', eyebrow: 'Smaller jobs', heading: 'Not every job needs a full house move', paragraphs: [
        'If you are moving a few large items or a small unit, list the largest pieces and any stairs before asking which truck and crew suit the load. Include packing or dismantling you need help with so the quote covers the work you expect.',
      ] },
    ],
    faqs: [
      { question: 'How can I reduce the cost of a removalist in Adelaide?', answer: 'Reduce the time on site. Pack and label before the crew arrives, dismantle what you can, arrange legal loading access and keep the path from the truck to the door clear.' },
      { question: 'Can packing services help with a budget move?', answer: 'Tell us which rooms or fragile items need packing and which boxes you will prepare yourself. Ask for packing work and materials to be identified in your quote so you can compare that scope with a move-only enquiry.' },
      { question: 'Does ZQ Removals publish its rates?', answer: `Yes. ${movingRates.summary}` },
      { question: 'How do I compare affordable movers near me?', answer: 'Give each mover the same pickup and delivery suburbs, inventory and access details. Compare crew size, estimated time, packing scope, travel or call-out charges and exclusions before choosing a quote.' },
    ],
    links: [
      { href: '/removalists-adelaide-prices/', label: 'Removalists Adelaide prices and rates' },
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'Moving cost guide' },
      { href: '/packing-services-adelaide/', label: 'Packing services Adelaide' },
      { href: '/removalists-adelaide/', label: 'Removalists Adelaide' },
    ],
  },
  'same-day-removalists-adelaide': {
    h1: 'Same Day Removalists Adelaide',
    lead: 'Need same-day, last-minute or urgent removalists in Adelaide? Call 0433 819 989 (enquiries answered 24 hours a day, 7 days a week) to check current truck and crew availability. All short-notice bookings are subject to live schedule availability and confirmed with you before dispatch.',
    blocks: [
      { type: 'html', module: 'same-day-rapid-check', eyebrow: 'Rapid availability assessment', heading: 'What to have ready before you call', intro: 'A 60-second summary lets us check open truck and crew windows without guesswork.', html: '<div class="value-grid"><article class="value-card"><h3>1. Both suburbs &amp; timing</h3><p>Pickup and delivery suburbs, plus the earliest and latest time you can move today or tomorrow. A wider window gives more room when we check the schedule.</p></article><article class="value-card"><h3>2. Largest &amp; heaviest items</h3><p>List fridges, beds, lounges, washing machines or oversized pieces for same-day furniture movers or a full home load.</p></article><article class="value-card"><h3>3. Access at both addresses</h3><p>Note stairs, lift booking windows, tight gates, legal street parking and approximate carry distance from truck to door.</p></article><article class="value-card"><h3>4. Packed status &amp; priorities</h3><p>Tell us what is already boxed and labelled, and which essential items must move first if time in the window is tight.</p></article></div><div class="cta-cluster" style="margin-top: 1.25rem;"><a class="button button-primary" href="tel:+61433819989">Call 0433 819 989 &mdash; Check Availability</a><a class="button button-secondary" href="/contact-us/#quote-form">Send urgent move details</a></div>' },
      { type: 'html', module: 'same-day-situations', eyebrow: 'Short-notice moving', heading: 'Urgent, last-minute and same-day moves we assess', intro: 'Availability depends on the day’s runs, but these are the common situations Adelaide customers call us about.', html: '<div class="value-grid"><article class="value-card"><h3>Cancelled removalist or urgent change</h3><p>If another booking falls through or settlement keys shift unexpectedly, call with your ready-to-go inventory and contact details for emergency moving assistance (subject to availability).</p></article><article class="value-card"><h3>Same-day furniture movers</h3><p>Need a sofa, bed, fridge or small group of bulky items shifted at short notice? Share dimensions, photos and stair details so we can assess crew suitability.</p></article><article class="value-card"><h3>End-of-lease &amp; key-return deadlines</h3><p>For short notice removalists ahead of an inspection or handover, confirm when keys are due back and whether cleaning follows the move.</p></article></div>' },
      { type: 'text', module: 'same-day-availability', eyebrow: 'Honest scheduling', heading: 'Compare quotes on the same scope', intro: 'Enquiries are answered 24 hours a day, 7 days a week; availability depends on our current schedule and is confirmed before dispatch.', paragraphs: [
        'Same-day and last-minute slots open up when a scheduled local run finishes early, a cancellation opens a gap, or an afternoon or after-hours crew is available. Giving us a flexible pickup window makes it easier to check whether a truck can reach your suburb safely.',
        'Nothing is booked until we confirm the truck, crew, access details and applicable pricing with you directly. If a same-day slot is unavailable, we will tell you honestly on the call and check the earliest confirmed alternative.',
      ] },
      { type: 'html', module: 'same-day-prep', eyebrow: 'Customer preparation', heading: 'Prepare while we confirm the schedule', intro: 'These steps cut loading time on short-notice moves once a crew is confirmed.', html: '<ul><li>Box and seal loose kitchen, wardrobe and bathroom items before the truck arrives.</li><li>Clear hallways, doorways and front paths, and confirm where the truck can legally park.</li><li>Keep keys, wallets, chargers, documents and essentials with you, not in the moving load.</li><li>Have lift reservations or building-manager access contacts ready for apartments or offices.</li><li>Review our <a href="/removalists-adelaide-prices/">published GST-inclusive moving rates</a> (${movingRates.policyCompact}) so you know the billing basis before confirming.</li></ul><p style="margin-top: 1rem;">Need a move planned for a future date instead? Browse <a href="/house-removals-adelaide/">house removals Adelaide</a>, <a href="/furniture-removalists-adelaide/">furniture removalists Adelaide</a> or our <a href="/adelaide-moving-guides/moving-house-checklist-adelaide/">moving house checklist</a>.</p>' },
    ],
    faqs: [
      { question: 'What information do you need for an urgent moving quote?', answer: 'Pickup and delivery suburbs, property types, the latest time you can move, stairs or lifts at each end, parking or loading access, and a list of the largest items. Tell us what is already packed.' },
      { question: 'Is a truck and crew available today?', answer: 'Availability depends on our current schedule. Call 0433 819 989 (enquiries answered 24 hours a day, 7 days a week, including weekends and after hours) to check current crew availability. Same-day bookings stay subject to availability.' },
      { question: 'What should I prepare before I call?', answer: 'Write down both addresses, the access at each end and your largest items. Pack and label loose items if you can, and decide which items must move today in case the whole load does not fit the window.' },
      { question: 'Can I book same-day furniture movers for one or two bulky items?', answer: 'Possibly, depending on crew routing and item access. Share the item dimensions, both suburbs, stairs or lift details and your latest delivery time when you call.' },
      { question: 'My mover cancelled. Can you help today?', answer: 'We confirm only after checking the inventory, access, truck and crew availability. Call 0433 819 989 with both suburbs, your largest items, stair or loading access at both ends, what is packed and your latest move time. Keep backup plans in place until we confirm the booking with you.' },
      { question: 'How much do same-day removalists cost?', answer: `${movingRates.summary} Ask on the call to confirm the truck package, call-out fee and applicable charges for your urgent booking.` },
    ],
    links: [
      { href: '/removalists-adelaide-prices/', label: 'Adelaide removalist prices and rates' },
      { href: '/furniture-removalists-adelaide/', label: 'Furniture removalists Adelaide' },
      { href: '/house-removals-adelaide/', label: 'House removals Adelaide' },
      { href: '/removalists-adelaide-cbd/', label: 'Adelaide CBD removalists' },
      { href: '/removalists-northern-adelaide/', label: 'Northern Adelaide removalists' },
      { href: '/removalists-southern-adelaide/', label: 'Southern Adelaide removalists' },
    ],
  },
  'moving-company-adelaide': {
    h1: 'Choosing a moving company in Adelaide',
    lead: 'Use a clear inventory and a written scope to compare your moving options.',
    blocks: [
      { type: 'text', module: 'move-planning', eyebrow: 'Before booking', heading: 'Questions to ask your moving company', intro: 'Provide details for both pickup and delivery.', paragraphs: [
        'Compare the written scope of a move: the crew, inventory, access, packing needs, charges and any exclusions. Ask how bulky furniture, stairs and building restrictions will be handled.',
        'If cover is important to your decision, ask for current policy details and exclusions before booking. Do not assume every item or circumstance is covered. Confirm your own responsibilities for disconnecting equipment, packing and building permissions.',
      ] },
    ],
    faqs: [],
    links: [
      { href: '/removalists-adelaide/', label: 'Explore Adelaide moving services' },
      { href: '/removalists-adelaide-prices/', label: 'Published rates and charges' },
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'How moving time affects cost' },
      { href: '/door-2-door-movers-alternative-adelaide/', label: 'Compare ZQ Removals with Door 2 Door Movers' },
    ],
  },
};

function getPriorityCommercialFaqItems(slug) {
  const profile = priorityCommercialProfiles[slug];
  return [...(profile?.faqs || []), rateFaqFor(slug), priorityQuoteFaq];
}

function renderPriorityCommercial(page, image) {
  const profile = priorityCommercialProfiles[page.slug];
  const blocks = profile.blocks.map((block) => block.type === 'html'
    ? `<section class="section" data-generated-module="${block.module}"><div class="container">${renderSectionHeading(block.eyebrow, block.heading, block.intro)}${block.html}</div></section>`
    : renderTextSection(block)).join('');
  const links = profile.links.map((link) => `<a href="${link.href}">${link.label}</a>`).join(' · ');
  const sameDay = page.slug === 'same-day-removalists-adelaide';
  return `<main id="main-content" data-generated-page="money-v5">${renderPageHero({ eyebrow: sameDay ? 'Urgent & short-notice moves' : 'ZQ Removals Adelaide', title: profile.h1, lead: profile.lead, supporting: [], points: [], primaryCta: sameDay ? { href: 'tel:+61433819989', label: 'Call to check availability' } : { href: '/contact-us/#quote-form', label: 'Request a quote' }, secondaryCta: sameDay ? { href: '/contact-us/#quote-form', label: 'Send urgent move details' } : { href: 'tel:+61433819989', label: 'Call 0433 819 989' }, image, breadcrumbs: [{ href: '/', label: 'Home' }, { href: '/removalists-adelaide/', label: 'Adelaide removals' }, { label: profile.h1 }], pageType: 'commercial' })}${blocks}${renderTextSection({ module: 'quote-details', eyebrow: 'Your quote', heading: 'What to include in your enquiry', intro: 'Send pickup and delivery addresses, preferred date and a furniture and box list.', paragraphs: ['Include stairs, lift access, parking restrictions, distance to the loading point and photos of large items or narrow entries. Mention packing help or additional stops so these can be discussed before booking.'] })}<section class="section"><div class="container"><p>${links}</p></div></section>${renderFaqSectionBlock({ id: 'moving-questions', module: 'suburb-faq', eyebrow: 'Moving questions', heading: sameDay ? 'Questions about same-day availability and quotes' : 'Questions about rates and quotes', intro: 'Confirm your requirements before booking.', items: getPriorityCommercialFaqItems(page.slug) })}${renderQuoteStrip({ eyebrow: sameDay ? '24/7 enquiries' : 'Plan your move', heading: sameDay ? 'Need to check today’s truck availability?' : 'Discuss your move with ZQ Removals', copy: sameDay ? 'Call directly for urgent same-day or last-minute availability checks, or send your brief online.' : 'Confirm the scope and applicable charges before booking.', primaryCta: sameDay ? { href: 'tel:+61433819989', label: 'Call 0433 819 989' } : { href: '/contact-us/#quote-form', label: 'Request a quote' }, secondaryCta: sameDay ? { href: '/contact-us/#quote-form', label: 'Send urgent move details' } : { href: 'tel:+61433819989', label: 'Call 0433 819 989' }, pageType: 'commercial' })}</main>`;
}

function renderSuburbContent({ slug, suburb, region, intro, logisticsLabel, nearby, clusterKey, intents, image, faqItems }) {
  if (hasPrioritySuburbProfile(slug)) return renderPrioritySuburb({ slug, suburb, image });
  const quoteHref = ['medindie', 'toorak-gardens'].includes(slug)
    ? '/contact-us/?move_scope=house-removal&property_type=house#quote-form'
    : '/contact-us/#quote-form';
  const cta = getSuburbCtaTheme(clusterKey);
  const supportProfile = getClusterSupportProfile(clusterKey);
  const startHere = getSuburbStartHere(slug);
  const complexityCards = buildSuburbComplexityCards({ suburb, logisticsLabel, clusterKey });
  const introParagraphs = buildSuburbIntroParagraphs({ slug, suburb, intro, logisticsLabel, nearby, clusterKey, supportProfile });
  const localInsights = buildSuburbLocalInsightParagraphs({ slug, suburb, logisticsLabel, nearby });
  const nearbyCards = nearby.map((item, index) => ({
    eyebrow: index === 0 ? 'Nearby suburb' : 'Compare the route',
    title: item.suburb,
    // Describes the move itself; naming "removalists in <neighbour>" here made suburb pages compete for each other's searches.
    copy: item.copy || `Moving between ${suburb} and ${item.suburb}? Include stairs, parking and access details for both addresses.`,
    href: item.href,
    cta: item.label,
  }));
  const localServiceCards = buildSuburbLocalServiceCards({ slug, suburb, intents });
  const serviceCards = buildSuburbServiceCards({ suburb, supportProfile, intents });
  const interstateCards = buildSuburbInterstateCards(suburb);
  const guideCards = [
    { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'removalist cost guide' },
    ...supportProfile.guides,
  ]
    .filter((item, index, items) => items.findIndex((candidate) => candidate.href === item.href) === index)
    .slice(0, 2)
    .map((item, index) => ({
    eyebrow: index === 0 ? 'Planning guide' : 'Planning guide',
    title: toTitle(item.label),
    copy: `Use this guide for access, timing, or quote preparation before booking.`,
    href: item.href,
    cta: item.label,
  }));
  const heroOverride = suburbHeroOverrides[slug] || {};
  const isSouthern = clusterKey.includes('southern') || clusterKey.includes('south') || ['glenelg', 'brighton', 'seaford', 'hallett-cove', 'somerton-park', 'hove', 'seacliff', 'christies-beach', 'port-noarlunga'].includes(slug);
  const isNorthern = clusterKey.includes('northern') || clusterKey.includes('north') || ['semaphore', 'largs-bay', 'west-lakes', 'port-adelaide', 'pennington', 'findon', 'seaton', 'fulham', 'kidman-park', 'henley-beach', 'grange'].includes(slug);

  const regionalHub = isSouthern
    ? { href: '/removalists-southern-adelaide/', label: 'Southern Adelaide service hub' }
    : isNorthern
      ? { href: '/removalists-northern-adelaide/', label: 'Northern Adelaide service hub' }
      : supportProfile.hubs[0] || { href: '/removalists-adelaide/', label: 'Review Adelaide removals' };

  return `<main id="main-content" data-generated-page="suburb-v5">
${renderPageHero({
  eyebrow: `Removalists ${suburb}`,
  title: heroOverride.title || `${suburb} removalists for ${logisticsLabel} and clearer Adelaide route planning`,
  lead: heroOverride.lead || `${suburb} moves work best when the route, the access pattern, and the inventory mix are reviewed together before the quote is approved.`,
  supporting: heroOverride.supporting || [
    `Check truck parking, stairs, lifts and the carrying distance at both properties before your ${suburb} move.`,
    `People comparing ${suburb} moves often want access notes, route context, and a moving quote before they book.`,
  ],
  points: buildSuburbHighlights({ suburb, logisticsLabel, clusterKey, nearby }),
  primaryCta: { href: quoteHref, label: cta },
  secondaryCta: { href: '/removalists-adelaide/', label: 'View Adelaide coverage' },
  image,
  breadcrumbs: [
    { href: '/', label: 'Home' },
    { href: '/removalists-adelaide/', label: 'Removalists Adelaide' },
    { label: suburb },
  ],
  pageType: 'suburb',
})}
${renderAeoAnswerBlock({
  module: 'suburb-aeo-answer',
  question: `What should I look for in ${suburb} removalists?`,
  answer: `Look for removalists in ${suburb} who check ${logisticsLabel}, property access, and inventory before quoting. Stairs, lifts and tight entries can affect the moving time and total cost.`,
  links: [
    { href: '/removalists-adelaide-prices/', label: 'Crew rates and charges' },
    { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'What affects moving time' },
    { href: '/contact-us/#quote-form', label: 'Request a quote' },
  ],
})}
${renderTextSection({
  module: 'local-intro',
  eyebrow: 'Local suburb brief',
  heading: `Planning your move in ${suburb}`,
  intro: `Tell us what needs moving and how we can reach both properties.`,
  paragraphs: introParagraphs.slice(0, 1),
})}
${renderSuburbMoveBrief(slug)}
${renderValueCardSection({
  module: 'local-service-summary',
  eyebrow: 'Local service summary',
  heading: `How ${suburb} jobs are scoped before move day`,
    intro: `The quote should reflect access and timing.`,
  cards: buildSuburbSummaryCards({ suburb, logisticsLabel, supportProfile, traits: buildSuburbTraits(logisticsLabel, clusterKey) }).slice(0, 1),
})}
${renderValueCardSection({
  module: 'logistics-access',
  eyebrow: 'Logistics and access',
  heading: `What usually changes the timing in ${suburb}`,
  intro: `Access notes, parking, and the order of operations matter more than the suburb name alone.`,
  cards: buildSuburbLogisticsCards({ suburb, logisticsLabel, clusterKey, nearby }).slice(0, 1),
})}
${renderValueCardSection({
  module: 'move-types',
  eyebrow: 'Move types',
  heading: `Common move briefs we support in ${suburb}`,
  intro: `Different route patterns call for different service emphasis, even inside the same suburb.`,
  cards: buildSuburbMoveTypeCards({ suburb, logisticsLabel, clusterKey }).slice(0, 1),
  soft: true,
})}
${renderTextSection({
  module: 'local-insights',
  eyebrow: 'Local insights',
  heading: `Access and property notes for ${suburb}`,
  intro: `${suburb} needs address-level notes because the crew size and the time needed depend on ${logisticsLabel}.`,
  paragraphs: localInsights,
})}
${renderHyperlocalAuthoritySection({ slug, suburb })}
${renderRouteCardSection({
  module: 'nearby-suburbs',
  eyebrow: 'Nearby suburbs',
  heading: `Compare ${suburb} with the most relevant nearby routes`,
  intro: `These nearby pages help when the booking covers multiple local areas or the suburb choice is still being narrowed.`,
  cards: nearbyCards,
})}
${renderRouteCardSection({
  module: 'related-services',
  eyebrow: 'Related services',
  heading: `Moving support for ${suburb}`,
  intro: `Find help for house moves, bulky furniture and packing, depending on what you need.`,
  cards: serviceCards,
  soft: true,
})}
${renderRouteCardSection({
  module: 'interstate-routes',
  eyebrow: 'Interstate routes',
  heading: `Interstate planning pages linked from ${suburb}`,
  intro: `If the move starts in ${suburb} but finishes interstate, check the route details before requesting a quote.`,
  cards: interstateCards,
})}
${localServiceCards.length > 0 ? renderRouteCardSection({
  module: 'local-service-pages',
  eyebrow: 'Suburb-specific services',
  heading: `Specialized ${suburb} Moving Options:`,
  intro: 'Keep the brief specific.',
  cards: localServiceCards,
}) : ''}
${renderRouteCardSection({
  module: 'related-guides',
  eyebrow: 'Related guides',
  heading: `Preparing for your ${suburb} move`,
  intro: `These guides answer the pre-quote questions that usually sit between research and booking approval.`,
  cards: guideCards.slice(0, 3),
})}
${renderValueCardSection({
  module: 'trust',
  eyebrow: 'Trust and planning',
  heading: `Why ${suburb} clients should choose a scoped move plan`,
  intro: `The trust signal on a suburb page should be practical: clear communication, careful handling, and a quote based on the real access conditions.`,
  cards: [
    {
      title: 'Experienced Adelaide movers',
      copy: `The team plans ${suburb} work around route, property type, parking, and item list.`,
    },
    {
      title: 'Careful furniture handling',
      copy: `Furniture, whitegoods, and fragile pieces are easier to protect when access is listed early.`,
    },
  ],
  soft: true,
})}
${renderFaqSectionBlock({
  module: 'suburb-faq',
  eyebrow: 'Local FAQ',
  heading: `Questions people ask before booking ${suburb} removalists`,
  intro: '',
  items: faqItems.slice(0, 5),
})}
${renderQuoteStrip({
  eyebrow: 'Ready to move',
  heading: `Send the ${suburb} route and we will scope it properly`,
  copy: `Include the origin, destination, property type and any access notes so the quote reflects your actual move.`,
  primaryCta: { href: quoteHref, label: 'Get My Moving Quote' },
  secondaryCta: regionalHub,
  pageType: 'suburb',
})}
</main>`;
}

function renderGuideContent({ slug, title, topic, canonical, image }) {
  const visibleTitle = cleanVisibleTitle(title);
  const support = getGuideSupportProfile(slug);
  const profile = guideLinkProfiles[slug] || guideLinkProfiles['moving-checklist-adelaide'];
  const intentProfile = getSeoV5IntentProfile(slug);
  const topicContent = getGuideTopicContent(slug);
  const extras = {
    'storage planning': 'Include storage unit access, staging order, and whether the load needs a short-term stop before final delivery.',
    'booking timing': 'Weekdays can be easier to book, while weekend demand usually needs a longer lead time.',
    'packing tips': 'Packing services Adelaide can help when fragile items or a full-room pack needs a cleaner sequence.',
    'apartment moves': 'Apartment lifts, loading windows, and building rules should be confirmed before move day.',
    'office preparation': 'Office relocations need restart timing, dock access, and staff coordination.',
    'suburb move prep': 'Suburb move prep works best when the access brief, inventory, and quote target are all aligned.',
    'cost guide': 'Removalists Adelaide pricing depends on access, inventory, stairs, and timing windows.',
    'moving checklist': 'This moving checklist helps Adelaide customers confirm the brief before booking.',
  };
  const serviceLinks = ensureLinkDepth(support.services, seoV5DefaultServiceLinks, 4);
  const suburbLinks = ensureLinkDepth(profile.suburbs, [...(support.hubs || []), ...seoV5DefaultSuburbLinks], 5);
  const guideLinks = ensureLinkDepth(
    profile.guides,
    seoV5DefaultGuideLinks.filter((item) => item.href !== `/adelaide-moving-guides/${slug}/`),
    4,
  );
  const serviceCards = serviceLinks.map((item, index) => ({
    eyebrow: index === 0 ? 'Service hub' : 'Moving service',
    title: toTitle(item.label),
    copy: `Service details, crew options and what to include when you request a quote.`,
    href: item.href,
    cta: item.label,
  }));
  const suburbCards = suburbLinks.map((item, index) => ({
    eyebrow: index === 0 ? 'Local route' : 'Suburb planning',
    title: toTitle(item.label),
    copy: `Local parking, access and property notes for moves in this part of Adelaide.`,
    href: item.href,
    cta: item.label,
  }));
  const guideCards = guideLinks.map((item, index) => ({
    eyebrow: index === 0 ? 'Next step' : 'Related planning',
    title: toTitle(item.label),
    copy: `Another practical guide for planning your move.`,
    href: item.href,
    cta: item.label,
  }));
  const adviceCards = topicContent?.cards || buildGuideAdviceCards(topic, slug);
  const faqItems = topicContent?.faq || buildGuideFaqItems({ title: visibleTitle, topic, slug });

  return `<main id="main-content" data-generated-page="guide-v5" data-seo-v5-intent-profile="${escapeAttribute(intentProfile?.primaryKeyword || topic)}">
${renderPageHero({
  eyebrow: 'Adelaide moving guide',
  title: visibleTitle,
    lead: topicContent?.lead || `Practical ${topic} advice for Adelaide moves, covering access, inventory, timing and what to include in a quote request.`,
  supporting: [
    intentProfile?.uniqueAngle || extras[topic] || 'Use these notes to prepare before requesting a quote.',
  ],
  points: [
    'Practical steps for Adelaide homes and apartments',
    'What to check before booking',
    'What details to include in your quote request',
  ],
  primaryCta: { href: '/contact-us/#quote-form', label: 'Get My Moving Quote' },
  secondaryCta: { href: '/adelaide-moving-guides/', label: 'Back to moving guides' },
  image,
  breadcrumbs: [
    { href: '/', label: 'Home' },
    { href: '/adelaide-moving-guides/', label: 'Adelaide Moving Guides' },
    { label: visibleTitle },
  ],
  pageType: 'guide',
})}
${renderGuideTocSection({ title: visibleTitle, intentProfile })}
${renderAeoAnswerBlock({
  module: 'guide-aeo-answer',
  question: topicContent ? `${visibleTitle}: the short answer` : `What matters most for ${topic}?`,
  answer: topicContent?.lead || `Access, inventory, timing and packing scope have the biggest effect on how a move is planned and priced. Note them before requesting a quote.`,
  links: [
    { href: '/contact-us/#quote-form', label: 'Request a quote' },
    { href: '/removalists-adelaide-prices/', label: 'Adelaide removalist prices' },
    ...(slug === 'how-to-choose-removalists-adelaide'
      ? [{ href: '/door-2-door-movers-alternative-adelaide/', label: 'ZQ Removals vs Door 2 Door Movers' }]
      : []),
  ],
  })}
${renderTextSection({
  id: 'guide-purpose',
  module: 'guide-purpose',
  eyebrow: 'Overview',
  heading: topicContent?.heading || `Planning ${topic} in Adelaide`,
  intro: topicContent?.intro || '',
  paragraphs: topicContent?.paragraphs || [
    `Most of the time on a move is decided before the truck arrives: how far items are carried, whether stairs or lifts are involved, how well everything is packed, and whether the date clashes with a busy period.`,
    `Use the checklist below to work through ${topic}, then include those details in your quote request so the crew size and time can be planned accurately.`,
  ],
})}
${renderValueCardSection({
  id: 'guide-practical-planning',
  module: 'guide-deep-advice',
  eyebrow: 'Practical planning',
  heading: topicContent ? 'Practical checklist' : `What to check for ${topic}`,
  intro: `Work through these points before moving day.`,
  cards: adviceCards,
  checkable: slug === 'moving-house-checklist-adelaide',
  soft: true,
})}
${['cost guide', 'accurate moving quotes', 'affordable moving costs removals'].includes(topic) ? renderQuoteModelComparison({ module: 'guide-quote-model-comparison' }) : ''}

${renderRouteCardSection({
  id: 'guide-service-paths',
  module: 'guide-services',
  eyebrow: 'Related services',
  heading: 'Services that fit this kind of move',
  intro: 'Service pages with rates, inclusions and what to send for a quote.',
  cards: serviceCards,
})}

${renderRouteCardSection({
  id: 'guide-suburb-context',
  module: 'guide-suburbs',
  eyebrow: 'Local moves',
  heading: 'Local area notes',
  intro: 'Parking, access and property types differ across Adelaide. These pages cover local conditions.',
  cards: suburbCards,
  soft: true,
})}

${renderRouteCardSection({
  id: 'guide-related-resources',
  module: 'guide-related',
  eyebrow: 'Keep planning',
  heading: 'Related moving guides',
  intro: 'More planning advice for Adelaide moves.',
  cards: guideCards,
})}
${renderFaqSectionBlock({
  id: 'guide-faq',
  module: 'guide-faq',
  eyebrow: 'Guide FAQ',
  heading: 'Questions about planning your move',
  intro: '',
  items: faqItems,
})}

${renderGuideAuthorBox()}

${renderQuoteStrip({
  id: 'guide-quote-next-step',
  eyebrow: 'Plan confirmed',
  heading: 'Ready to plan your move?',
  copy: 'Send your addresses, moving date, main furniture and access notes for a quote.',
  primaryCta: { href: '/contact-us/#quote-form', label: 'Get My Moving Quote' },
  secondaryCta: { href: '/adelaide-moving-guides/', label: 'All Guides' },
  pageType: 'guide',
})}
</main>`;
}

function renderGuideAuthorBox() {
  return `<section class="section section-soft" data-generated-module="guide-author-box">
  <div class="container" style="max-width: 800px; margin: 0 auto;">
    <div style="display: flex; gap: 1.5rem; align-items: flex-start; flex-wrap: wrap; background: var(--surface-light); border: 1px solid var(--border-on-light); border-radius: 12px; padding: 2rem; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);">
      <div style="flex-shrink: 0; width: 80px; height: 80px; border-radius: 50%; overflow: hidden; border: 2px solid var(--link-on-light); background: var(--surface-light-muted); display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem auto;">
        <span style="font-size: 2rem; font-weight: bold; color: var(--link-on-light);">ZQ</span>
      </div>
      <div style="flex: 1; min-width: min(100%, 16rem); text-align: left;">
        <span class="eyebrow" style="margin-bottom: 0.25rem; display: block; font-size: 0.8rem; letter-spacing: 0.05em; text-transform: uppercase;">Moving enquiries</span>
        <h3 style="margin: 0 0 0.5rem 0; font-size: 1.5rem; font-weight: bold; color: var(--heading-on-light);">ZQ Removals</h3>
        <p style="margin: 0 0 1rem 0; font-size: 1rem; line-height: 1.5; color: var(--text-muted-on-light);">
          Contact ZQ Removals to discuss your addresses, inventory, access and preferred moving date. Confirm requirements and applicable charges before booking.
        </p>
        <div class="inline-link-group" style="margin: 0; justify-content: flex-start; gap: 1rem; font-size: 0.85rem;">
          <a href="https://facebook.com/zqremovals" rel="noopener noreferrer" target="_blank" style="color: var(--link-on-light); text-decoration: none; font-weight: 600;">Facebook Profile</a>
          <span style="color: var(--text-muted-on-light);">|</span>
          <a href="{{google.profileUrl}}" rel="noopener noreferrer" target="_blank" style="color: var(--link-on-light); text-decoration: none; font-weight: 600;">Google Business Profile</a>
        </div>
      </div>
    </div>
  </div>
</section>`;
}

function renderQuoteModelComparison({ module = 'quote-model-comparison', soft = false } = {}) {
  return `<section class="section${soft ? ' section-soft' : ''}" data-generated-module="${escapeAttribute(module)}"><div class="container">
${renderSectionHeading('Rates and charges', 'Published ZQ Removals rates', 'Total cost depends on moving time, access, inventory and the agreed requirements.')}
<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable comparison table"><table><caption>Published truck and crew rates</caption><thead><tr><th scope="col">Truck and crew</th><th scope="col">Rate</th></tr></thead><tbody><tr><th scope="row">Small truck (crew confirmed with your quote)</th><td>${escapeHtml(movingRates.smallTruck)}</td></tr><tr><th scope="row">Large truck: 2 men + truck</th><td>${escapeHtml(movingRates.twoMenAndTruck)}</td></tr><tr><th scope="row">Large truck: 3 men + truck</th><td>${escapeHtml(movingRates.threeMenAndTruck)}</td></tr></tbody></table></div>
<p>${escapeHtml(movingRates.travelCharge)} Confirm moving time and applicable charges before booking.</p>
</div></section>`;
}

function renderAeoAnswerBlock({ module = 'aeo-answer', eyebrow = 'Quick answer', question, answer, support = [], links = [], soft = true }) {
  return `<section class="section${soft ? ' section-soft' : ''}" data-generated-module="${escapeAttribute(module)}" data-ai-overview-answer="true">
  <div class="container">
    <div class="section-heading">
      <span class="eyebrow">${escapeHtml(eyebrow)}</span>
      <h2>${escapeHtml(question)}</h2>
      <p>${escapeHtml(answer)}</p>
    </div>
    ${support.length > 0 ? `<div class="value-grid">
      ${support.map((item) => `<article class="value-card">
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.copy)}</p>
      </article>`).join('')}
    </div>` : ''}
    ${links.length > 0 ? `<div class="inline-link-group" style="margin-top: 1.5rem; justify-content: flex-start;">
      ${links.map((item) => `<a href="${escapeAttribute(normalizeInternalHref(item.href))}">${escapeHtml(item.label)}</a>`).join('')}
    </div>` : ''}
  </div>
</section>`;
}

function getCommercialAeoProfile(page) {
  const profiles = {
    ...zqServiceAeoProfiles,
    'removalist-cost-adelaide': {
      question: 'How much do removalists cost in Adelaide?',
      answer: 'Removalist cost in Adelaide depends on the route, access, inventory, truck needs, timing, and packing scope. A useful quote should review those details before giving a final moving option.',
    },
    'moving-quotes-adelaide': {
      question: 'What details help you get a better moving quote in Adelaide?',
      answer: 'A better Adelaide moving quote starts with pickup and delivery suburbs, property type, access notes, inventory, preferred date, and packing needs. Those details reduce guesswork and make moving quoting more reliable.',
    },
    'fixed-price-removalists-adelaide': {
      question: 'When is a moving removalist quote useful?',
      answer: 'A moving removalist quote is useful when the route, inventory, access, and timing details are clear before booking. Ask the team to estimate moving time and explain applicable charges after reviewing the details.',
    },
    'office-relocation-adelaide': {
      question: 'How should an Adelaide office relocation be planned?',
      answer: 'An Adelaide office relocation should be planned around downtime, building access, IT equipment, desks, files, and the restart order. The move brief should be confirmed before the booking is approved.',
    },
  };

  return profiles[page.slug] || {
    question: 'What should you confirm before booking?',
    answer: 'Confirm the route, access, inventory, timing, packing needs, and any heavy or fragile items before accepting a removalist quote. A clearer brief makes the move easier to scope and safer to schedule.',
  };
}

function renderHyperlocalAuthoritySection({ slug, suburb }) {
  const profile = hyperlocalProfilesV7[slug];
  if (!profile) {
    return '';
  }

  const links = [
    { href: '/removalists-adelaide/', label: 'Adelaide removalists hub' },
    { href: '/house-removals-adelaide/', label: 'House removals Adelaide' },
    { href: '/furniture-removalists-adelaide/', label: 'Furniture removalists Adelaide' },
    { href: '/packing-services-adelaide/', label: 'Packing services Adelaide' },
    { href: '/removalists-adelaide-prices/', label: 'Published crew rates' },
    { href: '/adelaide-moving-guides/prepare-house-move-adelaide/', label: 'House move preparation guide' },
    { href: '/contact-us/#quote-form', label: 'Request a moving quote' },
  ];

  return `${renderAeoAnswerBlock({
    module: 'hyperlocal-v7-answer',
    eyebrow: 'Hyper-local move planning',
    question: `What should you plan for when moving in ${suburb}?`,
    answer: `${suburb} moves should be planned around council context, access, parking, road timing, and property type rather than distance. ${profile.council} context and routes such as ${profile.context} can shape the quote brief.`,
    soft: false,
  })}
<section class="section section-soft" data-generated-module="hyperlocal-v7">
  <div class="container">
    ${renderSectionHeading(
      'Local authority framework',
      `${suburb} access, roads, and property context`,
      'These notes use broad public local context only. Exact parking approvals, building rules, and move windows still need to be confirmed for the specific address.',
    )}
    <div class="value-grid">
      <article class="value-card">
        <h3>Council and local context</h3>
        <p>${escapeHtml(`${profile.council}: ${profile.context}.`)}</p>
      </article>
      <article class="value-card">
        <h3>Access and parking considerations</h3>
        <p>${escapeHtml(profile.access)}</p>
      </article>
      <article class="value-card">
        <h3>Road and logistics considerations</h3>
        <p>${escapeHtml(profile.roads)}</p>
      </article>
      <article class="value-card">
        <h3>Common property types</h3>
        <p>${escapeHtml(profile.properties)}</p>
      </article>
    </div>
    <div class="inline-link-group" style="margin-top: 1.5rem; justify-content: flex-start;">
      ${links.map((item) => `<a href="${escapeAttribute(normalizeInternalHref(item.href))}">${escapeHtml(item.label)}</a>`).join('')}
    </div>
  </div>
</section>`;
}

function buildGuideAdviceCards(topic, slug = '') {
  const v5Cards = {
    'moving-cost-adelaide-2026': [
      {
        title: 'Separate quote factors from headline rates',
        copy: 'Access, stairs, lifts, parking, truck positioning, inventory volume, and packing scope usually matter more than a generic advertised price.',
      },
      {
        title: 'Ask what is included before comparing',
        copy: 'Travel, fuel, furniture blankets, cover wording, extra stops, heavy items, and after-hours timing should be clear before the quote is accepted.',
      },
      {
        title: 'Use hourly pricing when scope is clear',
        copy: 'Accurate addresses, property access and inventory details help estimate moving time and total cost.',
      },
      {
        title: 'Send evidence that reduces guesswork',
        copy: 'Photos, room counts, heavy-item notes, and building access rules help the quote reflect the actual Adelaide move rather than a broad estimate.',
      },
    ],
    'how-to-choose-removalists-adelaide': [
      {
        title: 'Check how the quote is scoped',
        copy: 'A reliable Adelaide removalist should ask about access, inventory, parking, stairs, lifts, route timing, and packing before confirming the move.',
      },
      {
        title: 'Look for practical moving requirements',
        copy: 'House, furniture, office, apartment, interstate, and packing work each need different planning, so choose the page and team that fit the real brief.',
      },
      {
        title: 'Avoid vague promises',
        copy: 'Unsupported guarantees, hidden fees, or unclear hourly inclusions are weaker than a written scope and a clear quote process.',
      },
      {
        title: 'Use local route knowledge',
        copy: 'CBD, coastal, northern, southern, eastern, and hills routes can all change parking, access, and timing assumptions.',
      },
    ],
    'fixed-price-vs-hourly-removalists-adelaide': [
      {
        title: 'Understand what hourly billing exposes',
        copy: 'Traffic, lifts, stairs, parking, long carries, and extra inventory can extend an hourly move if the scope is not clear.',
      },
      {
        title: 'Check moving time and charges',
        copy: 'A moving quote works best when both addresses, access details, inventory, packing, and timing are reviewed before booking.',
      },
      {
        title: 'Match the model to the risk',
        copy: 'Simple moves may suit hourly pricing, while access-sensitive or deadline-driven moves often benefit from a reviewed moving quote.',
      },
      {
        title: 'Keep the supplied brief accurate',
        copy: 'Transparent pricing depends on the supplied inventory and access matching the actual job on move day.',
      },
    ],
    'apartment-moving-checklist-adelaide': [
      {
        title: 'Confirm building rules first',
        copy: 'Service-lift bookings, loading dock rules, strata requirements, corridor protection, and move windows should be confirmed before the truck is scheduled.',
      },
      {
        title: 'Map the path from door to truck',
        copy: 'Corridors, stairs, lift size, parking distance, and shared entries can change labour more than the apartment size alone.',
      },
      {
        title: 'List bulky and fragile items separately',
        copy: 'Sofas, beds, mirrors, glass, appliances, and heavy items need more accurate dimensions and handling notes.',
      },
      {
        title: 'Prepare for timed loading',
        copy: 'Apartment windows are easier to keep when cartons are ready, lift access is booked, and priority rooms are sequenced.',
      },
    ],
    'packing-fragile-items-adelaide': [
      {
        title: 'Group fragile items by risk',
        copy: 'Glassware, mirrors, artwork, electronics, marble, lamps, and delicate furniture each need different wrapping and carton choices.',
      },
      {
        title: 'Avoid mixed heavy and fragile cartons',
        copy: 'Fragile boxes should stay manageable, labelled, and protected from weight pressure during stacking and loading.',
      },
      {
        title: 'Plan the load order early',
        copy: 'Fragile cartons and delicate furniture should be staged so they are not trapped under heavy or awkward items.',
      },
      {
        title: 'Use packing support when timing is compressed',
        copy: 'Professional packing can reduce move-day risk when there are many fragile items or a short preparation window.',
      },
    ],
    'last-minute-moving-adelaide': [
      {
        title: 'Call early and keep the brief complete',
        copy: 'Same-day or short-notice availability depends on crew schedule, route, inventory, access, and whether packing is needed.',
      },
      {
        title: 'Prioritise access details',
        copy: 'Parking, stairs, lifts, loading zones, and keys should be clarified first because they decide whether the urgent move is workable.',
      },
      {
        title: 'Separate must-move items',
        copy: 'When time is tight, identify essential furniture, whitegoods, boxes, documents, and fragile items before optional items.',
      },
      {
        title: 'Keep urgency factual',
        copy: 'Short-notice moves should be assessed subject to availability rather than promised without route and inventory review.',
      },
    ],
    'removalist-quote-checklist-adelaide': [
      {
        title: 'Start with the route and property types',
        copy: 'Pickup suburb, delivery suburb, apartment or house type, building rules, and preferred date create the base quote context.',
      },
      {
        title: 'List inventory in useful groups',
        copy: 'Room count, large furniture, whitegoods, fragile pieces, garage stock, outdoor items, and office equipment should be separated.',
      },
      {
        title: 'Record access constraints',
        copy: 'Stairs, lifts, loading docks, parking, carry distance, narrow entries, and heavy items can all change labour and timing.',
      },
      {
        title: 'Add packing and timing needs',
        copy: 'Packing support, settlement windows, after-hours access, storage stops, and delivery restrictions should be included before approval.',
      },
    ],
  };

  return v5Cards[slug] || [
    {
      title: 'Confirm access before comparing prices',
      copy: `Parking, stairs, lifts, loading zones, and carry distance all change how the move should be staffed and scheduled.`,
    },
    {
      title: 'Separate must-move items from nice-to-move items',
      copy: `Heavy furniture, fragile pieces, office equipment, outdoor items, and storage stock should be listed separately.`,
    },
    {
      title: 'Choose the right service path',
      copy: `Use the house, furniture, office, or interstate page that best matches the main risk in the move.`,
    },
    {
      title: 'Build a realistic booking window',
      copy: `Settlement timing, building rules, school traffic, coastal demand, and month-end pressure can all affect timing.`,
    },
  ];
}

function formatUniqueAngle(angle) {
  if (!angle) return '';
  const text = angle.trim().replace(/\.+$/, '');
  const match = text.match(/^([a-z]+)(.*)$/i);
  if (!match) return text;
  const word = match[1].toLowerCase();
  const rest = match[2];
  let participle = word;
  if (word.endsWith('ies')) {
    participle = word.slice(0, -3) + 'ying';
  } else if (word === 'focuses') {
    participle = 'focusing';
  } else if (word.endsWith('es')) {
    participle = word.slice(0, -2) + 'ing';
  } else if (word.endsWith('s')) {
    participle = word.slice(0, -1) + 'ing';
  }
  return `${participle}${rest}`;
}

function buildGuideFaqItems({ title, topic, slug = '' }) {
  const intentProfile = seoV5GuideProfiles[slug];
  const firstAnswer = intentProfile
    ? `This guide supports ${intentProfile.searchIntent} by ${formatUniqueAngle(intentProfile.uniqueAngle)}. Include access, inventory, property type, parking, stairs, lifts, and any packing or timing requirements in the quote brief.`
    : `It helps you provide the details that change labour and timing: access, inventory, property type, parking, stairs, lifts, and whether packing or storage is part of the move.`;

  return [
    {
      question: `How does this ${topic} guide help me get a better quote?`,
      answer: firstAnswer,
    },
    {
      question: `Should I use this guide before contacting ZQ Removals?`,
      answer: `Yes. You can use ${title} to tighten the brief first, then send the key details through the quote form or call if the move is urgent.`,
    },
    {
      question: `What service page should I read after this ${topic} guide?`,
      answer: `Use the service page that matches the main risk in the move: house removals for residential jobs, furniture removals for bulky pieces, office removals for business moves, or interstate removals for long-distance routes.`,
    },
    {
      question: `Do Adelaide suburb conditions change this advice?`,
      answer: `Yes. CBD, coastal, northern, southern, eastern, and hills suburbs can all create different access, parking, and timing issues, so local suburb pages are useful once the route is known.`,
    },
    {
      question: `Can I request a moving quote after using this guide?`,
      answer: `Yes. Include the addresses, property types, move date, access notes, large items, and any packing needs so the quote can be scoped around the actual move.`,
    },
  ];
}

function renderCommercialContent(page, canonical, image) {
  if (['moving-company-adelaide', 'removalists-adelaide-prices', 'cheap-removalists-adelaide', 'same-day-removalists-adelaide'].includes(page.slug)) return renderPriorityCommercial(page, image);
  const sameDay = page.slug === 'same-day-removalists-adelaide';
  const profile = commercialLinkProfiles[page.slug] || commercialLinkProfiles['cheap-removalists-adelaide'];
  const visibleTitle = cleanVisibleTitle(page.title);
  const visibleTitleLower = visibleTitle.split(' ').map((word) => (/^(Adelaide|CBD|SA|NSW|VIC|QLD|WA|ACT|NT|TAS)$/.test(word) ? word : word.toLowerCase())).join(' ');
  const intentProfile = buildCommercialIntentProfile(page);
  const serviceLinks = ensureLinkDepth(profile.services, seoV5DefaultServiceLinks, 6);
  const suburbLinks = ensureLinkDepth(profile.suburbs, seoV5DefaultSuburbLinks, 6);
  const guideLinks = ensureLinkDepth(profile.guides, seoV5DefaultGuideLinks, 4);
  const siblingLinks = ensureLinkDepth(profile.siblings, seoV5DefaultServiceLinks, 4);
  const aeoProfile = getCommercialAeoProfile(page);
  const serviceCards = serviceLinks.map((item, index) => ({
    eyebrow: index === 0 ? 'Core service' : 'Related service',
    title: toTitle(item.label),
    copy: 'Review this service if the move needs matching crew, access, inventory, or timing support.',
    href: item.href,
    cta: item.label,
  }));
  const suburbCards = suburbLinks.map((item, index) => ({
    eyebrow: index === 0 ? 'Suburb route' : 'Local access',
    title: toTitle(item.label),
    copy: `Use this suburb route when local access, parking, stairs, or building type are central to the move.`,
    href: item.href,
    cta: item.label,
  }));
  const guideCards = guideLinks.map((item, index) => ({
    eyebrow: index === 0 ? 'Planning guide' : 'Planning guide',
    title: toTitle(item.label),
    copy: `Practical planning advice before you book.`,
    href: item.href,
    cta: item.label,
  }));
  const siblingCards = siblingLinks.map((item, index) => ({
    eyebrow: index === 0 ? 'Related moving advice' : 'Moving advice',
    title: toTitle(item.label),
    copy: `This related page helps when the job scope changes after the first quote review.`,
    href: item.href,
    cta: item.label,
  }));

  return `<main id="main-content" data-generated-page="money-v5" data-seo-v5-intent-profile="${escapeAttribute(intentProfile.primaryKeyword)}">
${renderPageHero({
  eyebrow: 'Adelaide move planning',
  title: visibleTitle,
  lead: page.hero,
  supporting: [
    page.sections[0],
    page.sections[1],
  ],
  points: buildCommercialHighlights(page),
  primaryCta: sameDay ? { href: 'tel:+61433819989', label: 'Call to check availability' } : { href: '/contact-us/#quote-form', label: 'Get My Moving Quote' },
  secondaryCta: sameDay ? { href: '/contact-us/#quote-form', label: 'Send move details' } : { href: '/removalists-adelaide/', label: 'Review Adelaide removals' },
  image,
  breadcrumbs: [
    { href: '/', label: 'Home' },
    { label: visibleTitle },
  ],
  pageType: 'money',
})}
${renderAeoAnswerBlock({
  module: 'commercial-aeo-answer',
  question: aeoProfile.question,
  answer: aeoProfile.answer,
  links: [
    { href: '/removalists-adelaide-prices/', label: 'Adelaide removalist prices' },
    { href: '/contact-us/#quote-form', label: 'Request a quote' },
  ],
})}
${renderSemrushQuoteSupport(page)}
${renderValueCardSection({
  module: 'commercial-intent-profile',
  eyebrow: 'Compare the right scope',
  heading: 'Compare quotes on the same scope',
  intro: 'Use the route, access, inventory, timing, and packing details to compare quotes on the same scope.',
  cards: [
    {
      title: 'What to compare',
      copy: `${intentProfile.uniqueAngle.replace(/\.+$/, '')}.`,
    },
    {
      title: 'Prepare the quote brief',
      copy: `${intentProfile.conversionCTA}: send the route, access, inventory, timing, and packing details so the quote reflects the real job.`,
    },
    {
      title: 'Moving costs',
      copy: ratesCopyForPath(canonical),
    },
  ],
  soft: true,
})}
${renderTextSection({
  ratePath: canonical,
  module: 'commercial-intro',
  eyebrow: 'Move fit',
  heading: 'What to check before you request a quote',
  intro: 'Access, inventory and timing shape the crew and the time needed.',
  paragraphs: page.sections,
})}
${Array.isArray(page.processSteps) && page.processSteps.length > 0 ? renderTimelineSection({
  module: 'commercial-process',
  eyebrow: 'How the review works',
  heading: 'The steps we use before estimating moving time',
  intro: 'Manual review keeps the quote tied to the real job, not a rushed guess.',
  steps: page.processSteps,
  soft: true,
}) : ''}
${renderValueCardSection({
  module: 'commercial-factors',
  eyebrow: 'What changes the quote',
  heading: 'The main factors that shape this service',
  intro: 'These details explain what can make the move simpler or more complex before you submit an enquiry.',
  cards: buildCommercialFactorCards(page),
  soft: true,
})}
${['cheap-removalists-adelaide', 'affordable-removalists-adelaide', 'removalist-cost-adelaide', 'moving-quotes-adelaide', 'fixed-price-removalists-adelaide', 'budget-removalists-adelaide'].includes(page.slug) ? renderQuoteModelComparison({ module: 'commercial-quote-model-comparison' }) : ''}
${renderRouteCardSection({
  module: 'commercial-services',
  eyebrow: 'Related services',
  heading: 'Help for your move',
  intro: 'Choose the service page that best matches the move before sending the quote details.',
  cards: serviceCards,
})}
${renderRouteCardSection({
  module: 'commercial-suburbs',
  eyebrow: 'Local route planning',
  heading: 'Adelaide areas with useful access context',
  intro: 'These suburb pages help when the quote needs local parking, stairs, lift, or building-access detail.',
  cards: suburbCards,
  soft: true,
})}
${renderRouteCardSection({
  module: 'commercial-guides',
  eyebrow: 'Planning guides',
  heading: 'Planning guides for this kind of move',
  intro: 'Practical advice on access, packing, timing and costs.',
  cards: guideCards,
})}
${renderRouteCardSection({
  module: 'commercial-siblings',
  eyebrow: 'Related services',
  heading: 'Other moving services',
  intro: 'Compare related options if your move involves different timing, access or inventory.',
  cards: siblingCards,
  soft: true,
})}
${renderFaqSectionBlock({
  module: 'commercial-faq',
  eyebrow: 'Questions',
  heading: `Questions people ask about ${visibleTitleLower}`,
  intro: '',
  items: page.faq,
})}
${renderQuoteStrip({
  eyebrow: 'Ready to book',
  heading: `Send the details for ${visibleTitleLower}`,
  copy: 'Include the addresses, property type, preferred timing and access notes so the quote reflects your actual move.',
  primaryCta: { href: '/contact-us/#quote-form', label: 'Get My Moving Quote' },
  secondaryCta: { href: '/removalists-adelaide/', label: 'Review Adelaide removals' },
  pageType: 'money',
})}
</main>`;
}

function slugify(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function toTitle(value) {
  return String(value || '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (match) => match.toUpperCase());
}

function renderLinkListItems(items = []) {
  return items
    .map((item) => `<li><a href="${escapeAttribute(normalizeInternalHref(item.href))}">${item.label}</a></li>`)
    .join('');
}

const MIN_SUBURB_RING_MEMBERS = 5;

// Suburbs in a cluster with fewer than MIN_SUBURB_RING_MEMBERS live pages are never reached by
// the cluster ring of other suburbs. Give each of them three inbound links from live suburbs in
// the same region group so no live suburb page depends on the hub alone.
let smallClusterInboundCache = null;
function getSmallClusterInboundSources(targetSlug) {
  if (!smallClusterInboundCache) {
    smallClusterInboundCache = new Map();
    const live = suburbData
      .map(([memberSlug, , , memberClusterKey]) => ({ slug: memberSlug, clusterKey: normalizeClusterKey(memberClusterKey) }))
      .filter((item) => isLiveSuburbSlug(item.slug));
    const liveByCluster = new Map();
    for (const item of live) {
      liveByCluster.set(item.clusterKey, (liveByCluster.get(item.clusterKey) || 0) + 1);
    }
    const byGroup = new Map();
    for (const item of live) {
      const groupKey = getSuburbDirectoryGroupKey(item.clusterKey);
      if (!byGroup.has(groupKey)) byGroup.set(groupKey, []);
      byGroup.get(groupKey).push(item);
    }
    for (const members of byGroup.values()) {
      members.sort((x, y) => x.slug.localeCompare(y.slug));
      const small = members.filter((item) => (liveByCluster.get(item.clusterKey) || 0) < MIN_SUBURB_RING_MEMBERS);
      const large = members.filter((item) => (liveByCluster.get(item.clusterKey) || 0) >= MIN_SUBURB_RING_MEMBERS);
      small.forEach((target, index) => {
        const sources = [];
        for (let step = 0; step < Math.min(3, large.length); step += 1) {
          sources.push(large[(index * 3 + step) % large.length].slug);
        }
        for (const sourceSlug of sources) {
          if (!smallClusterInboundCache.has(sourceSlug)) smallClusterInboundCache.set(sourceSlug, []);
          smallClusterInboundCache.get(sourceSlug).push(target.slug);
        }
      });
    }
  }
  return smallClusterInboundCache.get(targetSlug) || [];
}

function getSuburbPeerLinks(slug, clusterKey, templateNearby = [], limit = 4) {
  if (SUBURB_LINK_COPY[slug]) {
    return buildNeighbourItems(SUBURB_LINK_COPY[slug]).slice(0, limit);
  }
  const normalizedClusterKey = normalizeClusterKey(clusterKey);
  // Walk the ring of suburbs that still have a live page. Counting suburbs folded away by a
  // verified redirect used the ring slots on pages that are then dropped, which left some
  // live suburb pages with a single inbound link.
  const members = (suburbsByClusterKey.get(normalizedClusterKey) || [])
    .filter((item) => item.slug === slug || isLiveSuburbSlug(item.slug));
  // A cluster with only a few live pages cannot give each of them enough neighbours, so widen the
  // ring to the other live suburbs in the same region group.
  if (members.length < MIN_SUBURB_RING_MEMBERS) {
    const groupKey = getSuburbDirectoryGroupKey(normalizedClusterKey);
    const known = new Set(members.map((item) => item.slug));
    for (const [memberSlug, suburb, region, memberClusterKey, logisticsLabel] of suburbData) {
      if (!known.has(memberSlug) && isLiveSuburbSlug(memberSlug) && getSuburbDirectoryGroupKey(memberClusterKey) === groupKey) {
        members.push({ slug: memberSlug, suburb, region, clusterKey: normalizeClusterKey(memberClusterKey), logisticsLabel });
      }
    }
  }
  const currentIndex = members.findIndex((item) => item.slug === slug);
  const slugs = [];

  if (currentIndex >= 0 && members.length > 1) {
    for (const offset of [1, -1, 2, -2, 3, -3]) {
      const member = members[(currentIndex + offset + members.length) % members.length];
      if (member?.slug && member.slug !== slug) {
        slugs.push(member.slug);
      }
    }
  }

  for (const name of templateNearby) {
    const match = suburbDataByName.get(name);
    if (match && match.slug !== slug) {
      slugs.push(match.slug);
    }
  }

  for (const fallbackSlug of ['north-adelaide', 'prospect', 'norwood', 'glenelg', 'marion', 'mawson-lakes', 'salisbury', 'modbury', 'henley-beach']) {
    if (fallbackSlug !== slug) {
      slugs.push(fallbackSlug);
    }
  }

  const inboundItems = buildNeighbourItems(SUBURB_INBOUND_COPY[slug] || []);
  // Skip suburbs whose page is folded into another URL by a verified redirect, so no card
  // carries a suburb label while pointing at a different page.
  const peerItems = [...new Set(slugs)]
    .filter((peerSlug) => !VERIFIED_REDIRECT_SOURCE_PATHS.has(`/removalists-${peerSlug}/`))
    .map((peerSlug, index) => {
      const suburb = suburbDataBySlug.get(peerSlug);
      return {
        href: `/removalists-${peerSlug}/`,
        label: getSuburbLinkLabel(suburb?.suburb || toTitle(peerSlug), index),
        suburb: suburb?.suburb || toTitle(peerSlug),
      };
    });
  // Keep every existing peer link and add the curated inbound links on top, so no other page loses its inbound link.
  const keptPeers = peerItems.slice(0, limit);
  for (const extraSlug of getSmallClusterInboundSources(slug)) {
    if (!peerItems.some((item) => item.href === `/removalists-${extraSlug}/`)) {
      const suburb = suburbDataBySlug.get(extraSlug);
      keptPeers.push({
        href: `/removalists-${extraSlug}/`,
        label: `${suburb?.suburb || toTitle(extraSlug)} removals`,
        suburb: suburb?.suburb || toTitle(extraSlug),
      });
    }
  }
  const keptHrefs = new Set(keptPeers.map((item) => item.href));
  return [...keptPeers, ...inboundItems.filter((item) => !keptHrefs.has(item.href))];
}

function getSuburbLinkLabel(suburb, index) {
  const variants = [
    `${suburb} removals`,
    `moving support in ${suburb}`,
    `${suburb} move planning`,
    `see ${suburb} suburb details`,
    `removalists near ${suburb}`,
    `${suburb} local logistics`,
    `planning ${withArticle(suburb)} relocation`,
    `${suburb} house move quotes`,
  ];
  return variants[index % variants.length];
}

function getClusterSupportProfile(clusterKey) {
  const normalizedClusterKey = normalizeClusterKey(clusterKey);

  if (['CBD', 'CBD fringe', 'inner east', 'eastern', 'eastern hills', 'north-adelaide'].includes(normalizedClusterKey)) {
    return {
      hubs: [
        { href: '/removalists-adelaide-cbd/', label: 'Adelaide CBD removals hub' },
        { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
        { href: '/removalists-north-adelaide/', label: 'North Adelaide service hub' },
      ],
      services: [
        { href: '/apartment-removalists-adelaide/', label: 'apartment removalists for city towers' },
        { href: '/office-relocation-adelaide/', label: 'office relocation planning' },
        { href: '/packing-services-adelaide/', label: 'packing and protection services' },
        { href: '/interstate-removals-adelaide/', label: 'interstate removals from CBD' },
      ],
      guides: [
        { href: '/adelaide-moving-guides/apartment-moving-tips-adelaide/', label: 'apartment moving tips' },
        { href: '/adelaide-moving-guides/apartment-lift-bookings-adelaide/', label: 'apartment lift booking guide' },
        { href: '/adelaide-moving-guides/office-access-planning-adelaide-cbd/', label: 'CBD office access guide' },
        { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'Adelaide removalist cost guide' },
      ],
    };
  }

  if (['coastal', 'southern coastal'].includes(normalizedClusterKey)) {
    return {
      hubs: [
        { href: '/removalists-glenelg/', label: 'Glenelg local service hub' },
        { href: '/removalists-southern-adelaide/', label: 'southern Adelaide coastal hub' },
        { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
      ],
      services: [
        { href: '/house-removals-adelaide/', label: 'house removals for coastal homes' },
        { href: '/furniture-removalists-adelaide/', label: 'specialist furniture handling' },
        { href: '/packing-services-adelaide/', label: 'packing support for coastal homes' },
        { href: '/interstate-removals-adelaide/', label: 'interstate removals coastal' },
      ],
      guides: [
        { href: '/adelaide-moving-guides/coastal-moving-access-adelaide/', label: 'coastal moving access guide' },
        { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'removalist cost guide' },
        { href: '/adelaide-moving-guides/prepare-house-move-adelaide/', label: 'house move preparation guide' },
      ],
    };
  }

  if (['southern', 'south-west', 'inner south', 'hills'].includes(normalizedClusterKey)) {
    return {
      hubs: [
        { href: '/removalists-southern-adelaide/', label: 'southern Adelaide removals hub' },
        { href: '/removalists-marion/', label: 'Marion service hub' },
        { href: '/removalists-morphett-vale/', label: 'Morphett Vale removalists' },
      ],
      services: [
        { href: '/house-removals-adelaide/', label: 'family home house removals' },
        { href: '/packing-services-adelaide/', label: 'packing support for larger homes' },
        { href: '/furniture-removalists-adelaide/', label: 'furniture removalists southern suburbs' },
      ],
      guides: [
        { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'Adelaide removalist costs' },
        { href: '/adelaide-moving-guides/suburb-move-preparation-adelaide/', label: 'suburb move preparation' },
        { href: '/adelaide-moving-guides/prepare-house-move-adelaide/', label: 'house move preparation guide' },
      ],
    };
  }

  if (['northern', 'northern fringe', 'north-eastern', 'inner north', 'west-north'].includes(normalizedClusterKey)) {
    return {
      hubs: [
        { href: '/removalists-northern-adelaide/', label: 'northern Adelaide removals hub' },
        { href: '/removalists-salisbury/', label: 'Salisbury planning hub' },
        { href: '/removalists-elizabeth/', label: 'Elizabeth removalists' },
      ],
      services: [
        { href: '/house-removals-adelaide/', label: 'house removals northern Adelaide' },
        { href: '/cheap-removalists-adelaide/', label: 'budget-friendly removals' },
        { href: '/packing-services-adelaide/', label: 'packing services northern Adelaide' },
        { href: '/interstate-removals-adelaide/', label: 'interstate departures north' },
      ],
      guides: [
        { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'removalist cost guide' },
        { href: '/adelaide-moving-guides/suburb-move-preparation-adelaide/', label: 'suburb move preparation' },
        { href: '/adelaide-moving-guides/packing-checklist-adelaide/', label: 'packing checklist guide' },
      ],
    };
  }

  if (['western', 'inner west'].includes(normalizedClusterKey)) {
    return {
      hubs: [
        { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
        { href: '/removalists-southern-adelaide/', label: 'southern Adelaide hub' },
        { href: '/removalists-northern-adelaide/', label: 'northern Adelaide hub' },
      ],
      services: [
        { href: '/office-relocation-adelaide/', label: 'office relocation services' },
        { href: '/same-day-removalists-adelaide/', label: 'same-day local removalists' },
        { href: '/packing-services-adelaide/', label: 'packing and protection' },
        { href: '/furniture-removalists-adelaide/', label: 'furniture handling western suburbs' },
      ],
      guides: [
        { href: '/adelaide-moving-guides/office-relocation-preparation-adelaide/', label: 'office relocation preparation' },
        { href: '/adelaide-moving-guides/apartment-moving-tips-adelaide/', label: 'apartment moving tips' },
        { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'Adelaide removalist cost guide' },
      ],
    };
  }

  return {
    hubs: [
      { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
      { href: '/interstate-removals-adelaide/', label: 'interstate removals hub' },
    ],
    services: [
      { href: '/house-removals-adelaide/', label: 'house removals in Adelaide' },
      { href: '/packing-services-adelaide/', label: 'packing services in Adelaide' },
      { href: '/furniture-removalists-adelaide/', label: 'furniture removalists in Adelaide' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/moving-checklist-adelaide/', label: 'moving checklist guide' },
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'removalist cost guide' },
      { href: '/adelaide-moving-guides/how-long-moves-take-adelaide/', label: 'move timing guide' },
    ],
  };
}

function getInterstateSupportProfile(routeSlug) {
  const allRoutes = [
    { href: '/adelaide-to-melbourne-removalists/', label: 'Adelaide to Melbourne removalists' },
    { href: '/adelaide-to-sydney-removalists/', label: 'Adelaide to Sydney removalists' },
    { href: '/adelaide-to-western-sydney-removalists/', label: 'Adelaide to Western Sydney' },
    { href: '/adelaide-to-smithfield-nsw-removalists/', label: 'Adelaide to Smithfield NSW' },
    { href: '/adelaide-to-brisbane-removals/', label: 'Adelaide to Brisbane' },
    { href: '/adelaide-to-canberra-removals/', label: 'Adelaide to Canberra' },
    { href: '/adelaide-to-perth-removals/', label: 'Adelaide to Perth' },
    { href: '/adelaide-to-queensland-removals/', label: 'Adelaide to Queensland' },
    { href: '/sydney-to-adelaide-removalists/', label: 'Sydney to Adelaide removalists' },
    { href: '/melbourne-to-adelaide-removalists/', label: 'Melbourne to Adelaide removalists' },
  ];

  return {
    hubs: [
      { href: '/interstate-removals-adelaide/', label: 'interstate removals hub' },
      { href: '/removalists-adelaide/', label: 'Adelaide removals hub' },
    ],
    services: [
      { href: '/services/interstate-removals-adelaide/', label: 'interstate removals service' },
      { href: '/packing-services-adelaide/', label: 'full packing and protection' },
      { href: '/furniture-removalists-adelaide/', label: 'specialist furniture handling' },
      { href: '/office-removals-adelaide/', label: 'interstate office relocations' },
      { href: '/moving-quotes-adelaide/', label: 'moving quotes Adelaide' },
      { href: '/fixed-price-removalists-adelaide/', label: 'moving removalists Adelaide' },
    ],
    guides: [
      { href: '/adelaide-moving-guides/interstate-moving-checklist-adelaide/', label: 'interstate moving checklist' },
      { href: '/adelaide-moving-guides/how-long-moves-take-adelaide/', label: 'interstate timing guide' },
      { href: '/adelaide-moving-guides/removalists-cost-adelaide/', label: 'interstate cost factors' },
    ],
    siblings: allRoutes.filter(r => !r.href.includes(routeSlug)),
  };
}
