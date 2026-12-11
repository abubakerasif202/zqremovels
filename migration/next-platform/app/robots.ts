import type { MetadataRoute } from 'next';

// Local candidate only. HTTP noindex headers also cover direct endpoint requests.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
