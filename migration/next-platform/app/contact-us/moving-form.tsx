'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { callOutHours, formatMoney } from '../../../../site-src/data/pricing-math.mjs';
import { estimateLocalMove, maxEstimateMinutes, packages } from '../../lib/moving-estimate';
import { movingInventoryItems } from '../../lib/moving-quote-transfer';
import { postPublicQuote } from '../../lib/public-quote-provider.mjs';
import { captureAttribution, conversionHoldRequired, trackFormSuccess, trackQuoteDiagnostic } from '../../../../analytics.mjs';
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
const providerSizes = { 'studio-1-bedroom': 'Studio / 1 bedroom', '2-bedroom': '2 bedrooms', '3-bedroom': '3 bedrooms', '4-plus-bedroom': '4+ bedrooms', 'office-suite': 'Commercial suite', 'single-items': 'Single item / partial' };
const propertyTypes = { apartment: 'Apartment / high-rise', house: 'House / townhouse', office: 'Office / commercial', storage: 'Storage facility', other: 'Other' };
const providerAccessOptions = { 'ground-level': 'Ground level', stairs: 'Stairs', lift: 'Lift', 'loading-zone': 'Loading zone / dock', 'not-sure': 'Not sure' };
const packingOptions = { 'no-packing-needed': 'No packing required', 'partial-packing': 'Partial packing', 'full-packing': 'Full packing', 'fragile-items-only': 'Fragile items only' };
const localServiceOptions = { 'house-removal': 'House move', 'apartment-removal': 'Apartment or unit', 'furniture-removal': 'Furniture-only', 'packing-service': 'Packing support' };
const attributionKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'landing_page', 'captured_at'];

