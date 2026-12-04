import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { web3formsEndpoint, web3formsFields } from '../site-src/data/web3forms.mjs';

const client = readFileSync('site.js', 'utf8');
const generator = readFileSync('scripts/build-site.mjs', 'utf8');
const quoteSourceFiles = [
  'site-src/content/index.html',
  'site-src/content/contact-us/index.html',
  'site-src/content/removalists-adelaide-quote/index.html',
  'site-src/content/removalists-southern-adelaide/index.html',
  'site-src/content/adelaide-removalists-facebook-offer/index.html',
];

test('quote forms post JSON directly to Web3Forms with attribution and no redirect field in AJAX', () => {
  assert.match(client, /new FormData\(form\)/);
  assert.match(client, /Object\.fromEntries\(formData\.entries\(\)\)/);
  assert.match(client, /delete payload\.redirect/);
  assert.match(client, /fetch\("https:\/\/api\.web3forms\.com\/submit"/);
  assert.match(client, /"Content-Type": "application\/json"/);
  assert.match(client, /Accept: "application\/json"/);
  assert.match(client, /function syncQuoteFormHiddenFields\(\)/);
  const fields = Object.fromEntries(web3formsFields('Quote request - ZQ Removals').map(({ name, value }) => [name, value]));
  assert.ok(typeof fields.access_key === 'string' && fields.access_key.length > 0);
  assert.equal(fields.redirect, 'https://zqremovalsadelaide.com.au/thank-you/');
  assert.equal(web3formsEndpoint, 'https://api.web3forms.com/submit');
  assert.match(generator, /web3formsFields\('Quote request - ZQ Removals'\)/);
  assert.match(generator, /action="\$\{web3formsEndpoint\}"/);
  assert.doesNotMatch(client, /QUOTE_API_ENDPOINT|\/api\/quote\//);
});

test('only an HTTP-success response with boolean success true can emit conversion or redirect', () => {
  const acceptedCheck = client.indexOf('if (!response.ok || result?.success !== true)');
  const conversion = client.indexOf('analytics.trackFormSuccess(sourceForm, submissionId)');
  const redirect = client.indexOf('window.location.assign("/thank-you/")', conversion);
  assert.ok(acceptedCheck >= 0, 'provider acceptance must be checked explicitly');
  assert.ok(conversion > acceptedCheck, 'conversion must follow the accepted provider response');
  assert.ok(redirect > conversion, 'thank-you redirect must follow conversion queuing');
  assert.match(client, /const submissionId = window\.crypto\.randomUUID\(\)/);
});

test('quote form submissions remain independently sendable with native validation', () => {
  for (const file of quoteSourceFiles) {
    const html = readFileSync(file, 'utf8');
    assert.match(html, /data-quote-form="quote"/i, `${file} must keep its quote form`);
    assert.doesNotMatch(html, /name="botcheck"/i, `${file} must not use a honeypot`);
    assert.doesNotMatch(html, /<form\b[^>]*data-quote-form="quote"[^>]*\bnovalidate/i, `${file} must keep native validation`);
  }
  const setup = client.slice(client.indexOf('function setupQuoteForms()'), client.indexOf('function setQuoteFormFeedback('));
  assert.doesNotMatch(setup, /submitButton\.disabled|quoteAccepted|data\.submitting/);
});

test('quote forms add no custom CAPTCHA or custom API abuse layer', () => {
  assert.doesNotMatch(client, /cf-turnstile-response|g-recaptcha-response|verifyRecaptcha|verifyTurnstile/);
  assert.doesNotMatch(client, /QUOTE_API_ENDPOINT|\/api\/quote\//);
});

test('the confirmed-submission window starts only after provider success and is capped at 2 seconds', () => {
  const acceptedCheck = client.indexOf('if (!response.ok || result?.success !== true)');
  const windowStart = client.indexOf('confirmedUntil = Date.now() + CONFIRMED_SUBMIT_WINDOW_MS');
  assert.ok(windowStart > acceptedCheck, 'the window may only start after Web3Forms confirms success');
  assert.match(client, /const CONFIRMED_SUBMIT_WINDOW_MS = 2000;/);
  const guard = client.indexOf('if (Date.now() < confirmedUntil) return;');
  assert.ok(guard > client.indexOf('event.preventDefault();', client.indexOf('function setupQuoteForms()')) && guard < acceptedCheck, 'the guard runs after preventDefault and before any request');
});
