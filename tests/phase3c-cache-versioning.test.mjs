import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { mkdtempSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import esbuild from 'esbuild';
import {
  ASSET_HASH_REGEX,
  ASSET_HASH_VERCEL_QUERY_VALUE,
  IMMUTABLE_ASSET_CACHE_CONTROL,
  MUTABLE_ENTRYPOINT_CACHE_CONTROL,
  PRIVACY_SENSITIVE_SCRIPTS,
  VERSIONED_SCRIPT_ASSETS,
  VERSIONED_STYLE_ASSETS,
  resolveProductionCacheControl,
} from '../site-src/data/cache-policy.mjs';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'site-dist');
const vercelConfig = JSON.parse(readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));

function findHeaderRule(source, hasQueryV) {
  return vercelConfig.headers.filter((rule) => {
    if (rule.source !== source) return false;
    const hasV = Array.isArray(rule.has)
      && rule.has.some((item) => item.type === 'query' && item.key === 'v' && item.value === ASSET_HASH_VERCEL_QUERY_VALUE);
    return hasQueryV ? hasV : (!rule.has || rule.has.length === 0);
  });
}

function cacheControlOf(rule) {
  return rule.headers.find((h) => h.key.toLowerCase() === 'cache-control')?.value || '';
}

function walkHtmlFiles(dir, results = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const info = statSync(full);
    if (info.isDirectory()) {
      walkHtmlFiles(full, results);
    } else if (entry.endsWith('.html')) {
      results.push(full);
    }
  }
  return results;
}

test('vercel.json applies no-cache to mutable unversioned scripts and immutable only to ?v=<12hex> versioned assets', () => {
  const allVersioned = [...VERSIONED_SCRIPT_ASSETS, ...VERSIONED_STYLE_ASSETS];
  for (const asset of allVersioned) {
    const source = `/${asset}`;
    const unversionedRules = findHeaderRule(source, false);
    const versionedRules = findHeaderRule(source, true);
    assert.equal(unversionedRules.length, 1, `expected exactly 1 unversioned Cache-Control rule for ${source}`);
    assert.equal(versionedRules.length, 1, `expected exactly 1 versioned (?v=<12hex>) Cache-Control rule for ${source}`);
    const unversionedCc = cacheControlOf(unversionedRules[0]);
    const versionedCc = cacheControlOf(versionedRules[0]);
    assert.equal(unversionedCc, MUTABLE_ENTRYPOINT_CACHE_CONTROL, `${source} unversioned must revalidate`);
    assert.equal(/stale-while-revalidate|max-age=86400|immutable/i.test(unversionedCc), false, `${source} unversioned must not retain stale-while-revalidate or long max-age`);
    assert.equal(versionedCc, IMMUTABLE_ASSET_CACHE_CONTROL, `${source}?v=<12hex> must be immutable`);

    // Ensure the versioned override appears AFTER the unversioned fallback rule.
    const idxUnversioned = vercelConfig.headers.indexOf(unversionedRules[0]);
    const idxVersioned = vercelConfig.headers.indexOf(versionedRules[0]);
    assert.ok(idxVersioned > idxUnversioned, `versioned rule for ${source} must follow unversioned fallback rule`);
  }

  for (const privacyScript of PRIVACY_SENSITIVE_SCRIPTS) {
    assert.equal(resolveProductionCacheControl(`/${privacyScript}`, new URLSearchParams()), MUTABLE_ENTRYPOINT_CACHE_CONTROL);
    assert.equal(resolveProductionCacheControl(`/${privacyScript}`, new URLSearchParams('v=4c94b24a73e9')), IMMUTABLE_ASSET_CACHE_CONTROL);
    assert.equal(resolveProductionCacheControl(`/${privacyScript}`, new URLSearchParams('v=invalid')), MUTABLE_ENTRYPOINT_CACHE_CONTROL);
  }

  // Content-addressed directories and static media preserve long-lived caching.
  for (const immutableSource of ['/chunks/:path*', '/planning/:path*', '/fonts/:path*', '/media/:path*', '/brand-logo.webp', '/zq-removals-social-share.webp']) {
    const rules = findHeaderRule(immutableSource, false);
    assert.equal(rules.length, 1, `expected 1 immutable rule for ${immutableSource}`);
    assert.equal(cacheControlOf(rules[0]), IMMUTABLE_ASSET_CACHE_CONTROL);
  }

  // asset-manifest.json is mutable and must revalidate.
  const manifestRules = findHeaderRule('/asset-manifest.json', false);
  assert.equal(manifestRules.length, 1);
  assert.equal(cacheControlOf(manifestRules[0]), MUTABLE_ENTRYPOINT_CACHE_CONTROL);
});

