'use client';

import { useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { formatMoney } from '../../../../site-src/data/pricing-math.mjs';
import { maxEstimateMinutes, packages } from '../../lib/moving-estimate';

const messages: Record<string, string> = {
  invalid: 'Check the package, duration and future Adelaide start time.',
  ambiguous: 'That Adelaide time occurs twice when the clocks change. Choose another time.',
  nonexistent: 'That Adelaide time is skipped when the clocks change. Choose another time.',
  conflict: 'The synthetic resource is unavailable for that time. Try another slot.',
  expired: 'The synthetic hold expired. Start a new hold.',
  'not-found': 'The synthetic hold is not available.',
  unavailable: 'The local booking service could not confirm the request.',
  cancelled: 'Synthetic booking cancelled.',
  confirmed: 'Synthetic booking confirmed. No real crew is booked.',
};

type Hold = {
  token: string;
  localStart: string;
  expiresAt: string;
  totalCents: number;
  state: 'held' | 'confirmed';
};

const time = new Intl.DateTimeFormat('en-AU', {
  dateStyle: 'short',
  timeStyle: 'medium',
  timeZone: 'Australia/Adelaide',
});

function holdResult(value: unknown, localStart: string): Hold | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as {
    status?: unknown; token?: unknown; expiresAt?: unknown;
    estimate?: { total?: { inc?: unknown } };
  };
  const cents = data.estimate?.total?.inc;
  return data.status === 'held'
    && typeof data.token === 'string' && /^[a-f0-9]{64}$/.test(data.token)
    && typeof data.expiresAt === 'string' && Number.isFinite(Date.parse(data.expiresAt))
    && typeof cents === 'number' && Number.isSafeInteger(cents) && cents >= 0
    ? { token: data.token, localStart, expiresAt: data.expiresAt, totalCents: cents, state: 'held' }
    : null;
}

const subscribeHydration = () => () => {};

export function BookingRehearsal() {
  const interactive = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const [hold, setHold] = useState<Hold | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const inFlight = useRef(false);

  async function request(body: Record<string, string>, apply: (result: unknown) => void) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setNotice('Checking the local booking fixture…');
    try {
      const response = await fetch('/api/booking/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      const result: unknown = await response.json();
      apply(result);
    } catch {
      setNotice(messages.unavailable);
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }

  function statusMessage(result: unknown) {
    const status = result && typeof result === 'object' && 'status' in result ? result.status : undefined;
    setNotice(typeof status === 'string' && Object.hasOwn(messages, status) ? messages[status] : messages.unavailable);
    return status;
  }

  function createHold(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const localStart = String(values.get('localStart') ?? '');
    void request({
      action: 'hold', localStart, package: String(values.get('package') ?? ''), minutes: String(values.get('minutes') ?? ''),
    }, (result) => {
      const held = holdResult(result, localStart);
      if (held) {
        setHold(held);
        setNotice('Synthetic resource held. Review the estimate before confirming.');
      } else statusMessage(result);
    });
  }

  function changeHold(action: 'confirm' | 'cancel') {
    if (!hold) return;
    void request({ action, token: hold.token }, (result) => {
      const status = statusMessage(result);
      if (status === 'confirmed') setHold({ ...hold, state: 'confirmed' });
      if (status === 'cancelled' || status === 'expired' || status === 'not-found') setHold(null);
    });
  }

  return <section className="estimator" aria-label="Synthetic booking">
    {!interactive && <p>JavaScript is required for this local rehearsal. No booking request was sent.</p>}
    <p role="status">{notice}</p>
    {!hold ? <form onSubmit={createHold} method="post" action="/api/booking/">
      <h2>1. Select a synthetic slot</h2>
      <fieldset disabled={!interactive || busy}>
      <label htmlFor="booking-package">Moving package</label>
      <select required id="booking-package" name="package">
        {packages.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
      </select>
      <label htmlFor="booking-start">Adelaide start</label>
      <input required type="datetime-local" id="booking-start" name="localStart" />
      <label htmlFor="booking-minutes">Estimated moving time (minutes)</label>
      <input required type="number" min={1} max={maxEstimateMinutes} defaultValue={180} id="booking-minutes" name="minutes" />
      <button className="button" type="submit">Check and hold synthetic slot</button>
      </fieldset>
    </form> : <>
      <h2>2. {hold.state === 'confirmed' ? 'Synthetic booking details' : 'Review the held slot'}</h2>
      <dl>
        <div><dt>Adelaide start</dt><dd>{hold.localStart.replace('T', ' ')}</dd></div>
        <div><dt>Server estimate</dt><dd>{formatMoney(hold.totalCents)} including GST</dd></div>
        {hold.state === 'held' && <div><dt>Hold expires (Adelaide time)</dt><dd>{time.format(new Date(hold.expiresAt))}</dd></div>}
      </dl>
      <div className="actions">
        {hold.state === 'held' && <button className="button" type="button" disabled={busy} onClick={() => changeHold('confirm')}>Confirm synthetic booking</button>}
        <button className="button secondary" type="button" disabled={busy} onClick={() => changeHold('cancel')}>Cancel synthetic booking</button>
      </div>
    </>}
  </section>;
}
