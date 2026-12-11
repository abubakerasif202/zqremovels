import { readFileSync } from 'node:fs';
import { isLegacySitemapHost } from '../../../lib/legacy-route-contract.mjs';

const paths = readFileSync(new URL('../../../../../data/migration/legacy-paths.txt', import.meta.url), 'utf8')
  .trim().split(/\r?\n/);
const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + paths.map((path) => '  <url><loc>' + escapeXml('https://zqremovals.au' + path) + '</loc></url>').join('\n')
  + '\n</urlset>\n';

export const dynamic = 'force-dynamic';

function respond(request: Request, head: boolean) {
  const headers = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' };
  if (!isLegacySitemapHost(request.headers.get('host'))) {
    return new Response(head ? null : 'Not found', { status: 404, headers });
  }
  return new Response(head ? null : xml, {
    headers: { ...headers, 'Content-Type': 'application/xml; charset=utf-8' },
  });
}

export function GET(request: Request) { return respond(request, false); }
export function HEAD(request: Request) { return respond(request, true); }