test('built site-dist asset-manifest.json and all HTML pages use deterministic versioned asset references with zero unversioned scripts', () => {
  assert.ok(existsSync(path.join(DIST, 'asset-manifest.json')), 'site-dist/asset-manifest.json must be emitted by build');
  const manifest = JSON.parse(readFileSync(path.join(DIST, 'asset-manifest.json'), 'utf8'));
  assert.equal(manifest.version, 1);
  assert.ok(manifest.assets['consent-manager.mjs'], 'consent-manager.mjs must exist in asset-manifest.json');
  assert.ok(manifest.assets['analytics.mjs'], 'analytics.mjs must exist in asset-manifest.json');
  assert.ok(manifest.assets['site.js'], 'site.js must exist in asset-manifest.json');
  assert.ok(Array.isArray(manifest.assets['site.js'].dependencies) && manifest.assets['site.js'].dependencies.length > 0, 'site.js must declare content-hashed chunk dependencies');

  for (const [name, meta] of Object.entries(manifest.assets)) {
    assert.match(meta.hash, ASSET_HASH_REGEX, `${name} hash must be 12-char lowercase hex`);
    assert.equal(meta.url, `/${name}?v=${meta.hash}`, `${name} URL must match hash`);
    assert.ok(existsSync(path.join(DIST, name)), `${name} must exist in site-dist`);
    for (const dep of meta.dependencies || []) {
      const rel = dep.url.replace(/^\//, '');
      assert.ok(existsSync(path.join(DIST, rel)), `nested chunk dependency ${dep.url} must exist in site-dist`);
      const depHash = createHash('sha256').update(readFileSync(path.join(DIST, rel))).digest('hex').slice(0, 12);
      assert.equal(dep.hash, depHash, `chunk ${dep.url} manifest hash must match emitted bytes`);
    }
  }

  // Verify consent-manager.mjs hash matches actual emitted bytes identically.
  const actualConsentHash = createHash('sha256')
    .update(readFileSync(path.join(DIST, 'consent-manager.mjs')))
    .digest('hex')
    .slice(0, 12);
  assert.equal(manifest.assets['consent-manager.mjs'].hash, actualConsentHash);

  // Verify every HTML file in site-dist (canonical + utility routes including /book-consultation/).
  const htmlFiles = walkHtmlFiles(DIST);
  assert.ok(htmlFiles.length >= 80, `expected built HTML pages, found ${htmlFiles.length}`);

  const scriptSrcPattern = /<script\b[^>]*\bsrc="(\/[^"]+)"/gi;
  const styleHrefPattern = /<link\b[^>]*\bhref="(\/premium-[^"]+\.min\.css[^"]*)"/gi;
  const unversionedScripts = [];
  const mismatchedHashes = [];
  const duplicateLoaders = [];
  const serviceWorkerRefs = [];

  for (const file of htmlFiles) {
    const rel = path.relative(DIST, file).replace(/\\/g, '/');
    const html = readFileSync(file, 'utf8');
    if (/navigator\.serviceWorker\.register/i.test(html)) {
      serviceWorkerRefs.push(rel);
    }

    const seenScripts = new Set();
    for (const match of html.matchAll(scriptSrcPattern)) {
      const src = match[1];
      if (seenScripts.has(src)) {
        duplicateLoaders.push(`${rel}: duplicate ${src}`);
      }
      seenScripts.add(src);
      const parsed = new URL(src, 'https://zqremovalsadelaide.com.au');
      const basename = parsed.pathname.slice(1);
      if (VERSIONED_SCRIPT_ASSETS.includes(basename)) {
        const v = parsed.searchParams.get('v') || '';
        if (!ASSET_HASH_REGEX.test(v)) {
          unversionedScripts.push(`${rel}: ${src}`);
        } else if (manifest.assets[basename] && manifest.assets[basename].hash !== v) {
          mismatchedHashes.push(`${rel}: ${src} != ${manifest.assets[basename].url}`);
        }
      }
    }

    for (const match of html.matchAll(styleHrefPattern)) {
      const href = match[1];
      const parsed = new URL(href, 'https://zqremovalsadelaide.com.au');
      const basename = parsed.pathname.slice(1);
      const v = parsed.searchParams.get('v') || '';
      if (!ASSET_HASH_REGEX.test(v)) {
        unversionedScripts.push(`${rel}: ${href}`);
      } else if (manifest.assets[basename] && manifest.assets[basename].hash !== v) {
        mismatchedHashes.push(`${rel}: ${href} != ${manifest.assets[basename].url}`);
      }
    }
  }

  assert.deepEqual(unversionedScripts, [], 'every built HTML page must version all local scripts and CSS');
  assert.deepEqual(mismatchedHashes, [], 'every HTML asset hash must match asset-manifest.json');
  assert.deepEqual(duplicateLoaders, [], 'no page may emit duplicate script loaders');
  assert.deepEqual(serviceWorkerRefs, [], 'no service worker registrations should exist');
});

