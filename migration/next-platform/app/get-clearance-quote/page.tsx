import type { Metadata } from 'next';
import Link from 'next/link';
import { QuoteServiceSelector } from '../quote-service-selector';
import { ClearanceQuotePanel, type ClearanceQuoteQuery } from './clearance-quote-panel';

export const metadata: Metadata = {
  title: 'Request a clearance assessment',
  description: 'Request an assessed fixed-price clearance quotation for your Adelaide property.',
  alternates: { canonical: '/get-clearance-quote/' },
  robots: { index: false, follow: false },
};

export default async function ClearanceQuote({ searchParams }: { searchParams: Promise<ClearanceQuoteQuery> }) {
  const query = await searchParams;
  return (
    <>
      <p className="eyebrow">ZQ Property Clearance</p>
      <h1>Request a clearance assessment</h1>
      <p>Tell us what needs clearing and when. We confirm the scope with you before providing a written fixed-price quotation.</p>
      <QuoteServiceSelector selected="clearance" />
      <ClearanceQuotePanel query={query} />
      <p><Link href="/property-clearance-adelaide/" prefetch={false}>Back to house clearance</Link></p>
    </>
  );
}
