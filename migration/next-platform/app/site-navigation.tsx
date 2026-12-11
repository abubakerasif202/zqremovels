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

function NavLink({ href, children, native }: { href: string; children: React.ReactNode; native: boolean }) {
  return native ? <a href={href}>{children}</a> : <Link href={href} prefetch={false}>{children}</Link>;
}

function LinkGroup({ label, entries, native }: {
  label: string; entries: readonly (readonly [string, string])[]; native: boolean;
}) {
  return (
    <details className="nav-group">
      <summary>{label}</summary>
      <ul>
        {entries.map(([href, text]) => (
          <li key={href}><NavLink href={href} native={native}>{text}</NavLink></li>
        ))}
      </ul>
    </details>
  );
}

export function SiteNavigation({ native = false }: { native?: boolean }) {
  return (
    <nav aria-label="Main navigation" className="site-navigation">
      <LinkGroup label="Moving services" entries={moving} native={native} />
      <NavLink href="/property-clearance-adelaide/" native={native}>House clearance</NavLink>
      <NavLink href="/removalists-adelaide-prices/" native={native}>Pricing</NavLink>
      <LinkGroup label="Service areas" entries={areas} native={native} />
      <NavLink href="/adelaide-moving-guides/" native={native}>Moving guides</NavLink>
      <NavLink href="/contact-us/" native={native}>Contact</NavLink>
    </nav>
  );
}
