import type { Metadata } from 'next';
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
  searchParams: Promise<{ service?: string | string[] }>;
}) {
  const { service } = await searchParams;
  const selected = typeof service === 'string' && Object.hasOwn(clearance.clearanceServices, service) ? service : '';

  return (
    <>
      <p className="eyebrow">ZQ Property Clearance</p>
      <h1>Request a clearance assessment</h1>
      <p>Tell us what needs clearing and when. We confirm the scope with you before providing a written fixed-price quotation.</p>
      <section className="estimator" aria-labelledby="clearance-brief-title">
        <h2 id="clearance-brief-title">Your clearance brief</h2>
        <p id="preview-note">Preview only. Contact and property details are disabled and cannot be sent. Please do not enter personal details.</p>
        {/* Intentionally no form or action: the local slice must never submit. */}
        <fieldset className={styles.fields} aria-describedby="preview-note">
          <legend>Property and timing</legend>
          <label>Clearance type
            <select name="service" defaultValue={selected}>
              <option value="">Choose a clearance type</option>
              {Object.entries(clearance.clearanceServices).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>Approximate property size
            <select name="propertySize" defaultValue="">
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
          <label>Property suburb <input name="suburb" disabled /></label>
          <label>Required completion date (optional) <input type="date" name="requiredDate" disabled /></label>
          <label>Brief description <textarea name="notes" rows={4} aria-describedby="clearance-brief-help" disabled /></label>
          <p id="clearance-brief-help">Include what goes, what stays and any access issues. Leave out keys, documents and details about other people.</p>
        </fieldset>
        <fieldset className={styles.fields} disabled>
          <legend>Contact details</legend>
          <label>Full name <input name="name" /></label>
          <label>Phone number <input type="tel" name="phone" /></label>
          <label>Email address <input type="email" name="email" /></label>
          <label className={styles.consent}><input type="checkbox" name="consent" /> I agree that ZQ may use these details to respond to this enquiry.</label>
        </fieldset>
      </section>
      <p><Link href="/property-clearance-adelaide/" prefetch={false}>Back to house clearance</Link></p>
    </>
  );
}
