import sitemapFixture from '../.generated/sitemap-fixture.json';

export function createSitemapRoute(file: keyof typeof sitemapFixture) {
  return function GET() {
    return new Response(sitemapFixture[file], {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  };
}
