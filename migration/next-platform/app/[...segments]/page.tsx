import { createElement, type ReactNode } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { specialistClearancePages, type ClearanceNode } from '../../lib/specialist-clearance';
import { publicMetadata, publicPages, publicPagesByRoute, type PublicNode } from '../../lib/public-pages';
import { PublicJsonLd } from '../../lib/public-json-ld';
import styles from './specialist.module.css';

type Route = { params: Promise<{ segments: string[] }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return [
    ...specialistClearancePages.map(({ slug }) => ({ segments: [slug] })),
    ...publicPages.map(({ route }) => ({ segments: route.split('/').filter(Boolean) })),
  ];
}

async function resolvePage(params: Route['params']) {
  const { segments } = await params;
  const route = '/' + segments.join('/') + '/';
  const specialist = segments.length === 1 ? specialistClearancePages.find(({ slug }) => slug === segments[0]) : undefined;
  const page = publicPagesByRoute.get(route);
  if (!page && !specialist) notFound();
  return { route, specialist, page };
}

export async function generateMetadata({ params }: Route): Promise<Metadata> {
  return publicMetadata((await resolvePage(params)).route);
}

function renderSpecialist(node: ClearanceNode, key: number): ReactNode {
  if (typeof node === 'string') return node;
  return createElement(node.tag, {
    key,
    ...(node.id ? { id: node.id } : {}),
    ...(node.href ? { href: node.href } : {}),
    ...(node.quote ? { className: 'button' } : {}),
  }, node.children.map(renderSpecialist));
}

const voidTags = new Set(['img', 'source', 'br', 'hr']);
function renderPublic(node: PublicNode, key: number): ReactNode {
  if (typeof node === 'string') return node;
  const { tag, children, ...attrs } = node;
  // Generated attributes have passed the source projection allowlist.
  const rendered = createElement(tag, { key, ...attrs }, voidTags.has(tag) ? undefined : children.map(renderPublic));
  return tag === 'table' ? <div className={styles.tableWrap} key={key}>{rendered}</div> : rendered;
}

export default async function PublicRoute({ params }: Route) {
  const { route, specialist, page } = await resolvePage(params);
  return <>
    <PublicJsonLd route={route} />
    <article className={styles.guide}>{specialist ? specialist.nodes.map(renderSpecialist) : page?.nodes.map(renderPublic)}</article>
  </>;
}
