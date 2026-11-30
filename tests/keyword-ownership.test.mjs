// Keyword ownership: a suburb page must not target a neighbouring suburb's search phrase. Reads site-dist; build first.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const pages = readdirSync('site-dist', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('removalists-'))
  .map((entry) => path.join('site-dist', entry.name, 'index.html'));

test('nearby-suburb cards describe the move between suburbs without targeting the neighbour\'s search phrase', () => {
  assert.ok(pages.length > 30, 'expected the suburb pages');
  const offenders = pages.filter((file) => /Researching removalists in|shared property styles/.test(readFileSync(file, 'utf8')));
  assert.deepEqual(offenders, []);
});
