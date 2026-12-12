import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import businessIdentity from '../.generated/business-contract.json';
import publicSeo from '../.generated/public-seo.json';
import logo from '../../../brand-logo-96.webp';
import { SiteNavigation } from './site-navigation';
import { ProductionConsent } from './production-consent';
import { specialistClearancePages } from '../lib/specialist-clearance';
import './globals.css';

const production = process.env.ZQ_RENDER_PRODUCTION === '1';
const gaId = process.env.VITE_GA_MEASUREMENT_ID || process.env.GA_MEASUREMENT_ID || '';
const trackingConfig = { gtmId: 'GTM-WJGKPXFL', gaMeasurementId: /^G-[A-Z0-9]+$/.test(gaId) ? gaId : undefined };
const analyticsContexts = Object.fromEntries(publicSeo.flatMap(({ route, analyticsContext }) =>
  analyticsContext ? [[route, analyticsContext]] : []));
const clearancePaths = ['/get-clearance-quote/', '/property-clearance-adelaide/',
  ...specialistClearancePages.map(({ canonical }) => new URL(canonical, businessIdentity.siteUrl).pathname)];

export const metadata: Metadata = {
  metadataBase: new URL(businessIdentity.siteUrl),
  title: { default: businessIdentity.listingName, template: `%s | ${businessIdentity.listingName}` },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-AU">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {!production && <aside className="preview" aria-label="Environment status">
          Local development • No live enquiries, bookings, payments or analytics
        </aside>}
        <header className="frame site-header">
          <Link href="/" prefetch={false} className="brand">
            <Image src={logo} width={48} height={48} alt="" unoptimized />
            {businessIdentity.listingName}
          </Link>
          <div className="desktop-navigation"><SiteNavigation /></div>
          <details className="mobile-navigation">
            <summary>Menu</summary>
            <SiteNavigation native />
          </details>
        </header>
        <main id="main" className="frame" tabIndex={-1}>{children}</main>
        <footer className="frame site-footer">
          <section>
            <strong>{businessIdentity.listingName}</strong>
            <p>Adelaide removals and assessed property clearance.</p>
            <a href={'tel:' + businessIdentity.phone.tel}>Call {businessIdentity.phone.display}</a>
            <p><a href={'mailto:' + businessIdentity.email}>{businessIdentity.email}</a></p>
          </section>
          <nav aria-label="Footer navigation">
            <Link href="/contact-us/" prefetch={false}>Contact</Link>
            <Link href="/property-clearance-adelaide/" prefetch={false}>House clearance</Link>
            <Link href="/privacy-policy/" prefetch={false}>Privacy policy</Link>
            <Link href="/terms-and-conditions/" prefetch={false}>Terms and conditions</Link>
          </nav>
        </footer>
        {production && <ProductionConsent config={trackingConfig} clearancePaths={clearancePaths} contexts={analyticsContexts} />}
      </body>
    </html>
  );
}
