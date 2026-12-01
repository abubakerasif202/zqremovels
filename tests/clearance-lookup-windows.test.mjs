// Runs the shipped operator script, byte for byte apart from the endpoint, in the
// PowerShell editions operators use. Windows only.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import api from '../api/clearance-lookup.js';

const token = 'local-fixture-token-0123456789-abcdefghij';
const reference = '20eaa1b2-0c41-4d38-8765-567536cd6b50';
const hidden = '\u001b\u009b؜​‎‏  ‪‮⁦⁩﻿';

test('the operator script source is pure ASCII so Windows PowerShell 5.1 reads it correctly', () => {
  assert.doesNotMatch(readFileSync(new URL('../scripts/zq-clearance-lookup.ps1', import.meta.url), 'utf8'), /[^\x00-\x7f]/);
});

const shells = process.platform === 'win32'
  ? ['powershell.exe', 'pwsh.exe'].filter(shell => spawnSync(shell, ['-NoProfile', '-Command', 'exit 0']).status === 0)
  : [];

test('accented names survive and hidden control characters are removed in each PowerShell edition',
  { skip: shells.length === 0 && 'requires Windows PowerShell' }, async () => {
    const handler = api.createHandler({
      operators: 'qasim-ali:' + createHash('sha256').update(token).digest('hex'),
      log: () => {},
      lookup: async () => ({ status: 'sent', createdAt: Date.UTC(2026, 11, 1, 10), lead: {
        name: 'José Zoë François Nuñez', suburb: 'Adelaide', notes: 'Café' + hidden + 'chairs',
      } }),
    });
    let redirect = false;
    const server = http.createServer((req, res) => {
      if (redirect) {
        res.writeHead(307, { Location: '/elsewhere' });
        return res.end();
      }
      let data = '';
      req.on('data', chunk => { data += chunk; });
      req.on('end', () => {
        req.body = data;
        res.status = code => { res.statusCode = code; };
        handler(req, res);
      });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const scratch = mkdtempSync(path.join(tmpdir(), 'zq-lookup-ps-'));
    const run = (shell, command) => new Promise(resolve => {
      const env = { ...process.env, LOCALAPPDATA: scratch };
      if (shell === 'powershell.exe') delete env.PSModulePath;
      const child = spawn(shell, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command',
        '[Console]::OutputEncoding = [Text.Encoding]::UTF8; ' + command], { env });
      const chunks = [];
      child.stdout.on('data', chunk => chunks.push(chunk));
      child.stderr.on('data', chunk => chunks.push(chunk));
      child.on('close', code => resolve({ code, output: Buffer.concat(chunks).toString('utf8') }));
    });
    try {
      const script = path.join(scratch, 'lookup.ps1');
      writeFileSync(script, readFileSync(new URL('../scripts/zq-clearance-lookup.ps1', import.meta.url), 'utf8')
        .replace('https://zqremovalsadelaide.com.au/api/clearance-lookup/', 'http://127.0.0.1:' + server.address().port + '/'));
      const store = path.join(scratch, 'ZQClearance', 'operator-token.xml');
      for (const shell of shells) {
        redirect = false;
        await run(shell, `New-Item -ItemType Directory -Force '${path.dirname(store)}' | Out-Null; ConvertTo-SecureString '${token}' -AsPlainText -Force | Export-Clixml '${store}'`);
        const found = await run(shell, `& '${script}' ${reference}`);
        assert.ok(found.output.includes('José Zoë François Nuñez'), shell + ' damaged the name');
        assert.ok(found.output.includes('Caféchairs'), shell + ' left hidden characters in the notes');
        redirect = true;
        const moved = await run(shell, `& '${script}' ${reference}; exit $LASTEXITCODE`);
        assert.equal(moved.code, 1, shell + ' redirect exit code');
        assert.match(moved.output, /lookup service is unavailable/, shell + ' redirect message');
        assert.doesNotMatch(moved.output, /null array|Exception/, shell + ' raw error');
      }
    } finally {
      server.close();
      rmSync(scratch, { recursive: true, force: true });
    }
  });
