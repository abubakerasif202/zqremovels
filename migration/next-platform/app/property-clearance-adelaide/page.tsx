import type { Metadata } from 'next';
import Link from 'next/link';
import { specialistClearancePages } from '../../lib/specialist-clearance';

export const metadata: Metadata = {
  title: 'House Clearance Adelaide',
  description: 'House clearance in Adelaide for a single room or an entire property. Get an assessed quote for unwanted furniture and household contents.',
  alternates: { canonical: '/property-clearance-adelaide/' },
};

export default function ClearanceHub() {
  return (
    <>
      <p className="eyebrow">ZQ Property Clearance</p>
      <h1>House Clearance Adelaide</h1>
      <p>Clear a single room or an entire property. Tell us what stays, what goes and when you need the property ready. ZQ assesses the contents, access and disposal before giving you a written fixed-price quote.</p>
      <Link className="button" href="/get-clearance-quote/?service=full" prefetch={false}>Preview a house clearance enquiry</Link>
      <div className="pathways">
        <section>
          <h2>Full house clearance or partial?</h2>
          <p>For a full clearance, list the rooms, cupboards and outdoor areas to include. A partial clearance can cover a single room or selected belongings. Mark everything that needs to stay.</p>
          <Link href="/get-clearance-quote/?service=partial" prefetch={false}>Preview a partial clearance enquiry</Link>
        </section>
        <section>
          <h2>Removalist or clearance service?</h2>
          <p>A removalist moves the belongings you are keeping to another address. A clearance removes belongings you no longer want, so it is assessed and quoted for the agreed job.</p>
          <Link href="/removalists-adelaide-prices/" prefetch={false}>How Adelaide moving prices work</Link>
        </section>
      </div>
      <section className="estimator" aria-labelledby="clearance-services">
        <h2 id="clearance-services">Specialist clearance services and pricing</h2>
        <ul>
          {specialistClearancePages.map(({ slug, label }) => (
            <li key={slug}><Link href={`/${slug}/`} prefetch={false}>{label}</Link></li>
          ))}
        </ul>
      </section>
      <section className="estimator">
        <h2>Prepare for a house clearance</h2>
        <ol>
          <li>List what stays, what is going to another address and what is ready for clearance.</li>
          <li>Note areas outside the scope, and leave disputed belongings off the list.</li>
          <li>Confirm who can authorise the scope and arrange access. Include the handover date if known.</li>
        </ol>
      </section>
    </>
  );
}
