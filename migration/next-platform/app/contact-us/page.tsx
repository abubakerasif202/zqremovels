import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { PublicContent } from '../../lib/public-content';
import { PublicJsonLd } from '../../lib/public-json-ld';
import { publicMetadata, publicPagesByRoute } from '../../lib/public-pages';
import { estimateLocalMove } from '../../lib/moving-estimate';
import { movingInventorySelection } from '../../lib/moving-quote-transfer';
import { createLocalMovingDatabase } from '../../lib/moving-postgres-local.mjs';
import { publicQuoteConfig } from '../../lib/public-quote-config.mjs';
import { isMoveScope, movingMessage } from './form-contract';
import { MovingForm } from './moving-form';
import { QuoteServiceSelector } from '../quote-service-selector';
import { ClearanceQuotePanel } from '../get-clearance-quote/clearance-quote-panel';
import styles from '../[...segments]/specialist.module.css';

const route = '/contact-us/';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const metadata = publicMetadata(route);

export default async function ContactPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const page = publicPagesByRoute.get(route);
  if (!page) throw new Error('The tracked contact-page projection is missing.');
  const query = await searchParams;
  const selected = query.quote === 'clearance' ? 'clearance' : 'moving';
  const database = selected === 'moving' ? createLocalMovingDatabase() : null;
  const scope = isMoveScope(query.scope) ? query.scope : 'local';
  const itemPackage = typeof query.package === 'string'
    && (scope === 'local' || query.package !== 'small')
    && ['small', 'large2', 'large3'].includes(query.package) ? query.package : '';
  const minutes = typeof query.minutes === 'string' && estimateLocalMove('large2', query.minutes) ? query.minutes : '';
  const inventory = movingInventorySelection(query.inventoryItem);
  const reference = typeof query.submissionId === 'string' && uuid.test(query.submissionId) ? query.submissionId : undefined;
  const status = typeof query.moveResult === 'string' ? query.moveResult : '';
  const retry = status === 'pending' || status === 'invalid';
  let initialMessage: string | undefined;
  let receiptConfirmed = false;
  if (status && database) {
    if ((status === 'accepted' || status === 'duplicate') && reference) {
      try {
        receiptConfirmed = await database.hasAccepted(reference);
      } catch {
        receiptConfirmed = false;
      }
      initialMessage = receiptConfirmed ? movingMessage(status) : movingMessage('unavailable');
    } else {
      initialMessage = movingMessage(status === 'accepted' || status === 'duplicate' ? 'unavailable' : status);
    }
  }

  const provider = selected === 'moving' && !database ? publicQuoteConfig('moving') : null;
  const quote = database || provider ? <MovingForm
    submissionId={(retry && reference) || randomUUID()}
    values={{ scope, packageKey: itemPackage, minutes, inventory }}
    initialMessage={initialMessage}
    receiptConfirmed={receiptConfirmed}
    provider={provider && provider.fields ? { action: provider.action, fields: provider.fields } : undefined}
  /> : <section id="quote-form" className="estimator" aria-labelledby="moving-preview">
    <h2 id="moving-preview">Moving quote preview</h2>
    <p>Moving enquiries are disabled in this local review. No information is sent.</p>
    <p><Link href="/removalists-adelaide-prices/#estimate" prefetch={false}>Calculate an indicative moving cost</Link></p>
  </section>;

  return <>
    <PublicJsonLd route={route} />
    <article className={styles.guide}>
      <PublicContent nodes={page.nodes} tableClassName={styles.tableWrap} slots={{ 'quote-form': <>
        <QuoteServiceSelector selected={selected} />
        {selected === 'clearance' ? <ClearanceQuotePanel query={query} /> : quote}
      </> }} />
    </article>
  </>;
}
