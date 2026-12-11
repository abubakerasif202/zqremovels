import { randomUUID } from 'node:crypto';
import type { Metadata } from 'next';
import { createLocalClearanceDatabase } from '../../lib/clearance-postgres-local.mjs';
import { ClearanceForm } from './clearance-form';
import { intakeMessage } from './intake-messages';
import { ClearanceProviderForm } from './provider-form';
import { publicQuoteConfig } from '../../lib/public-quote-config.mjs';
import Link from 'next/link';
import clearance from '../../../../lib/clearance/services.cjs';
import styles from './quote.module.css';

export const metadata: Metadata = {
  title: 'Request a clearance assessment',
  description: 'Request an assessed fixed-price clearance quotation for your Adelaide property.',
  alternates: { canonical: '/get-clearance-quote/' },
  robots: { index: false, follow: false },
};

export default async function ClearanceQuote({ searchParams }: {
  searchParams: Promise<{ service?: string | string[]; intent?: string | string[]; result?: string | string[]; submissionId?: string | string[] }>;
}) {
  const { service, intent, result, submissionId } = await searchParams;
  const provider = publicQuoteConfig('clearance');
  const database = createLocalClearanceDatabase();
  const enabled = Boolean(provider || database);
  const partner = Boolean(provider && intent === 'partner');
  const reference = typeof submissionId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId) ? submissionId : undefined;
  const retry = result === 'pending' || result === 'invalid' || result === 'limited';
  let notice = typeof result === 'string' ? 'No delivery has been confirmed.' : undefined;
  if (retry || result === 'conflict' || result === 'unavailable') notice = intakeMessage(result);
  if ((result === 'accepted' || result === 'duplicate') && database && reference) {
    try {
      if (await database.hasAccepted(reference)) notice = intakeMessage('accepted');
    } catch {
      notice = intakeMessage('unavailable');
    }
  }
  const selected = typeof service === 'string' && Object.hasOwn(clearance.clearanceServices, service) ? service : '';

  const fields = (
    <>
        <fieldset className={styles.fields} aria-describedby="preview-note">
          <legend>Property and timing</legend>
          {partner && <label>Referrer role
            <select name="partnerRole" required defaultValue="">
              <option value="">Choose a role</option>
              <option value="agent">Real estate agent</option>
              <option value="estate-solicitor">Estate solicitor</option>
              <option value="executor">Executor</option>
              <option value="property-manager">Property manager</option>
              <option value="retirement-village">Retirement village</option>
              <option value="aged-care">Aged care provider</option>
              <option value="organiser">Professional organiser</option>
              <option value="auction-house">Auction house</option>
            </select>
          </label>}
          <label>Clearance type
            <select name="service" required={enabled} defaultValue={selected}>
              <option value="">Choose a clearance type</option>
              {Object.entries(clearance.clearanceServices).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>Approximate property size
            <select name="propertySize" required={enabled} defaultValue="">
              <option value="">Choose an approximate size</option>
              <option value="item-or-room">A few items or one room</option>
              <option value="studio">Studio</option>
              <option value="1-bedroom">1 bedroom</option>
              <option value="2-bedrooms">2 bedrooms</option>
              <option value="3-bedrooms">3 bedrooms</option>
              <option value="4-plus-bedrooms">4 or more bedrooms</option>
              <option value="garage-shed">Garage or shed</option>
              <option value="unsure">Not sure yet</option>
            </select>
          </label>
          <label>Property suburb <input name="suburb" autoComplete="address-level2" disabled={!enabled} required={enabled} maxLength={80} /></label>
          <label>Required completion date (optional) <input type="date" name="requiredDate" disabled={!enabled} /></label>
          <label>Brief description <textarea name="notes" rows={4} aria-describedby="clearance-brief-help" disabled={!enabled} required={enabled} maxLength={800} /></label>
          <p id="clearance-brief-help">Include what goes, what stays and any access issues. Leave out keys, documents and details about other people.</p>
        </fieldset>
        <fieldset className={styles.fields} disabled={!enabled}>
          <legend>Contact details</legend>
          {partner && <p>Use your own contact details and confirm you are authorised to refer the property.</p>}
          <label>Full name <input name="name" autoComplete="name" required={enabled} maxLength={120} /></label>
          <label>Phone number <input type="tel" name="phone" autoComplete="tel" required={enabled} maxLength={30} /></label>
          <label>Email address <input type="email" name="email" autoComplete="email" required={enabled} maxLength={254} /></label>
          <label className={styles.consent}><input type="checkbox" name="consent" value="yes" required={enabled} /> I agree that ZQ may use these details to respond to this enquiry.</label>
          {provider && <Link href="/privacy-policy/" prefetch={false}>Read the privacy policy</Link>}
        </fieldset>
    </>
  );
  return (
    <>
      <p className="eyebrow">ZQ Property Clearance</p>
      <h1>Request a clearance assessment</h1>
      <p>Tell us what needs clearing and when. We confirm the scope with you before providing a written fixed-price quotation.</p>
      <section className="estimator" aria-labelledby="clearance-brief-title">
        <h2 id="clearance-brief-title">Your clearance brief</h2>
        <p id="preview-note">{provider
          ? 'You do not need a full inventory. Tell us what needs clearing, what must stay and any access or timing requirements.' : enabled
          ? 'Internal rehearsal only. Use fictional contact and property details, with a reserved email such as name@example.test. No real notifications are sent.'
          : 'Preview only. Contact and property details are disabled and cannot be sent. Please do not enter personal details.'}</p>
        {provider ? <ClearanceProviderForm {...provider}>{fields}</ClearanceProviderForm> : database ? (
          <ClearanceForm submissionId={(retry && reference) || randomUUID()} initialMessage={notice}>{fields}</ClearanceForm>
        ) : fields}
      </section>
      <p><Link href="/property-clearance-adelaide/" prefetch={false}>Back to house clearance</Link></p>
    </>
  );
}
