import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const config = JSON.parse(readFileSync(new URL('../tsconfig.json', import.meta.url), 'utf8'));

test('root TypeScript check excludes the standalone Next.js migration project', () => {
  assert.ok(config.exclude.includes('migration/next-platform'));
});
