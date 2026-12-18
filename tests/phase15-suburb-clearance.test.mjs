import { execFileSync } from 'node:child_process';
import test from 'node:test';

for (const enabled of [false, true]) {
  test(`suburb clearance links follow page availability (review enabled: ${enabled})`, () => {
    // The generator reads its release mode at import time. Isolate each mode.
    execFileSync(process.execPath, ['--input-type=module', '-e', `
      import assert from 'node:assert/strict';
      process.argv.push('astro-test');
      const { pages, transformContent } = await import('./scripts/build-site.mjs');
      for (const [suburb, target] of [
        ['elizabeth', 'garage-clearance-adelaide'],
        ['munno-para', 'rental-property-clearance-adelaide'],
      ]) {
        const output = 'removalists-' + suburb + '/index.html';
        const page = pages.find(p => p.output === output);
        const html = transformContent(page.contentHtml, page);
        assert.equal(pages.some(p => p.output === target + '/index.html'), ${enabled}, target);
        assert.equal(html.split('href="/' + target + '/"').length - 1, ${enabled ? 1 : 0}, suburb);
      }
    `], { env: { ...process.env, VERCEL: '1', VERCEL_ENV: 'preview',
      ZQ_CLEARANCE_MODE: enabled ? 'preview' : '' } });
  });
}
