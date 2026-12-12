import { createElement, Fragment, type ReactNode } from 'react';
import type { PublicNode } from './public-pages';

const voidTags = new Set(['img', 'source', 'br', 'hr']);

export function PublicContent({ nodes, tableClassName, slots }: {
  nodes: readonly PublicNode[];
  tableClassName?: string;
  slots?: Readonly<Record<string, ReactNode>>;
}) {
  function render(node: PublicNode, key: number): ReactNode {
    if (typeof node === 'string') return node;
    const { tag, children, ...attrs } = node;
    if (attrs.id && slots && Object.hasOwn(slots, attrs.id)) {
      return <Fragment key={key}>{slots[attrs.id]}</Fragment>;
    }
    // Generated attributes have passed the source projection allowlist.
    const element = createElement(tag, { key, ...attrs }, voidTags.has(tag) ? undefined : children.map(render));
    return tag === 'table' && tableClassName ? <div className={tableClassName} key={key}>{element}</div> : element;
  }
  return <>{nodes.map(render)}</>;
}
