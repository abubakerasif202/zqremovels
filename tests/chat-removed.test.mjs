// The website chat assistant was removed at the owner's request. Reads site-dist, so run `npm run build` first.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const walk = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(directory, entry.name);
  return entry.isDirectory() ? walk(full) : [full];
});

test('no built page, script or text file loads or advertises the chat assistant', () => {
  assert.ok(existsSync('site-dist/index.html'), 'run npm run build first');
  const offenders = walk('site-dist')
    .filter((file) => /\.(html|js|mjs|txt|md|json|xml)$/.test(file))
    .filter((file) => /chat-widget|zq-chat-launcher|Ask ZQ AI|api\/ai-chat|chat assistant/i.test(readFileSync(file, 'utf8')));
  assert.deepEqual(offenders, []);
  assert.equal(existsSync('site-dist/chat-widget.mjs'), false);
});

test('the chat endpoints and widget source are gone and no routing rule refers to them', () => {
  for (const file of ['chat-widget.mjs', 'api/ai-chat.js', 'api/ai-chat-submit.js']) assert.equal(existsSync(file), false, file);
  assert.doesNotMatch(readFileSync('vercel.json', 'utf8'), /chat-widget|ai-chat/);
});
