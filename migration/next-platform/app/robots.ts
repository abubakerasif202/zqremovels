import type { MetadataRoute } from 'next';
import business from '../.generated/business-contract.json';

export default function robots(): MetadataRoute.Robots {
  if (process.env.ZQ_RENDER_INTENDED_INDEXING === '1') {
    return { rules: { userAgent: '*', allow: '/' }, sitemap: new URL('/sitemap.xml', business.siteUrl).href };
  }
  return { rules: { userAgent: '*', disallow: '/' } };
}
