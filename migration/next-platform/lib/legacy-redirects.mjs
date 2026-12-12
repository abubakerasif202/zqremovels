import vercelConfig from './legacy-vercel-routes.json' with { type: 'json' };

const canonicalOrigin = 'https://zqremovalsadelaide.com.au';
const literalPath = /^\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]+\/?$/;
const operationalPath = /^\/(?:_next|_vercel|\.well-known|admin|api|account|booking|checkout|dashboard|portal|payment|webhook)(?:\/|$)/i;

function isPublicLiteral(path) {
  return typeof path === 'string' && literalPath.test(path)
    && !path.split('/').some((segment) => segment === '.' || segment === '..')
    && !operationalPath.test(path);
}

function escapeRegex(path) {
  return path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function inspect(rule) {
  if ('has' in rule || 'missing' in rule) return { reason: 'conditional rule' };
  if (Object.keys(rule).some((key) => !['source', 'destination', 'permanent', 'statusCode'].includes(key))) {
    return { reason: 'unsupported redirect option' };
  }
  if (!isPublicLiteral(rule.source)) return { reason: 'nonliteral or operational source' };
  if (typeof rule.destination !== 'string') return { reason: 'missing destination' };

  let destination;
  try {
    destination = new URL(rule.destination);
  } catch {
    return { reason: 'invalid or relative destination' };
  }
  const normalized = destination.pathname;
  if (destination.origin !== canonicalOrigin || destination.username || destination.password
    || rule.destination !== canonicalOrigin + normalized
    || !(normalized === '/' || isPublicLiteral(normalized))) {
    return { reason: 'not an ordinary same-apex path destination' };
  }
  const statusCode = rule.statusCode ?? (rule.permanent === true ? 308 : undefined);
  if (statusCode !== 301 && statusCode !== 308) return { reason: 'unsupported redirect status' };
  if (rule.source.toLowerCase() === normalized.toLowerCase()) return { reason: 'self redirect' };
  return { destination: normalized, statusCode };
}

export function projectLegacyRedirects(rules) {
  const accepted = [];
  const omitted = [];
  const seen = new Set();
  const indexPrecedence = [];
  let indexNormalizerSeen = false;

  for (const [index, rule] of rules.entries()) {
    const inspected = inspect(rule);
    if ('reason' in inspected) {
      omitted.push({ index, source: rule.source, reason: inspected.reason });
      if (!rule.has && !rule.missing && rule.permanent === true
        && rule.source === '/:path*/index.html'
        && rule.destination === canonicalOrigin + '/:path*/') indexNormalizerSeen = true;
      continue;
    }
    const key = rule.source.toLowerCase();
    if (seen.has(key)) {
      omitted.push({ index, source: rule.source, reason: 'shadowed by earlier rule' });
      continue;
    }
    seen.add(key);
    // The earlier generic index rule is deliberately not installed. Reproduce
    // its observed first hop only for listed literals it would otherwise shadow.
    if (indexNormalizerSeen && rule.source.endsWith('/index.html')) {
      const destination = rule.source.slice(0, -'index.html'.length);
      indexPrecedence.push({ source: rule.source, destination, statusCode: 308 });
      accepted.push({ source: rule.source, destination, statusCode: 308 });
      continue;
    }
    accepted.push({ source: rule.source, ...inspected });
  }
  return { accepted, omitted, indexPrecedence };
}

export const legacyRedirectProjection = projectLegacyRedirects(vercelConfig.redirects);

export function localLegacyRedirects() {
  return legacyRedirectProjection.accepted.map(({ source, destination, statusCode }) => ({
    // Next adds an optional final slash to custom redirect matchers. Anchor
    // inside the parameter to preserve the exact source path before that suffix.
    source: '/:legacy(' + escapeRegex(source.slice(1)) + '$)',
    destination,
    statusCode,
  }));
}
