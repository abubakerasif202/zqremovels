import Image from 'next/image';
import Link from 'next/link';
import contract from '../.generated/business-contract.json';
import { formatMoney } from '../../../site-src/data/pricing-math.mjs';
import { maxEstimateMinutes, packages } from '../lib/moving-estimate';
import { publicMetadata } from '../lib/public-pages';
import { specialistClearancePages } from '../lib/specialist-clearance';
import { PublicJsonLd } from '../lib/public-json-ld';
import hero from '../../../media/home-local-hero-branded.webp';
import clearance from '../../../media/house-clearance-home-960w.webp';
import { MovingTruck, ServiceTicker } from './home-motion';
import styles from './home.module.css';

export const metadata = publicMetadata('/');

const movingServices = [
  ['House removals', '/house-removals-adelaide/', 'Plan what moves, how the truck can access the property and what needs special handling.'],
  ['Apartment removals', '/apartment-removalists-adelaide/', 'Prepare for stairs, lifts and parking before moving day.'],
  ['Office removals', '/office-removals-adelaide/', 'Organise equipment, building access and the order of your office move.'],
  ['Interstate removals', '/interstate-removals-adelaide/', 'Share the route, dates and inventory so the move can be scoped.'],
  ['Furniture removals', '/furniture-removalists-adelaide/', 'List the large, fragile or awkward pieces and the access at both ends.'],
  ['Packing services', '/packing-services-adelaide/', 'Say what needs packing before moving day so it can be quoted.'],
] as const;

export default function HomePage() {
  return (
    <>
      <PublicJsonLd route="/" />
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.intro}>
          <p className="eyebrow">Adelaide • Removals and property clearance</p>
          <h1 id="home-title">Professional Removalists &amp; <span>House Clearance</span> in Adelaide</h1>
          <p>Move what you’re keeping. Clear what you’re leaving behind. Choose the right enquiry for your property and get the scope clear before the day.</p>
          <div className="actions">
            <Link className="button" href="/contact-us/#quote-form" prefetch={false}>Get a Moving Quote</Link>
            <Link className="button secondary" href="/get-clearance-quote/" prefetch={false}>Get a House Clearance Quote</Link>
          </div>
          {process.env.ZQ_RENDER_PRODUCTION !== '1' && <p className={styles.preview}>Local preview. No real enquiries, payments or bookings.</p>}
          <div className={styles.trust}>
            <span>Adelaide-based team</span>
            <a href={contract.mapsUrl}>Read ZQ reviews on Google</a>
            <a href={'tel:' + contract.phone.tel}>Call {contract.phone.display}</a>
          </div>
        </div>
        <div className={styles.visual}>
          <Image src={hero} alt="ZQ Removals’ branded Adelaide moving vehicle" unoptimized loading="eager" fetchPriority="high" />
        </div>
      </section>

      <ServiceTicker words={movingServices.map(([label]) => label)} />

      <section id="moving" className={`${styles.section} ${styles.light}`} aria-labelledby="moving-title">
        <p className="eyebrow">01 / Removals</p>
        <h2 id="moving-title">Plan the move that fits your property</h2>
        <div className={styles.services}>
          {movingServices.map(([label, href, description]) => (
            <article key={href}>
              <h3><Link href={href} prefetch={false}>{label}</Link></h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="clearance" className={styles.clearance} aria-labelledby="clearance-title">
        <Image src={clearance} alt="" unoptimized loading="lazy" />
        <div>
          <p className="eyebrow">02 / Property clearance</p>
          <h2 id="clearance-title">Clear a room, a garage or a whole property</h2>
          <p>Tell us what stays, what needs removing and when the property must be ready. Clearance work is individually assessed and quoted, not billed using hourly moving packages.</p>
          <ul className={styles.links}>
            {specialistClearancePages.map(({ slug, label }) => <li key={slug}><Link href={`/${slug}/`} prefetch={false}>{label}</Link></li>)}
          </ul>
          <Link className="button" href="/property-clearance-adelaide/" prefetch={false}>Explore house clearance</Link>
        </div>
      </section>

      <section className={`${styles.section} ${styles.light}`} aria-labelledby="pricing-title">
        <p className="eyebrow">03 / Moving prices</p>
        <h2 id="pricing-title">Know the minimum before you estimate</h2>
        <p>{contract.movingPolicy}</p>
        <div className={styles.rates}>
          {packages.map((item) => (
            <article key={item.key}>
              <h3>{item.label}</h3>
              <strong>{formatMoney(item.minimum.inc)}</strong>
              <p>Minimum including GST</p>
            </article>
          ))}
        </div>
        <div className={styles.estimate}>
          <form action="/removalists-adelaide-prices/#estimate" method="get" aria-label="Estimate moving cost">
            <label>Moving package
              <select name="package" defaultValue="small">
                {packages.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
              </select>
            </label>
            <label>Estimated moving time (minutes)
              <input type="number" name="minutes" required min={1} max={maxEstimateMinutes} defaultValue={180} />
            </label>
            <button className="button" type="submit">Calculate estimate</button>
          </form>
          <p><Link href="/removalists-adelaide-prices/" prefetch={false}>View moving prices and estimate</Link></p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="planning-title">
        <p className="eyebrow">04 / Plan ahead</p>
        <h2 id="planning-title">Find your area and prepare for the day</h2>
        <div className={styles.services}>
          <article><h3>Adelaide service areas</h3><p><Link href="/removalists-adelaide/" prefetch={false}>Explore Adelaide removals</Link> and see separate coverage for <Link href="/removalists-northern-adelaide/" prefetch={false}>northern</Link> and <Link href="/removalists-southern-adelaide/" prefetch={false}>southern Adelaide</Link>.</p></article>
          <article><h3>Moving and handover guides</h3><p><Link href="/adelaide-moving-guides/" prefetch={false}>Plan with the moving guides</Link>, or use the <Link href="/adelaide-moving-guides/moving-house-checklist-adelaide/" prefetch={false}>moving house checklist</Link> to organise your inventory.</p></article>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="faq-title">
        <h2 id="faq-title">Questions before you enquire</h2>
        <details><summary>Is a moving estimate a confirmed quote?</summary><p>No. Use it for planning; the written quote confirms the scope and applicable charges.</p></details>
        <details><summary>Can I use the moving calculator for clearance?</summary><p>No. Clearance needs its own assessment of the contents, access and disposal.</p></details>
      </section>

      <MovingTruck />

      <section className={styles.conversion} aria-labelledby="ready-title">
        <h2 id="ready-title">Tell us what your property needs</h2>
        <div className="actions">
          <Link className="button" href="/contact-us/#quote-form" prefetch={false}>Start a moving enquiry</Link>
          <Link className="button secondary" href="/get-clearance-quote/" prefetch={false}>Start a clearance assessment</Link>
        </div>
      </section>
    </>
  );
}
