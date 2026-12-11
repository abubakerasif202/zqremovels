import assert from 'node:assert/strict';
import test from 'node:test';
import { publicQuoteConfig } from '../lib/public-quote-config.mjs';
import { mockQuoteEndpoint, nativeQuoteFields, postPublicQuote, web3formsEndpoint } from '../lib/public-quote-provider.mjs';

const exampleKey = 'aaaaaaaa-2222-4333-8444-cccccccccccc';

test('public quote configuration is opt-in and cannot submit real data from preview or local', () => {
  const activation = { ZQ_PUBLIC_QUOTES: '1', ZQ_WEB3FORMS_PUBLIC_KEY: exampleKey };
  assert.equal(publicQuoteConfig('moving', activation), null);
  assert.equal(publicQuoteConfig('moving', { ...activation, VERCEL: '1', VERCEL_ENV: 'preview' }), null);
  const production = { ...activation, VERCEL: '1', VERCEL_ENV: 'production' };
  const moving = publicQuoteConfig('moving', production);
  const clearance = publicQuoteConfig('clearance', production);
  assert.equal(moving?.action, web3formsEndpoint);
  assert.equal(clearance?.action, web3formsEndpoint);
  assert.equal(moving?.fields.access_key, clearance?.fields.access_key);
  assert.notEqual(moving?.fields.subject, clearance?.fields.subject);
  assert.equal(publicQuoteConfig('moving', { ...production, ZQ_WEB3FORMS_PUBLIC_KEY: undefined }), null);
  assert.equal(publicQuoteConfig('clearance', { ...production, VERCEL_TARGET_ENV: 'staging' }), null);
  assert.equal(publicQuoteConfig('invalid', production), null);
  const mock = publicQuoteConfig('moving', { ...activation, ZQ_PUBLIC_QUOTE_MOCK: '1' });
  assert.equal(mock?.action, mockQuoteEndpoint);
  assert.equal(mock?.fields.redirect, '/thank-you/');
  assert.notEqual(mock?.fields.access_key, exampleKey);
  assert.equal(publicQuoteConfig('moving', { VERCEL: '1', VERCEL_ENV: 'preview', ZQ_PUBLIC_QUOTE_MOCK: '1' }), null);
});

test('native fields match the existing recipient-provider contract without mixing subjects', () => {
  assert.deepEqual(nativeQuoteFields('moving', exampleKey), {
    access_key: exampleKey, enquiry_type: 'moving', subject: 'Quote request - ZQ Removals',
    from_name: 'ZQ Removals Website', redirect: 'https://zqremovalsadelaide.com.au/thank-you/',
  });
  assert.notEqual(nativeQuoteFields('moving', exampleKey)?.subject, nativeQuoteFields('clearance', exampleKey)?.subject);
  assert.equal(nativeQuoteFields('__proto__', exampleKey), null);
  assert.equal(nativeQuoteFields('moving', 'missing-key'), null);
});

test('enhanced submission sends JSON without redirect and requires positive acceptance', async () => {
  const data = new FormData();
  data.set('redirect', '/thank-you/');
  data.append('inventoryItem', 'sofa');
  data.append('inventoryItem', 'bed');
  const response = (status, body) => () => Response.json(body, { status });
  assert.equal(await postPublicQuote(data, { action: mockQuoteEndpoint, fetcher: (url, request) => {
    assert.equal(url, mockQuoteEndpoint);
    assert.equal(request.redirect, 'error');
    assert.deepEqual(JSON.parse(request.body), { inventoryItem: 'sofa, bed' });
    return response(200, { success: true })();
  } }), 'accepted');
  assert.equal(await postPublicQuote(data, { fetcher: response(200, {}) }), 'unconfirmed');
  assert.equal(await postPublicQuote(data, { fetcher: response(502, { success: true }) }), 'unconfirmed');
  assert.equal(await postPublicQuote(data, { fetcher: response(200, { success: false }) }), 'rejected');
  assert.equal(await postPublicQuote(data, { fetcher: () => { throw Error('mock timeout'); } }), 'unconfirmed');
});
