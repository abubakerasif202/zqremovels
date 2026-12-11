import Link from 'next/link';

const moving = [
  ['/house-removals-adelaide/', 'House removals'],
  ['/apartment-removalists-adelaide/', 'Apartment removals'],
  ['/furniture-removalists-adelaide/', 'Furniture removals'],
  ['/office-removals-adelaide/', 'Office removals'],
  ['/packing-services-adelaide/', 'Packing services'],
  ['/interstate-removals-adelaide/', 'Interstate removals'],
] as const;

const areas = [
  ['/removalists-adelaide/', 'Adelaide'],
  ['/removalists-northern-adelaide/', 'Northern Adelaide'],
  ['/removalists-southern-adelaide/', 'Southern Adelaide'],
] as const;

function LinkGroup({ label, entries }: { label: string; entries: readonly (readonly [string, string])[] }) {
  return (
    <details className="nav-group">
      <summary>{label}</summary>
      <ul>
        {entries.map(([href, text]) => (
          <li key={href}><Link href={href} prefetch={false}>{text}</Link></li>
        ))}
      </ul>
    </details>
  );
}

export function SiteNavigation() {
  return (
    <nav aria-label="Main navigation" className="site-navigation">
      <LinkGroup label="Moving services" entries={moving} />
      <Link href="/property-clearance-adelaide/" prefetch={false}>House clearance</Link>
      <Link href="/removalists-adelaide-prices/" prefetch={false}>Pricing</Link>
      <LinkGroup label="Service areas" entries={areas} />
      <Link href="/adelaide-moving-guides/" prefetch={false}>Moving guides</Link>
      <Link href="/contact-us/" prefetch={false}>Contact</Link>
    </nav>
  );
}
