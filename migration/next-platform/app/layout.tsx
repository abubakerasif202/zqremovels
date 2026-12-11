import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import businessIdentity from '../.generated/business-contract.json';
import logo from '../../../brand-logo-96.webp';
import './globals.css';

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
        <aside className="preview" aria-label="Environment status">
          Local development • No enquiries, bookings, payments or analytics
        </aside>
        <header className="frame site-header">
          <Link href="/" prefetch={false} className="brand">
            <Image src={logo} width={48} height={48} alt="" unoptimized />
            {businessIdentity.listingName}
          </Link>
          <nav aria-label="Main navigation">
            <Link href="/#moving" prefetch={false}>Moving</Link>
            <Link href="/property-clearance-adelaide/" prefetch={false}>House clearance</Link>
            <Link href="/removalists-adelaide-prices/" prefetch={false}>Moving prices</Link>
          </nav>
        </header>
        <main id="main" className="frame" tabIndex={-1}>{children}</main>
      </body>
    </html>
  );
}
