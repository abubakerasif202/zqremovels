import { createElement, type ReactNode } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { specialistClearancePages, type ClearanceNode } from '../../lib/specialist-clearance';
import { publicMetadata, publicPages, publicPagesByRoute } from '../../lib/public-pages';
import { PublicContent } from '../../lib/public-content';
import { PublicJsonLd } from '../../lib/public-json-ld';
import styles from './specialist.module.css';

type Route = { params: Promise<{ segments: string[] }> };
const quoteFollowUpDescription = 'What to expect after submitting a quote request to ZQ Removals Adelaide.';
const showProductionQuoteFollowUp = (route: string) =>
  route === '/thank-you/' && process.env.ZQ_RENDER_PRODUCTION === '1';

export const dynamicParams = false;
export function generateStaticParams() {
  return [
    ...specialistClearancePages.map(({ slug }) => ({ segments: slug.split('/') })),
    ...publicPages.filter(({ route }) => route !== '/contact-us/').map(({ route }) => ({ segments: route.split('/').filter(Boolean) })),
  ];
}

async function resolvePage(params: Route['params']) {
  const { segments } = await params;
  const route = '/' + segments.join('/') + '/';
  const slugPath = segments.join('/');
  const specialist = specialistClearancePages.find(({ slug }) => slug === slugPath);
  const page = publicPagesByRoute.get(route);
  if (!page && !specialist) notFound();
  return { route, specialist, page };
}

export async function generateMetadata({ params }: Route): Promise<Metadata> {
  const { route } = await resolvePage(params);
  const metadata = publicMetadata(route);
  if (!showProductionQuoteFollowUp(route)) return metadata;
  return {
    ...metadata,
    description: quoteFollowUpDescription,
    openGraph: { ...metadata.openGraph, description: quoteFollowUpDescription },
    twitter: { ...metadata.twitter, description: quoteFollowUpDescription },
  };
}

function renderSpecialist(node: ClearanceNode, key: number): ReactNode {
  if (typeof node === 'string') return node;
  return createElement(node.tag, {
    key,
    ...(node.id ? { id: node.id } : {}),
    ...(node.href ? { href: node.href } : {}),
    ...(node.quote ? { className: 'button' } : {}),
  }, node.quote && process.env.ZQ_RENDER_PRODUCTION !== '1' ? 'Preview a clearance enquiry' : node.children.map(renderSpecialist));
}

export default async function PublicRoute({ params }: Route) {
  const { route, specialist, page } = await resolvePage(params);
  if (showProductionQuoteFollowUp(route)) {
    return <article className={styles.guide}>
      <h1>Quote request follow-up</h1>
      <p>If you successfully submitted a quote request, the ZQ Removals team will review it and contact you about the next steps.</p>
      <p>This page does not confirm a booking or final quote. If you are unsure whether your request went through, contact us before submitting it again.</p>
      <Link href="/contact-us/" prefetch={false}>Contact ZQ Removals</Link>
    </article>;
  }
  return <>
    <PublicJsonLd route={route} />
    <article className={styles.guide}>{specialist ? specialist.nodes.map(renderSpecialist) : page && <PublicContent nodes={page.nodes} tableClassName={styles.tableWrap} />}</article>
  </>;
}
