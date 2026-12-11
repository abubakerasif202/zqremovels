'use client';

import { useRef, useState, type FormEvent } from 'react';
import { callOutHours, formatMoney } from '../../../../site-src/data/pricing-math.mjs';
import { estimateLocalMove, maxEstimateMinutes, packages } from '../../lib/moving-estimate';
import { movingInventoryItems } from '../../lib/moving-quote-transfer';
import styles from './moving-form.module.css';

import { isMoveScope, movingMessage, scopes, type MoveScope } from './form-contract';

type InitialValues = { scope: MoveScope; packageKey: string; minutes: string; inventory: readonly string[] };
const sizes = {
  'item-or-room': 'A few items or one room',
  studio: 'Studio',
  '1-bedroom': '1 bedroom',
  '2-bedrooms': '2 bedrooms',
  '3-bedrooms': '3 bedrooms',
  '4-plus-bedrooms': '4 or more bedrooms',
  office: 'Office',
  unsure: 'Not sure',
} as const;
const accessOptions = { ground: 'Level / ground-floor access', stairs: 'Stairs', lift: 'Lift', mixed: 'Mixed access', unsure: 'Not sure' };
function markEnhanced(form: HTMLFormElement | null) {
  if (form) form.dataset.enhanced = 'true';
}

export function MovingForm({ submissionId, values, initialMessage, receiptConfirmed }: {
  submissionId: string;
  values: InitialValues;
  initialMessage?: string;
  receiptConfirmed?: boolean;
}) {
  const [scope, setScope] = useState(values.scope);
  const [packageKey, setPackage] = useState(values.packageKey);
  const [minutes, setMinutes] = useState(values.minutes);
  const [message, setMessage] = useState(initialMessage ?? '');
  const [pending, setPending] = useState(false);
  const [finished, setFinished] = useState(Boolean(receiptConfirmed));
  const inFlight = useRef(false);
  const estimate = estimateLocalMove(packageKey, minutes);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || finished) return;
    const form = event.currentTarget;
    const data = new URLSearchParams();
    for (const [name, value] of new FormData(form)) {
      if (typeof value === 'string') data.append(name, value);
    }
    inFlight.current = true;
    setPending(true);
    setMessage('Saving synthetic moving enquiry…');
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      });
      const result: unknown = await response.json();
      const status = result && typeof result === 'object' && 'status' in result ? result.status : undefined;
      if (response.ok && (status === 'accepted' || status === 'duplicate')) setFinished(true);
      setMessage(movingMessage(status));
    } catch {
      setMessage(movingMessage('pending'));
    } finally {
      setPending(false);
      inFlight.current = false;
    }
  }

  return (
    <form id="quote-form" className={styles.form} data-enhanced="false" ref={markEnhanced} method="post" action="/api/moving-enquiry/" onSubmit={submit}>
      <p className="eyebrow">Moving quote</p>
      <h2>Build your moving brief</h2>
      <p>Disposable local rehearsal only. Use fictional details and an email ending in <code>.test</code>. No real notification is sent.</p>
      <p role="status" aria-live="polite">{message}</p>
      {finished ? <p>{/* A full navigation creates a fresh server submission reference even on the same URL. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/contact-us/#quote-form">Start a separate synthetic enquiry</a></p> : <>
        <input type="hidden" name="submissionId" value={submissionId} />
        <input type="hidden" name="scope" value={scope} />
        <fieldset>
          <legend>1. Move details</legend>
          <div className={styles.nativeScope}>
            <p>Move type: <strong>{scopes[scope]}</strong>. Choose your service before entering details. Changing service reloads this page and keeps only the original calculator selections, not anything typed or changed here.</p>
            <ul>
              {Object.entries(scopes).filter(([key]) => key !== scope).map(([key, title]) => {
                const params = new URLSearchParams({ scope: key });
                if (minutes) params.set('minutes', minutes);
                if (packageKey && (key === 'local' || packageKey !== 'small')) params.set('package', packageKey);
                for (const item of values.inventory) params.append('inventoryItem', item);
                return <li key={key}><a href={'/contact-us/?' + params.toString() + '#quote-form'}>{title}</a></li>;
              })}
            </ul>
          </div>
          <label className={styles.enhancedScope}>
            <span>Move type</span>
            <select value={scope} onChange={(event) => {
              const next = event.target.value;
              if (!isMoveScope(next)) return;
              setScope(next);
              if (next !== 'local' && packageKey === 'small') setPackage('');
            }}>
              {Object.entries(scopes).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
            </select>
          </label>
          <div className={styles.grid}>
            <label>Pickup address<input name="pickup" required maxLength={200} autoComplete="section-pickup street-address" /></label>
            <label>Delivery address<input name="destination" required maxLength={200} autoComplete="section-destination street-address" /></label>
            <label>Approximate property size
              <select name="propertySize" defaultValue="" required>
                <option value="" disabled>Choose property size</option>
                {Object.entries(sizes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label>Stairs and lift access
              <select name="access" defaultValue="" required>
                <option value="" disabled>Choose access</option>
                {Object.entries(accessOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label>Preferred moving date (optional)<input name="movingDate" type="date" /></label>
          </div>
        </fieldset>
        <fieldset>
          <legend>2. Inventory and moving estimate</legend>
          <p>Choose common inventory or add details. Inventory is kept when changing the package.</p>
          <div className={styles.inventory}>
            {movingInventoryItems.map(([key, label]) => (
              <label key={key}><input type="checkbox" name="inventoryItem" value={key} defaultChecked={values.inventory.includes(key)} />{label}</label>
            ))}
          </div>
          <label>Inventory details (optional)<textarea name="inventory" rows={4} maxLength={1200} /></label>
          <div className={styles.grid}>
            <label>Truck package
              <select name="package" value={packageKey} required onChange={(event) => setPackage(event.target.value)} aria-describedby="package-policy">
                <option value="" disabled>Choose a package</option>
                {packages.filter((item) => scope === 'local' || item.key !== 'small').map((item) => (
                  <option key={item.key} value={item.key}>{item.label}</option>
                ))}
              </select>
            </label>
            <label>Estimated moving time (minutes)
              <input name="minutes" inputMode="numeric" type="number" min={1} max={maxEstimateMinutes} step={1} value={minutes} required onChange={(event) => setMinutes(event.target.value)} />
            </label>
          </div>
          <p id="package-policy">The small truck package is only available for local household moves.</p>
          {estimate && <section className={styles.estimate} aria-label="Indicative moving estimate">
            <h3>{formatMoney(estimate.total.inc)} including GST</h3>
            <dl>
              <div><dt>Estimated time on site</dt><dd>{minutes} min</dd></div>
              <div><dt>Billable moving time</dt><dd>{estimate.billedHours} hr · {formatMoney(estimate.moving.inc)}</dd></div>
              <div><dt>Call-out</dt><dd>{callOutHours} hr · {formatMoney(estimate.callOut.inc)}</dd></div>
            </dl>
            <p>Indicative only. Submitted estimates are recalculated on the server.</p>
          </section>}
        </fieldset>
        <fieldset>
          <legend>3. Contact and consent</legend>
          <div className={styles.grid}>
            <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>
            <label>Phone number<input name="phone" type="tel" autoComplete="tel" required maxLength={30} /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
          </div>
          <label className={styles.consent}><input name="consent" type="checkbox" value="yes" required /> I consent to storing these synthetic details for this local rehearsal.</label>
        </fieldset>
        <button className="button" type="submit" disabled={pending}>Submit synthetic moving enquiry</button>
      </>}
    </form>
  );
}
