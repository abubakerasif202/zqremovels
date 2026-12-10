# House clearance route

Search Console reports a self-canonical indexed version last crawled 4 December. The current live route returns HTTP 301 to `/property-clearance-adelaide/`, which responds directly with HTTP 200 and a self-referencing canonical. Vercel source already specifies the redirect and the existing clearance regression test enforces it. The sitemap excludes the legacy URL. Retain the existing consolidation and monitor the next Google crawl. No new route, canonical or indexing directive is needed.
