import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import hero from '../../../media/responsive/home-local-hero-branded-480w.webp';

export const metadata: Metadata = {
  title: 'Professional Removalists & House Clearance in Adelaide',
  description: 'Plan an Adelaide move or property clearance. Explore the moving rate table and get an indicative moving estimate.',
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Adelaide, South Australia</p>
          <h1>Professional Removalists &amp; House Clearance in Adelaide</h1>
          <p>Plan what needs to move to the new address and what needs to be cleared from the old one.</p>
          <div className="actions">
            <a className="button" href="#moving">Moving quote pathway</a>
            <Link className="button secondary" href="/get-clearance-quote/" prefetch={false}>Preview a house clearance quote</Link>
          </div>
        </div>
        <Image src={hero} alt="" unoptimized loading="eager" className="hero-image" />
      </section>
      <div className="pathways">
        <section id="moving">
          <p className="eyebrow">01 / Removals</p>
          <h2>Plan your move</h2>
          <p>Compare truck packages, see the minimum charge, and estimate the cost of an hourly move. Quote submission is disabled in this local candidate.</p>
          <Link href="/removalists-adelaide-prices/" prefetch={false}>View moving prices and estimate</Link>
        </section>
        <section id="clearance">
          <p className="eyebrow">02 / House clearance</p>
          <h2>Scope a property clearance</h2>
          <p>List what stays, what needs removing and any access or handover constraints. Clearance work is individually quoted and does not use hourly moving packages.</p>
          <Link href="/property-clearance-adelaide/" prefetch={false}>Explore house clearance</Link>
        </section>
      </div>
    </>
  );
}
