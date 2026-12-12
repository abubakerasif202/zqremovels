import type { Metadata } from 'next';
import projected from '../.generated/public-pages.json';
import metadata from '../.generated/public-seo.json';

type PublicAttributes = {
  readonly id?: string;
  readonly href?: string;
  readonly src?: string;
  readonly srcSet?: string;
  readonly sizes?: string;
  readonly alt?: string;
  readonly width?: number;
  readonly height?: number;
  readonly loading?: string;
  readonly media?: string;
  readonly scope?: string;
  readonly type?: string;
  readonly rowSpan?: number;
  readonly colSpan?: number;
};

export type PublicNode = string | (PublicAttributes & {
  readonly tag: string;
  readonly children: readonly PublicNode[];
});

type Social = {
  readonly title?: string;
  readonly description?: string;
  readonly image?: string;
  readonly imageAlt?: string;
  readonly siteName?: string;
  readonly locale?: string;
};

type PublicSeo = {
  readonly route: string;
  readonly canonical: string;
  readonly title: string;
  readonly description: string;
  readonly h1: string;
  readonly intendedRobots: string;
  readonly jsonLd: readonly string[];
  readonly openGraph: Social;
  readonly twitter: Social;
};

type PublicPage = PublicSeo & { readonly nodes: readonly PublicNode[] };

export const publicPages: readonly PublicPage[] = projected;
export const publicPagesByRoute = new Map(publicPages.map((page) => [page.route, page]));
export const publicSeoByRoute = new Map<string, PublicSeo>(metadata.map((page) => [page.route, page]));

export function publicMetadata(route: string): Metadata {
  const page = publicSeoByRoute.get(route);
  if (!page) throw new Error('Missing public metadata: ' + route);
  const { openGraph, twitter } = page;
  const directives = new Set(page.intendedRobots.toLowerCase().split(',').map((directive) => directive.trim()));
  return {
    title: { absolute: page.title },
    description: page.description,
    alternates: { canonical: page.canonical },
    robots: process.env.ZQ_RENDER_INTENDED_INDEXING === '1'
      ? {
        index: directives.has('index') && !directives.has('noindex'),
        follow: directives.has('follow') && !directives.has('nofollow'),
        ...(directives.has('max-image-preview:large') ? { 'max-image-preview': 'large' } : {}),
      }
      : { index: false, follow: false },
    openGraph: {
      url: page.canonical,
      title: openGraph.title || page.title,
      description: openGraph.description || page.description,
      ...(openGraph.locale ? { locale: openGraph.locale } : {}),
      ...(openGraph.siteName ? { siteName: openGraph.siteName } : {}),
      ...(openGraph.image ? { images: [{ url: openGraph.image, alt: openGraph.imageAlt || page.title }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: twitter.title || page.title,
      description: twitter.description || page.description,
      ...(twitter.image ? { images: [{ url: twitter.image, alt: twitter.imageAlt || page.title }] } : {}),
    },
  };
}
