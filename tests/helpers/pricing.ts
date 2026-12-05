import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Playwright compiles test files to CommonJS, which cannot require the ESM pricing modules, so they are loaded
// with a native dynamic import. The rates stay owned by site-src/data/business.mjs; nothing is copied here.
const nativeImport = new Function('specifier', 'return import(specifier)') as (specifier: string) => Promise<any>;

export type PackageKey = 'small' | 'large2' | 'large3';

export async function loadPublishedPackages(): Promise<Record<PackageKey, string>> {
  const business = await nativeImport(pathToFileURL(resolve(__dirname, '../../site-src/data/business.mjs')).href);
  const price = (key: PackageKey) => business.formatMoney(business.ratePackages[key].halfHour.inc) as string;
  return { small: price('small'), large2: price('large2'), large3: price('large3') };
}
