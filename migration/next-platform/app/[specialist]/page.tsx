import { createElement, type ReactNode } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { specialistClearancePages, type ClearanceNode } from '../../lib/specialist-clearance';
import styles from './specialist.module.css';

type Route = { params: Promise<{ specialist: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return specialistClearancePages.map(({slug}) => ({ specialist: slug }));
}

async function resolvePage(params: Route['params']) {
  const { specialist } = await params;
  const page = specialistClearancePages.find(({slug}) => slug === specialist);
  if (!page) notFound();
  return page;
}

export async function generateMetadata({params}: Route): Promise<Metadata> {
  const page = await resolvePage(params);
  return {
    title: { absolute: page.title },
    description: page.description,
    alternates: { canonical: page.canonical },
    robots: { index: false, follow: false },
  };
}

function renderNode(node: ClearanceNode, key: number): ReactNode {
  if (typeof node === 'string') return node;
  return createElement(node.tag, {
    key,
    ...(node.id ? { id: node.id } : {}),
    ...(node.href ? { href: node.href } : {}),
    ...(node.quote ? { className: 'button' } : {}),
  }, node.children.map(renderNode));
}

export default async function SpecialistClearance({params}: Route) {
  const page = await resolvePage(params);
  return <article className={styles.guide}>{page.nodes.map(renderNode)}</article>;
}
