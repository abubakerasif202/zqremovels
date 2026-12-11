import './sync-specialist-clearance.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { businessIdentity, movingRates, ratePackages } from '../../../site-src/data/business.mjs';

const generated = new URL('../.generated/', import.meta.url);
const { name: smallName, crew: smallCrew } = ratePackages.small;
const contract = {
  listingName: businessIdentity.listingName,
  siteUrl: businessIdentity.siteUrl,
  movingPolicy: movingRates.policyFull,
  phone: { display: businessIdentity.phone.display, tel: businessIdentity.phone.tel },
  mapsUrl: businessIdentity.mapsUrl,
  email: businessIdentity.email,
  packages: {
    small: { ...publishedAmounts(ratePackages.small), label: smallName, crew: smallCrew },
    large2: { ...publishedAmounts(ratePackages.large2), label: `Large truck, ${ratePackages.large2.crew}` },
    large3: { ...publishedAmounts(ratePackages.large3), label: `Large truck, ${ratePackages.large3.crew}` },
  },
};

function publishedAmounts({ halfHour, hourly, minimum }) {
  return { halfHour, hourly, minimum };
}

mkdirSync(generated, { recursive: true });
writeFileSync(new URL('./business-contract.json', generated), JSON.stringify(contract, null, 2) + '\n');
import './sync-public-pages.mjs';
import './sync-sitemap-fixture.mjs';
