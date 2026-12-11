import { Fragment } from 'react';
import { publicSeoByRoute } from './public-pages';

export function PublicJsonLd({ route }: { route: string }) {
  const page = publicSeoByRoute.get(route);
  if (!page) throw new Error('Missing structured data contract: ' + route);
  // The source projection reparses JSON-LD and escapes '<' before this script boundary.
  return <Fragment>{page.jsonLd.map((json, i) => <script type="application/ld+json" key={i}>{json}</script>)}</Fragment>;
}