function ProviderSelect({ name, label, options }: { name: string; label: string; options: Record<string, string> }) {
  return <label>{label}
    <select name={name} defaultValue="" required>
      <option value="" disabled>Choose an option</option>
      {Object.entries(options).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
    </select>
  </label>;
}
function markEnhanced(form: HTMLFormElement | null) {
  if (form) form.dataset.enhanced = 'true';
}

export function MovingForm({ submissionId, values, initialMessage, receiptConfirmed, provider }: {
  submissionId: string;
  values: InitialValues;
  initialMessage?: string;
  receiptConfirmed?: boolean;
  provider?: { action: string; fields: Readonly<Record<string, string>> };
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const form = formRef.current;
    if (!provider || !form || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      trackQuoteDiagnostic('zq_quote_form_view');
      observer.disconnect();
    });
    observer.observe(form);
    return () => observer.disconnect();
  }, [provider]);
  const [scope, setScope] = useState(values.scope);
  const [packageKey, setPackage] = useState(values.packageKey);
  const [minutes, setMinutes] = useState(values.minutes);
  const [message, setMessage] = useState(initialMessage ?? '');
  const [pending, setPending] = useState(false);
  const [finished, setFinished] = useState(Boolean(receiptConfirmed));
  const inFlight = useRef(false);
  const confirmedUntil = useRef(0);
  const estimate = estimateLocalMove(packageKey, minutes);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (provider) {
      if (Date.now() < confirmedUntil.current) return;
      const data = new FormData(form);
      try {
        const attribution: Record<string, unknown> = captureAttribution();
        for (const key of attributionKeys) {
          const value = attribution[key];
          if (typeof value === 'string') data.set(key, value);
        }
      } catch {
        // Attribution must not affect enquiry delivery.
      }
      setMessage('Sending your quote request…');
      const result = await postPublicQuote(data, { action: provider.action });
      if (result !== 'accepted') {
        trackQuoteDiagnostic('zq_quote_submission_error', 'web3forms_rejected_or_unavailable');
        if (Date.now() >= confirmedUntil.current) setMessage(result === 'rejected'
          ? 'The quote service rejected this request. Check your details and try again, or call ZQ Removals.'
          : 'We could not confirm receipt. If this continues, call ZQ Removals so we can check the request.');
        return;
      }
      confirmedUntil.current = Date.now() + 5000;
      setMessage('Request received. Opening your confirmation page…');
      try {
        if (trackFormSuccess('quote_form', window.crypto.randomUUID()) && conversionHoldRequired()) {
          await new Promise((resolve) => window.setTimeout(resolve, 1500));
        }
      } catch {
        // Confirmation remains available even if analytics is unavailable.
      }
      router.replace('/thank-you/');
      return;
    }
    if (inFlight.current || finished) return;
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
    <form id="quote-form" className={styles.form} data-enhanced="false" ref={(form) => { formRef.current = form; markEnhanced(form); }} method="post" action={provider?.action ?? '/api/moving-enquiry/'} onSubmit={submit}>
      <p className="eyebrow">Moving quote</p>
      <h2>Build your moving brief</h2>
      {provider ? <p>Tell us about your move. This request does not reserve a date or confirm a booking.</p>
        : <p>Disposable local rehearsal only. Use fictional details and an email ending in <code>.test</code>. No real notification is sent.</p>}
      <p role="status" aria-live="polite">{message}</p>
      {finished ? <p>{/* A full navigation creates a fresh server submission reference even on the same URL. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/contact-us/#quote-form">Start a separate synthetic enquiry</a></p> : <>
        {provider ? <>
          {Object.entries(provider.fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
          <input type="hidden" name="source_page" value="https://zqremovalsadelaide.com.au/contact-us/" />
          {scope !== 'local' && <input type="hidden" name="move_scope" value={scope === 'office' ? 'office-relocation' : 'interstate-removal'} />}
        </> : <>
          <input type="hidden" name="submissionId" value={submissionId} />
          <input type="hidden" name="scope" value={scope} />
        </>}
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
            {provider && <>
              {scope === 'local' && <ProviderSelect name="move_scope" label="Primary service" options={localServiceOptions} />}
              <ProviderSelect name="property_type" label="Property style" options={propertyTypes} />
              <ProviderSelect name="packing_required" label="Packing support" options={packingOptions} />
            </>}
            {provider ? <>
              <label>Pickup suburb<input name="pickup_suburb" required maxLength={200} autoComplete="section-pickup address-level2" /></label>
              <label>Delivery suburb<input name="dropoff_suburb" required maxLength={200} autoComplete="section-destination address-level2" /></label>
              <ProviderSelect name="move_size" label="Approximate move volume" options={providerSizes} />
              <ProviderSelect name="pickup_access" label="Pickup access" options={providerAccessOptions} />
              <ProviderSelect name="dropoff_access" label="Delivery access" options={providerAccessOptions} />
            </> : <>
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
            </>}
            <label>Preferred moving date (optional)<input name={provider ? 'move_date' : 'movingDate'} type="date" /></label>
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
          <label>{provider ? 'Inventory and other details (optional)' : 'Inventory details (optional)'}<textarea name={provider ? 'message' : 'inventory'} rows={4} maxLength={1200} /></label>
          <div className={styles.grid}>
            <label>Truck package{provider ? ' (optional)' : ''}
              <select name="package" value={packageKey} required={!provider} onChange={(event) => setPackage(event.target.value)} aria-describedby="package-policy">
                <option value="" disabled={!provider}>{provider ? 'Not sure yet' : 'Choose a package'}</option>
                {packages.filter((item) => scope === 'local' || item.key !== 'small').map((item) => (
                  <option key={item.key} value={item.key}>{item.label}</option>
                ))}
              </select>
            </label>
            <label>Estimated moving time (minutes){provider ? ' (optional)' : ''}
              <input name="minutes" inputMode="numeric" type="number" min={1} max={maxEstimateMinutes} step={1} value={minutes} required={!provider} onChange={(event) => setMinutes(event.target.value)} />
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
            <p>{provider ? 'Indicative only. ZQ Removals will confirm your quote after reviewing your details.' : 'Indicative only. Submitted estimates are recalculated on the server.'}</p>
          </section>}
        </fieldset>
        <fieldset>
          <legend>3. Contact and consent</legend>
          <div className={styles.grid}>
            <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>
            <label>Phone number<input name="phone" type="tel" autoComplete="tel" required maxLength={30} /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
          </div>
          <label className={styles.consent}><input name="consent" type="checkbox" value="yes" required /> {provider ? 'I agree to ZQ Removals using these details to respond to my enquiry.' : 'I consent to storing these synthetic details for this local rehearsal.'}</label>
        </fieldset>
        <button className="button" type="submit" disabled={!provider && pending}>{provider ? 'Request a moving quote' : 'Submit synthetic moving enquiry'}</button>
      </>}
    </form>
  );
}
