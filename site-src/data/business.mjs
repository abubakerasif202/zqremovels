import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { callOutHours, CALL_OUT_HALF_HOURS, formatMoney, incExPhrase, minimumBookingHours, priceLines } from './pricing-math.mjs';

const googleProfileUrl = 'https://share.google/afUxDQxO7PBWGSsxP';
const googleReviewUrl = 'https://g.page/r/Cb5kWH_Fcs9LEBM/review';
// Google Maps listing for "ZQ Removals Adelaide" (owner-supplied share link maps.app.goo.gl/jFEKZGFdYLNTEPec6),
// stored in its stable CID form so the URL carries no session or tracking parameters.
const googleMapsUrl = 'https://www.google.com/maps?cid=5462711065594324158';

export const businessIdentity = {
  name: 'ZQ Removals',
  // The name shown on the Google Business Profile; used for the MovingCompany entity so schema matches the listing.
  listingName: 'ZQ Removals Adelaide',
  siteUrl: 'https://zqremovalsadelaide.com.au',
  email: 'admin@zqremovalsadelaide.com.au',
  phone: {
    display: '0433 819 989',
    tel: '+61433819989',
    machine: '0433819989',
  },
  abn: {
    formatted: '97 954 095 119',
    machine: '97 954 095 119',
    verificationUrl: null,
    note: 'ABN is owner-provided; public ABR link is withheld until owner verification confirms the external record.',
  },
  address: {
    locality: 'Andrews Farm',
    region: 'SA',
    postalCode: '5114',
    country: 'AU',
  },
  serviceAreas: [
    'Adelaide',
    'South Australia',
    'Adelaide CBD',
    'Northern suburbs',
    'Southern suburbs',
    'Coastal suburbs',
    'Interstate Australia',
  ],
  mapsUrl: googleMapsUrl,
  socialProfiles: [
    googleProfileUrl,
    'https://facebook.com/zqremovals',
  ],
  defaultOgImagePath: '/zq-removals-social-share.webp',
  defaultLogoPath: '/brand-logo.webp',
};

// Rating and review count come from google-reviews.json, which scripts/update-google-reviews.mjs refreshes from the
// Google Places API. The fallback below is used only if that file is missing or invalid.
const googleReviewsFallback = { rating: 5.0, reviewCount: 100 };

// Astro bundles this module for prerendering, so `import.meta.url` can point into the bundle where the JSON file does
// not exist. Try the project-root path as well so Astro-rendered pages use the refreshed data instead of the fallback.
const googleReviewsFileCandidates = [
  new URL('./google-reviews.json', import.meta.url),
  pathToFileURL(path.join(process.cwd(), 'site-src', 'data', 'google-reviews.json')),
];

function readGoogleReviewsData() {
  for (const file of googleReviewsFileCandidates) {
    try {
      const data = JSON.parse(readFileSync(file, 'utf8'));
      const rating = Number(data.rating);
      const reviewCount = Number(data.reviewCount);
      if (rating >= 1 && rating <= 5 && Number.isInteger(reviewCount) && reviewCount > 0) {
        return { rating, reviewCount, fetchedAt: String(data.fetchedAt || ''), source: String(data.source || '') };
      }
    } catch {
      // Try the next candidate, then fall through to the fallback values.
    }
  }
  return { ...googleReviewsFallback, fetchedAt: '', source: 'fallback' };
}

const googleReviewsData = readGoogleReviewsData();

export const googleReviews = {
  rating: googleReviewsData.rating,
  reviewCount: googleReviewsData.reviewCount,
  profileUrl: googleProfileUrl,
  reviewUrl: googleReviewUrl,
  lastVerifiedSource: `${googleReviewsData.source} ${googleReviewsData.fetchedAt}`.trim(),
};

export const googleReviewCards = [
  {
    reviewer: 'Rakib Rafi',
    excerpt:
      'Great service. They helped move my house a long way from Adelaide, almost 450km away. No scratch or damage to any of my furnitures. Better than compititors.',
  },
  {
    reviewer: 'coline tangai',
    excerpt: 'Very helpful and kind.',
  },
  {
    reviewer: 'Wayne Rowe (Wayno)',
    excerpt: 'Very efficient, on time and affordable. Friendly staff who made the move seem easy.',
  },
];

export const businessIdentifiers = {
  abnFormatted: businessIdentity.abn.formatted,
  abnMachine: businessIdentity.abn.machine,
};

