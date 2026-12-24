import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { access, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createServer as createSecureServer } from 'node:https';
import { extname, join, normalize, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';
import { PRODUCTION_CSP_HEADER } from '../site-src/data/csp-policy.mjs';
import { resolveProductionCacheControl } from '../site-src/data/cache-policy.mjs';

const output = process.argv.includes('--clearance-review')
  ? '../node_modules/.cache/zq-clearance-preview/' : '../site-dist/';
const root = resolve(fileURLToPath(new URL(output, import.meta.url)));
const port = Number(process.env.PORT || 3000);
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
};

function safePath(requestUrl) {
  const pathname = decodeURIComponent(new URL(requestUrl, 'http://127.0.0.1').pathname);
  const candidate = resolve(root, `.${pathname}`);
  return relative(root, candidate).startsWith('..') ? null : candidate;
}

async function resolveFile(requestUrl) {
  const candidate = safePath(requestUrl);
  if (!candidate) return null;

  const candidateStats = await stat(candidate).catch(() => null);
  if (candidateStats?.isFile()) return candidate;
  if (candidateStats?.isDirectory()) {
    const indexFile = join(candidate, 'index.html');
    if ((await stat(indexFile).catch(() => null))?.isFile()) return indexFile;
  }

  const extensionlessFile = `${normalize(candidate)}.html`;
  if ((await stat(extensionlessFile).catch(() => null))?.isFile()) return extensionlessFile;
  return null;
}

const readyToken = process.env.ZQ_PLAYWRIGHT_READY_TOKEN;
const useTestHttps = Boolean(readyToken && process.argv.includes('--https'));
const serveProductionCsp = process.env.ZQ_SERVE_PRODUCTION_CSP === '1';
const serveProductionCache = process.env.ZQ_SERVE_PRODUCTION_CACHE === '1';

async function serve(request, response) {
  try {
    const parsedUrl = new URL(request.url || '/', 'http://127.0.0.1');
    const file = await resolveFile(request.url || '/');
    if (!file) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Not found');
      return;
    }

    const ext = extname(file).toLowerCase();
    const fileType = contentTypes[ext] || 'application/octet-stream';
    const compressible = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.xml', '.txt']).has(ext);
    const acceptEncoding = String(request.headers['accept-encoding'] || '');
    const useGzip = compressible && /\bgzip\b/i.test(acceptEncoding);
    const cacheControl = serveProductionCache
      ? resolveProductionCacheControl(parsedUrl.pathname, parsedUrl.searchParams)
      : 'no-store';
    let etagHeader = {};
    if (serveProductionCache) {
      const contentBytes = await readFile(file);
      const etag = `"${createHash('sha256').update(contentBytes).digest('hex').slice(0, 16)}"`;
      etagHeader = { etag };
      if (request.headers['if-none-match'] === etag) {
        response.writeHead(304, { 'cache-control': cacheControl, etag });
        response.end();
        return;
      }
    }
    const headers = {
      'cache-control': cacheControl,
      'content-type': fileType,
      ...etagHeader,
      ...(serveProductionCsp && ext === '.html' ? { 'content-security-policy': PRODUCTION_CSP_HEADER } : {}),
      ...(useGzip ? { 'content-encoding': 'gzip', vary: 'Accept-Encoding' } : {}),
    };
    response.writeHead(200, headers);
    const stream = createReadStream(file);
    // Browser audits cancel image requests while switching routes and widths.
    // Release those streams instead of retaining paused reads and file handles.
    response.once('close', () => stream.destroy());
    stream.once('error', (error) => {
      console.error(`Static asset read failed (${file}): ${error.message}`);
      response.destroy();
    });
    if (useGzip) {
      const gzip = createGzip({ level: 6 });
      gzip.once('error', () => response.destroy());
      response.once('close', () => gzip.destroy());
      stream.pipe(gzip).pipe(response);
    } else {
      stream.pipe(response);
    }
  } catch {
    response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Bad request');
  }
}

const server = useTestHttps
  ? createSecureServer({ key: process.env.ZQ_PLAYWRIGHT_TLS_KEY, cert: process.env.ZQ_PLAYWRIGHT_TLS_CERT }, serve)
  : createServer(serve);
if (readyToken) {
  server.keepAliveTimeout = 1000;
  server.headersTimeout = 2000;
  const shutdown = () => {
    server.closeAllConnections?.();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 500).unref();
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}
await access(readyToken ? join(root, 'index.html') : root);
server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`Serving ${root} at ${useTestHttps ? 'https' : 'http'}://127.0.0.1:${port}/\n`);
  if (readyToken) process.stdout.write(`ZQ_PLAYWRIGHT_READY:${readyToken}\n`);
});
