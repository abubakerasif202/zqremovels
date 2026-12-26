import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';

const SITE = 'https://zqremovalsadelaide.com.au';

test('robots.txt declares only the canonical sitemap index (avoids duplicate ai-sitemap warnings)', () => {
  const robots = readFileSync('site-dist/robots.txt', 'utf8');
  const sitemapLines = robots.split(/\r?\n/).filter((line) => /^Sitemap:/i.test(line.trim()));
  assert.deepEqual(sitemapLines, [`Sitemap: ${SITE}/sitemap.xml`]);
});

test('all moving guide Article/BlogPosting schemas include dates, image, and trailing-slash org URLs', () => {
  const guides = [
    'adelaide-moving-guides/estimate-moving-volume-adelaide/index.html',
    'adelaide-moving-guides/best-time-to-move-adelaide/index.html',
    'adelaide-moving-guides/office-relocation-checklist-adelaide/index.html',
    'adelaide-moving-guides/prepare-house-move-adelaide/index.html',
    'adelaide-moving-guides/removalists-cost-adelaide/index.html',
  ];
  for (const rel of guides) {
    const html = readFileSync(`site-dist/${rel}`, 'utf8');
    const blocks = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
    const articles = blocks
      .flatMap((m) => {
        const parsed = JSON.parse(m[1]);
        return Array.isArray(parsed) ? parsed : (parsed['@graph'] || [parsed]);
      })
      .filter((n) => [].concat(n['@type'] || []).some((t) => t === 'Article' || t === 'BlogPosting'));
    assert.ok(articles.length >= 1, `${rel} must contain an Article/BlogPosting node`);
    for (const art of articles) {
      assert.ok(art.datePublished, `${rel} missing datePublished`);
      assert.ok(art.dateModified, `${rel} missing dateModified`);
      assert.ok(art.image, `${rel} missing image`);
      if (art.author?.url) assert.equal(art.author.url, `${SITE}/`, `${rel} author.url must end with /`);
      if (art.publisher?.url) assert.equal(art.publisher.url, `${SITE}/`, `${rel} publisher.url must end with /`);
    }
  }
});

test('all clearance guide Article schemas and clearance BreadcrumbLists are complete and Home-rooted', () => {
  const pages = clearanceReleasePages(true);
  const indexable = pages.filter((p) => p.robots === 'index,follow');
  assert.ok(indexable.length >= 20, `expected >= 20 indexable clearance pages, got ${indexable.length}`);
  for (const page of indexable) {
    const schemas = page.jsonLd.map((block) => JSON.parse(block));
    const crumbs = schemas.filter((s) => s['@type'] === 'BreadcrumbList');
    assert.equal(crumbs.length, 1, `${page.canonical} must have exactly one BreadcrumbList`);
    assert.equal(crumbs[0].itemListElement[0].name, 'Home', `${page.canonical} breadcrumb must start at Home`);
    assert.equal(crumbs[0].itemListElement[0].item, `${SITE}/`, `${page.canonical} Home breadcrumb URL`);
    assert.equal(crumbs[0].itemListElement.at(-1).item, page.canonical, `${page.canonical} breadcrumb must end at self`);

    if (page.clearanceGuide && !page.clearanceGuideHub) {
      const article = schemas.find((s) => s['@type'] === 'Article');
      assert.ok(article, `${page.canonical} missing Article schema`);
      assert.ok(article.datePublished, `${page.canonical} missing datePublished`);
      assert.ok(article.dateModified, `${page.canonical} missing dateModified`);
      assert.equal(article.image, `${SITE}/zq-removals-social-share.webp`, `${page.canonical} missing image`);
      assert.equal(article.inLanguage, 'en-AU', `${page.canonical} missing inLanguage`);
    }
  }
});

test('priority clearance pages contain enriched practical tables/checklists and stay policy-safe', () => {
  const pages = clearanceReleasePages(true);
  const check = (slug, minWords, requiredPattern) => {
    const page = pages.find((p) => p.output === `${slug}/index.html`);
    assert.ok(page, `missing ${slug}`);
    const words = page.contentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').length;
    assert.ok(words >= minWords, `${slug} expected >= ${minWords} words, got ${words}`);
    assert.match(page.contentHtml, requiredPattern, `${slug} missing expected practical section`);
    assert.doesNotMatch(page.contentHtml, /\$\d/, `${slug} must not invent dollar figures`);
  };
  check('clearance-guides/rental-end-of-lease-clearance-adelaide', 650, /Rental clearance versus end-of-lease cleaning/);
  check('clearance-guides/what-happens-to-unwanted-furniture-adelaide', 750, /Typical pathways for unwanted furniture/);
  check('clearance-guides/downsizing-checklist-adelaide-families', 680, /4-week downsizing timeline/);
  check('aged-care-clearance-adelaide', 700, /Coordinating facility access/);
});

test('office removals page has valid aria-labelledby wiring and no direct north-adelaide redirect link', () => {
  const src = readFileSync('site-src/content/office-removals-adelaide/index.html', 'utf8');
  assert.match(src, /aria-labelledby="office-asset-heading"/);
  assert.match(src, /id="office-asset-heading"/);
  assert.doesNotMatch(src, /href="\/removalists-north-adelaide\/"/);
});