export { formatMoney, gstOnExCents, incExPhrase, priceLines } from './pricing-math.mjs';

// The single pricing source. Owner-confirmed 2026-11-30: the advertised package rates EXCLUDE GST. They are held as
// whole ex-GST cents per 30 minutes; GST, GST-inclusive amounts, hourly rates and the call-out charge are derived.
// The small truck is a published package (owner-confirmed 2026-11-21); its crew is confirmed when the quote is prepared.
export const RATE_EX_GST_CENTS = Object.freeze({ small: 6500, large2: 7500, large3: 8900 });

const PACKAGE_LABELS = Object.freeze({
  small: { name: 'Small truck', formName: 'Small truck', crew: 'crew confirmed with quote' },
  large2: { name: '2 men and a truck', formName: '2 Men + Truck', crew: '2 movers' },
  large3: { name: '3 men and a truck', formName: '3 Men + Truck', crew: '3 movers' },
});

// For each package: halfHour, hourly and callOut as { ex, gst, inc } cents.
export const ratePackages = Object.freeze(Object.fromEntries(Object.entries(RATE_EX_GST_CENTS).map(([key, exCents]) => {
  const hourly = priceLines(exCents * 2);
  // minimum: the 3-hour minimum plus the 1-hour call-out fee, i.e. four hours at the hourly rate. Same formula as
  // calculateMovingEstimate().minimum; hourly moving bookings only, never individually assessed or clearance work.
  const minimum = priceLines(exCents * (minimumBookingHours * 2 + CALL_OUT_HALF_HOURS));
  return [key, Object.freeze({ key, ...PACKAGE_LABELS[key], halfHour: priceLines(exCents), hourly, callOut: priceLines(exCents * CALL_OUT_HALF_HOURS), minimum })];
})));

const { small, large2, large3 } = ratePackages;
const money = (cents) => formatMoney(cents);
const halfHourPhrase = (pack) => incExPhrase(pack.halfHour, 'per 30 minutes');
const hourlyPhrase = (pack) => incExPhrase(pack.hourly, 'per hour');
// Compact form for form options and price panels: "$71.50 / 30 min inc GST ($65 ex GST)".
const compactPhrase = (pack) => incExPhrase(pack.halfHour, '/ 30 min');

const policyFull = `All hourly moving bookings have a minimum charge of ${minimumBookingHours} hours, plus a ${callOutHours}-hour call-out fee. Additional moving time is charged at the applicable rate.`;
const policyCompact = `${minimumBookingHours}-hour minimum + ${callOutHours}-hour call-out fee.`;
const minimumTotalCopy = `Minimum total charge: equivalent to ${minimumBookingHours + callOutHours} hours at your selected hourly rate.`;
const travelCharge = `${policyFull} The call-out fee is one hour of the selected rate (${money(small.callOut.inc)}, ${money(large2.callOut.inc)} or ${money(large3.callOut.inc)} inc GST).`;
// Large-truck contexts (office, interstate, piano and other individually assessed work) never quote the small truck.
const largeTruckTravelCharge = `For hourly moving bookings: ${policyCompact} The call-out fee is one hour of the selected large-truck rate (${money(large2.callOut.inc)} or ${money(large3.callOut.inc)} inc GST). Individually assessed work follows the written quote.`;

const publishedRates = {
  smallTruck: halfHourPhrase(small),
  twoMenAndTruck: halfHourPhrase(large2),
  threeMenAndTruck: halfHourPhrase(large3),
  smallTruckHourly: hourlyPhrase(small),
  twoMenAndTruckHourly: hourlyPhrase(large2),
  threeMenAndTruckHourly: hourlyPhrase(large3),
  smallTruckCompact: compactPhrase(small),
  twoMenAndTruckCompact: compactPhrase(large2),
  threeMenAndTruckCompact: compactPhrase(large3),
  // Inc-GST-only short forms for titles and meta descriptions (S2: snippets quote the GST-inclusive figure).
  smallTruckShort: `${money(small.halfHour.inc)}/30 Min inc GST`,
  twoMenAndTruckShort: `${money(large2.halfHour.inc)}/30 min inc GST`,
  threeMenAndTruckShort: `${money(large3.halfHour.inc)}/30 min inc GST`,
  // Bare amounts for price panels that style the two figures separately. An *Ex amount is only ever rendered in the
  // same element as its *Inc amount, at no larger size (tests/gst-pricing.test.mjs guards the built output).
  smallTruckInc: money(small.halfHour.inc),
  smallTruckEx: money(small.halfHour.ex),
  twoMenAndTruckInc: money(large2.halfHour.inc),
  twoMenAndTruckEx: money(large2.halfHour.ex),
  threeMenAndTruckInc: money(large3.halfHour.inc),
  threeMenAndTruckEx: money(large3.halfHour.ex),
  smallTruckHourlyInc: money(small.hourly.inc),
  twoMenAndTruckHourlyInc: money(large2.hourly.inc),
  // Structured-data priceRange: GST-inclusive amounts.
  smallTruckMinimumInc: money(small.minimum.inc),
  twoMenAndTruckMinimumInc: money(large2.minimum.inc),
  threeMenAndTruckMinimumInc: money(large3.minimum.inc),
  priceRange: `${money(small.halfHour.inc)}-${money(large3.halfHour.inc)} per 30 minutes inc GST. ${policyCompact}`,
  policyFull,
  policyCompact,
  minimumTotalCopy,
  travelCharge,
  largeTruckTravelCharge,
};

