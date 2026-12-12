import { resolveAdelaideSlot } from './booking-adelaide-time.mjs';
import { estimateLocalMove } from './moving-estimate';
import { bookingTokenPattern, type createLocalBookingDatabase } from './booking-local-postgres';
import { callOutHours } from '../../../site-src/data/pricing-math.mjs';

const origin = 'http://127.0.0.1:4616';
const maxBodyBytes = 1024;

function reply(status: string, code: number, fields = {}) {
  return Response.json({ status, ...fields }, {
    status: code,
    headers: {
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

async function readBody(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) return null;

  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0;
    let json = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        return tooLarge;
      }
      json += decoder.decode(value, { stream: true });
    }
    return JSON.parse(json + decoder.decode());
  } catch {
    void reader.cancel().catch(() => {});
    return null;
  } finally {
    reader.releaseLock();
  }
}
const tooLarge = Symbol('oversized booking request');

export function createBookingLocalPost(getAdapter: () => ReturnType<typeof createLocalBookingDatabase>) {
  return async (request: Request): Promise<Response> => {
    const adapter = getAdapter();
    if (!adapter) return reply('unavailable', 503);

    const url = new URL(request.url);
    if ((url.origin !== origin && url.origin !== 'http://localhost:4616')
      || request.headers.get('host') !== '127.0.0.1:4616'
      || request.headers.get('origin') !== origin
      || request.headers.get('sec-fetch-site') === 'cross-site') return reply('forbidden', 403);
    if (url.search) return reply('invalid', 400);
    if (request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
      return reply('unsupported-media', 415);
    }
    const payload = await readBody(request);
    if (payload === tooLarge) return reply('too-large', 413);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return reply('invalid', 400);
    const body = payload as Record<string, unknown>;

    try {
      if (body.action === 'hold' && Object.keys(body).length === 4) {
        const slot = resolveAdelaideSlot(body.localStart);
        if (slot.status !== 'ok' || !('startUtc' in slot)) return reply(slot.status, 400);
        const estimate = estimateLocalMove(body.package, body.minutes);
        if (!estimate) return reply('invalid', 400);

        const allocationMinutes = Math.max(Number(body.minutes), estimate.billedHours * 60) + callOutHours * 60;
        const hold = await adapter.hold(slot.startUtc, allocationMinutes);
        if (hold.status !== 'held') return reply(hold.status, hold.status === 'conflict' ? 409 : 400);
        return reply('held', 201, { startsAt: slot.startUtc, expiresAt: hold.expiresAt, token: hold.token, estimate });
      }
      if ((body.action === 'confirm' || body.action === 'cancel') && Object.keys(body).length === 2
        && typeof body.token === 'string' && bookingTokenPattern.test(body.token)) {
        const state = await adapter.act(body.token, body.action);
        const expected = body.action === 'confirm' ? 'confirmed' : 'cancelled';
        if (!state) return reply('not-found', 404);
        if (state === expected) return reply(state, 200);
        return reply(state === 'expired' || state === 'cancelled' ? state : 'conflict', 409);
      }
      return reply('invalid', 400);
    } catch {
      return reply('unavailable', 503);
    }
  };
}
