// Source code must not carry personal home-directory paths (usernames, credential locations) into this public repository.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const HOME_PATH = new RegExp(['[A-Za-z]:[\\\\/]+Users[\\\\/]+[^\\\\/\'"`]+', '/home/[a-z]', '/Users/[a-z][^/]*/'].join('|'));

test('no tracked code file hard-codes a personal home-directory path', () => {
  const files = execFileSync('git', ['ls-files', '--', 'scripts', 'site-src', 'src', 'api', 'lib', 'tests', '*.mjs', '*.js', '*.cjs', '*.ts'], { encoding: 'utf8' })
    .split('\n').filter((file) => /\.(mjs|js|cjs|ts|astro)$/.test(file));
  assert.ok(files.length > 100, 'expected the code files');
  const offenders = files.filter((file) => HOME_PATH.test(readFileSync(file, 'utf8')));
  assert.deepEqual(offenders, []);
});
