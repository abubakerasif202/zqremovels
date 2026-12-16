import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = file => readFileSync(new URL('../site-dist/' + file, import.meta.url), 'utf8');

test('the two full quote forms share their controls without loading them on the Adelaide hub', () => {
  for (const slug of ['contact-us', 'adelaide-removalists-facebook-offer']) {
    const page = read(slug + '/index.html');
    assert.match(page, /<form[^>]*\bquote-form-premium\b/);
    assert.match(page, /href="\/premium-contact\.min\.css\?v=[a-f0-9]{12}"/);
  }

  const contact = read('premium-contact.min.css');
  const general = read('premium-site.min.css');
  for (const field of ['input', 'select', 'textarea']) {
    assert.ok(contact.includes('.quote-form-premium ' + field), field);
    assert.ok(!general.includes('.quote-form-premium ' + field), field);
  }
  assert.match(general, /\.quote-form-shell\b/, 'Southern Adelaide still needs its quote panel');
  const hub = read('premium-adelaide-hub.min.css');
  for (const field of ['input', 'select', 'textarea']) {
    assert.ok(!hub.includes('.quote-form-premium ' + field), field);
  }
  assert.match(read('removalists-adelaide/index.html'), /href="\/premium-adelaide-hub\.min\.css\?v=[a-f0-9]{12}"/);
});