export const movingRates = {
  ...publishedRates,
  // All three packages. Used wherever the small-truck starting rate is relevant (S5, owner decision 2026-11-30).
  summary: `Small truck: ${publishedRates.smallTruck}, crew confirmed with the quote. 2 men and a truck: ${publishedRates.twoMenAndTruck}. 3 men and a truck: ${publishedRates.threeMenAndTruck}. ${travelCharge}`,
  // Office, commercial, interstate and other individually assessed pages, where the small-truck starting rate must not
  // read as applying. The label keeps it from reading as the complete price list.
  largeTruckSummary: `Large-truck rates: 2 men and a truck ${publishedRates.twoMenAndTruck}; 3 men and a truck ${publishedRates.threeMenAndTruck}. ${largeTruckTravelCharge}`,
};

// Pages for work that is individually assessed (interstate, piano, office and commercial). They never advertise the
// small-truck starting rate (S5).
export function isIndividuallyAssessedPath(pathname = '') {
  return /interstate|adelaide-to-|-to-adelaide|piano|office|commercial|business-relocation/i.test(String(pathname));
}

// Piano moves are assessed case by case (S6), so piano pages carry no package rate.
export const pianoPricingNote = 'Piano moves are assessed case by case from photos and details, so there is no fixed piano price.';

// The shared rates copy for a page: all three packages, large-truck rates only on individually assessed pages, and
// the case-by-case note on piano pages.
export function ratesCopyForPath(pathname = '') {
  if (/piano/i.test(String(pathname))) return pianoPricingNote;
  return isIndividuallyAssessedPath(pathname) ? movingRates.largeTruckSummary : movingRates.summary;
}

// Hidden published_rate / crew_package values reach the business by email (Web3Forms), so they stay readable.
export function quotePackageValue(key) {
  const pack = ratePackages[key];
  const crew = key === 'small' ? ', crew confirmed with quote' : '';
  return `${pack.formName}${crew} — ${compactPhrase(pack)}`;
}

// One service-area list for the #movingcompany entity, so every page describes it the same way.
export const companyAreaServed = [...businessIdentity.serviceAreas, 'Western suburbs', 'Eastern suburbs'];

// Opening hours (owner-confirmed 2026-12-06): open 24 hours, 7 days a week. This is the only source of the
// business hours: schema, the footer and page copy ({{business.hours}}, {{business.availability}}) read it.
// Being open does not promise a truck: crew and vehicle availability is still confirmed at booking.
// 00:00-23:59 on every day is the schema.org/Google form for a business open 24 hours.
export const businessOpeningHours = {
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  opens: '00:00',
  closes: '23:59',
  label: 'Open 24 hours, 7 days a week.',
  availabilityNote: 'Truck and crew availability is confirmed when you book.',
};

export function buildOpeningHoursSpecification() {
  return [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [...businessOpeningHours.days],
      opens: businessOpeningHours.opens,
      closes: businessOpeningHours.closes,
    },
  ];
}

export function businessUrl(pathname = '/') {
  return new URL(pathname, businessIdentity.siteUrl).toString();
}

export function buildPostalAddressSchema() {
  return {
    '@type': 'PostalAddress',
    addressLocality: businessIdentity.address.locality,
    addressRegion: businessIdentity.address.region,
    postalCode: businessIdentity.address.postalCode,
    addressCountry: businessIdentity.address.country,
  };
}
