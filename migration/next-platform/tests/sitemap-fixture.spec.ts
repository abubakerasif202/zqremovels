import { expect, test } from '@playwright/test';
import canonicalPaths from './fixtures/live-canonical-paths.json' with { type: 'json' };

import imagePairs from './fixtures/live-sitemap-image-pairs.json' with { type: 'json' };

const origin = 'https://zqremovalsadelaide.com.au';
const pageFeeds = {
  '/sitemap-pages.xml': 7,
  '/sitemap-services.xml': 25,
  '/sitemap-suburbs.xml': 46,
  '/sitemap-guides.xml': 11,
} as const;
const imageFeed = '/sitemap-images.xml';

function urls(xml: string, tag: 'loc' | 'image:loc' = 'loc') {
  return [...xml.matchAll(new RegExp('<' + tag + '>([^<]+)</' + tag + '>', 'g'))].map((match) => match[1]);
}

test('stages five sitemap feeds with all approved public URLs and served images', async ({ request, baseURL }) => {
  const base = new URL(baseURL ?? '');
  expect(base.protocol).toBe('http:');
  expect(base.hostname).toBe('127.0.0.1');

  const responses = await Promise.all(['/sitemap.xml', ...Object.keys(pageFeeds), imageFeed].map(async (path) => {
    const result = await request.get(path, { maxRedirects: 0 });
    try {
      expect(result.status(), path).toBe(200);
      expect(result.headers()['content-type'], path).toContain('application/xml');
      expect(result.headers()['x-robots-tag'], path).toContain('noindex');
      const xml = await result.text();
      expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), path).toBe(true);
      return [path, xml] as const;
    } finally {
      await result.dispose();
    }
  }));
  const index = responses[0][1];
  expect(urls(index)).toEqual([...Object.keys(pageFeeds), imageFeed].map((path) => origin + path));

  const allPages: string[] = [];
  for (const [path, xml] of responses.slice(1, -1)) {
    const entries = urls(xml);
    expect(entries, path).toHaveLength(pageFeeds[path as keyof typeof pageFeeds]);
    allPages.push(...entries);
  }
  expect(allPages.sort()).toEqual(canonicalPaths.map((path) => origin + path).sort());

  const imageXml = responses.at(-1)?.[1] ?? '';
  const imagePages = urls(imageXml);
  expect(new Set(imagePages).size).toBe(65);
  expect(imagePages.every((page) => allPages.includes(page))).toBe(true);
  const imagePaths = urls(imageXml, 'image:loc');
  const pairs = [...imageXml.matchAll(/<url>([\s\S]*?)<\/url>/g)].flatMap(([, entry]) => {
    const [page] = urls(entry);
    return urls(entry, 'image:loc').map((image) => new URL(page).pathname + ' => ' + new URL(image).pathname);
  });
  expect(pairs.sort()).toEqual([...imagePairs].sort());
  expect(imagePaths).toContain(origin + '/media/house-clearance-home-960w.webp');
  expect(new Set(imagePaths).size).toBe(8);
  for (const url of new Set(imagePaths)) {
    expect(new URL(url).origin).toBe(origin);
    const result = await request.get(new URL(url).pathname, { maxRedirects: 0 });
    try {
      expect(result.status(), url).toBe(200);
      expect(result.headers()['content-type'], url).toContain('image/webp');
    } finally {
      await result.dispose();
    }
  }

  const legacy = await request.get('/sitemap-index.xml', { maxRedirects: 0 });
  try {
    expect(legacy.status()).toBe(308);
    expect(legacy.headers().location).toBe('/sitemap.xml');
  } finally {
    await legacy.dispose();
  }
});
