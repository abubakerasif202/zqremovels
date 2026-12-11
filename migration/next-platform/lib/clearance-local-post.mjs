import clearanceIntake from '../../../lib/clearance/intake-handler.cjs';

const origin = 'http://127.0.0.1:4616';
// NextRequest normalises the server-side URL hostname, not the wire Host/Origin.
const requestOrigins = new Set([origin, 'http://localhost:4616']);
const maxBytes = 12_288;
const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const retryFields = new Set([
  'enquiry', 'consent', 'service', 'propertyType', 'bedrooms', 'propertySize', 'levels', 'stairs', 'lift',
  'parking', 'garage', 'volume', 'itemCount', 'sorting', 'donation', 'cleaning', 'preferredContact',
  'partnerRole', 'suburb', 'postcode', 'name', 'email', 'phone', 'requiredDate', 'retain', 'notes', 'items',
]);
const baseHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

class InvalidBody extends Error {
  constructor(code, status) {
    super('Invalid clearance request.');
    this.code = code;
    this.status = status;
  }
}

async function readBounded(request) {
  if (Number(request.headers.get('content-length')) > maxBytes) throw new InvalidBody(413, 'too-large');
  if (!request.body) throw new InvalidBody(400, 'invalid');
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new InvalidBody(413, 'too-large');
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    // Next may publish a stream that does not implement meaningful cancel
    // completion. Do not hold the response open waiting on cancellation.
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function formLead(text) {
  const lead = Object.create(null);
  for (const [key, value] of new URLSearchParams(text)) {
    if (key === 'items') {
      (lead.items ??= []).push(value);
      continue;
    }
    if (Object.hasOwn(lead, key)) throw new InvalidBody(400, 'invalid');
    lead[key] = key === 'consent' ? value === 'yes' : value;
  }
  if (lead.requiredDate === '') delete lead.requiredDate;
  if (lead.retain === '') delete lead.retain;
  return lead;
}

function respond({ json, code, result, retryId, retryAfter }) {
  const headers = new Headers(baseHeaders);
  if (retryAfter) headers.set('Retry-After', retryAfter);
  if (json) {
    return Response.json(result, { status: code, headers });
  }
  const status = code === 403 || code === 413 || code === 415 ? 'invalid' : result.status;
  const params = new URLSearchParams({ result: status });
  if ((['accepted', 'duplicate', 'pending', 'invalid', 'limited'].includes(status)) && typeof retryId === 'string' && uuid.test(retryId)) {
    params.set('submissionId', retryId.toLowerCase());
  }
  if (status === 'invalid' && retryFields.has(result.field)) params.set('field', result.field);
  headers.set('Location', '/get-clearance-quote/?' + params.toString());
  return new Response(null, { status: 303, headers });
}

export function createClearanceLocalPost(getAdapter) {
  return async function POST(request) {
    const json = request.headers.get('accept')?.split(',').some((type) =>
      type.trim().split(';', 1)[0].toLowerCase() === 'application/json') ?? false;
    const reply = (code, status, field) => respond({ json, code, result: field ? { status, field } : { status } });
    const url = new URL(request.url);
    if (!requestOrigins.has(url.origin) || request.headers.get('host') !== new URL(origin).host ||
        request.headers.get('origin') !== origin || request.headers.get('sec-fetch-site') === 'cross-site') {
      return reply(403, 'forbidden');
    }
    let adapter;
    try {
      adapter = getAdapter();
    } catch {
      // Fixture configuration errors are not exposed to the caller.
      return reply(503, 'unavailable');
    }
    if (!adapter) return reply(503, 'unavailable');
    const media = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
    if (media !== 'application/x-www-form-urlencoded' && media !== 'application/json') return reply(415, 'unsupported-media');

    let lead;
    try {
      const text = await readBounded(request);
      lead = media === 'application/json' ? JSON.parse(text) : formLead(text);
    } catch (error) {
      return error instanceof InvalidBody
        ? reply(error.code, error.status)
        : reply(400, 'invalid', 'enquiry');
    }

    let code;
    let result;
    let retryAfter;
    let syntheticRejected = false;
    // Surface the synthetic guard as validation (not a durable ambiguous write).
    // Only the existing formatter sees normalized lead content.
    const handler = clearanceIntake.createHandler({
      origin,
      requireCompact: true,
      admit: (validated, { deadlineAtMs }) => {
        if (!/^[^\s@]+@(?:[a-z\d-]+\.)+test$/i.test(validated.email ?? '')) {
          syntheticRejected = true;
          return { submissionId: validated.submissionId, status: 'conflict' };
        }
        return adapter.admit({ submissionId: validated.submissionId, lead: validated }, { deadlineAtMs });
      },
    });
    await handler({
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: lead,
    }, {
      status(value) { code = value; },
      setHeader(key, value) { if (key === 'Retry-After') retryAfter = value; },
      end(payload) { result = JSON.parse(payload); },
    });
    if (syntheticRejected) {
      code = 400;
      result = { status: 'invalid', field: 'email' };
    }
    return respond({ json, code, result, retryId: lead?.submissionId, retryAfter });
  };
}
