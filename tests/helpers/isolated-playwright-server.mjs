import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (!process.env.ZQ_PLAYWRIGHT_READY_TOKEN) {
  throw new Error('Run this fixture through a Playwright config.');
}

if (process.argv.includes('--https')) {
  // Git for Windows ships a native OpenSSL binary; other hosts can use the
  // installed openssl. No generated certificate is persisted or trusted globally.
  const openssl = process.platform === 'win32'
    ? resolve(execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim(), '../../../usr/bin/openssl.exe')
    : 'openssl';
  const directory = mkdtempSync(join(tmpdir(), 'zq-playwright-tls-'));
  const key = join(directory, 'loopback.key');
  const cert = join(directory, 'loopback.crt');
  try {
    execFileSync(openssl, [
      'req', '-x509', '-newkey', 'rsa:2048', '-sha256', '-noenc', '-days', '1',
      '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1',
      '-keyout', key, '-out', cert,
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    process.env.ZQ_PLAYWRIGHT_TLS_KEY = readFileSync(key, 'utf8');
    process.env.ZQ_PLAYWRIGHT_TLS_CERT = readFileSync(cert, 'utf8');
  } finally {
    for (const file of [key, cert]) {
      try { unlinkSync(file); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    rmdirSync(directory);
  }
}

if (process.argv.includes('--clearance-review')) {
  const build = fileURLToPath(new URL('../../scripts/build-site.mjs', import.meta.url));
  execFileSync(process.execPath, [build, '--clearance-review'], { stdio: 'inherit' });
}
await import('../../scripts/serve-site.mjs');
