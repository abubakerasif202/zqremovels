import test from 'node:test';
import assert from 'node:assert/strict';
import { formActions } from '../site-src/resources/brief-transfer.mjs';

test('planner actions offer copying beside the existing actions', () => {
  const html = formActions('Transfer brief');
  for (const marker of ['type="submit"', 'data-send-brief', 'data-copy-brief', 'data-print-brief', 'type="reset"']) {
    assert.ok(html.includes(marker), marker);
  }
  assert.match(html, /<button[^>]*data-copy-brief[^>]*type="button"/);
});