test('content fingerprints are deterministic across unchanged rebuilds and invalidate when any nested dependency changes', async () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'zq-p3c-hash-'));
  try {
    // Copy the source inputs into an isolated temp directory (never mutating the repository).
    const filesToCopy = [
      'consent-manager.mjs',
      'analytics.mjs',
      'clearance-analytics.mjs',
      'clearance-quote.mjs',
      'site.js',
      'site-navigation.mjs',
      'site-src/data/measurement-config.mjs',
      'site-src/data/pricing-math.mjs',
      'site-src/data/move-draft.mjs',
      'site-src/resources/brief-transfer.mjs',
    ];
    for (const rel of filesToCopy) {
      cpSync(path.join(ROOT, rel), path.join(tmpDir, rel), { recursive: true });
    }

    async function bundleHashes(workDir) {
      const outDir = path.join(workDir, 'out');
      rmSync(outDir, { recursive: true, force: true });
      await esbuild.build({
        entryPoints: [
          path.join(workDir, 'consent-manager.mjs'),
          path.join(workDir, 'analytics.mjs'),
          path.join(workDir, 'clearance-analytics.mjs'),
          path.join(workDir, 'clearance-quote.mjs'),
        ],
        bundle: true,
        format: 'esm',
        minify: true,
        outdir: outDir,
        entryNames: '[name]',
        outExtension: { '.js': '.mjs' },
      });
      await esbuild.build({
        entryPoints: [path.join(workDir, 'site.js')],
        bundle: true,
        define: { __ZQ_RATE_EX_GST_CENTS__: JSON.stringify({ small: 6500, large2: 7500, large3: 8900 }) },
        minify: true,
        splitting: true,
        format: 'esm',
        outdir: outDir,
        entryNames: '[name]',
        chunkNames: 'chunks/[name]-[hash]',
      });
      const hashFile = (file) => createHash('sha256').update(readFileSync(path.join(outDir, file))).digest('hex').slice(0, 12);
      const chunks = readdirSync(path.join(outDir, 'chunks')).filter((f) => f.endsWith('.js')).sort();
      const siteHasher = createHash('sha256').update(readFileSync(path.join(outDir, 'site.js')));
      for (const chunk of chunks) {
        siteHasher.update(`chunks/${chunk}`).update(readFileSync(path.join(outDir, 'chunks', chunk)));
      }
      return {
        consent: hashFile('consent-manager.mjs'),
        analytics: hashFile('analytics.mjs'),
        clearanceAnalytics: hashFile('clearance-analytics.mjs'),
        clearanceQuote: hashFile('clearance-quote.mjs'),
        site: siteHasher.digest('hex').slice(0, 12),
        chunks,
      };
    }

    const first = await bundleHashes(tmpDir);
    const second = await bundleHashes(tmpDir);
    assert.deepEqual(second, first, 'unchanged inputs must produce identical deterministic hashes');

    // Mutate shared nested dependency measurement-config.mjs (imported by consent-manager, analytics, clearance-analytics, site.js).
    const mcPath = path.join(tmpDir, 'site-src/data/measurement-config.mjs');
    writeFileSync(mcPath, `${readFileSync(mcPath, 'utf8')}\nexport const __p3cMarker = 'v2';\nconsole.debug(__p3cMarker);\n`);
    const afterSharedEdit = await bundleHashes(tmpDir);
    assert.notEqual(afterSharedEdit.consent, first.consent, 'consent-manager.mjs hash must change when measurement-config.mjs changes');
    assert.notEqual(afterSharedEdit.analytics, first.analytics, 'analytics.mjs hash must change when measurement-config.mjs changes');
    assert.notEqual(afterSharedEdit.clearanceAnalytics, first.clearanceAnalytics, 'clearance-analytics.mjs hash must change when measurement-config.mjs changes');
    assert.notEqual(afterSharedEdit.site, first.site, 'site.js hash must change when nested measurement-config.mjs chunk changes');

    // Mutate nested brief-transfer.mjs (imported by clearance-quote.mjs and site.js).
    const btPath = path.join(tmpDir, 'site-src/resources/brief-transfer.mjs');
    writeFileSync(btPath, `${readFileSync(btPath, 'utf8')}\nconsole.debug('brief-transfer-v2');\n`);
    const afterBriefEdit = await bundleHashes(tmpDir);
    assert.notEqual(afterBriefEdit.clearanceQuote, afterSharedEdit.clearanceQuote, 'clearance-quote.mjs hash must change when brief-transfer.mjs changes');
    assert.notEqual(afterBriefEdit.site, afterSharedEdit.site, 'site.js hash must change when brief-transfer.mjs changes');
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
