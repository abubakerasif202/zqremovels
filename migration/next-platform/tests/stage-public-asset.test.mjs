import assert from 'node:assert/strict';
import { linkSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { stagePublicAsset } from '../scripts/stage-public-asset.mjs';

test('asset staging does not follow a generated-path junction or hard link', () => {
  const fixture = mkdtempSync(join(tmpdir(), 'zq-asset-'));
  const project = join(fixture, 'candidate');
  const outside = join(fixture, 'outside');
  const directory = join(project, 'public');
  const link = join(directory, 'junction');
  const leaf = join(directory, 'hardlink.webp');
  const destination = join(directory, 'safe.webp');
  const source = join(fixture, 'source.webp');
  const protectedFile = join(outside, 'existing.webp');
  mkdirSync(project);
  mkdirSync(outside);
  writeFileSync(protectedFile, 'untouched');
  writeFileSync(source, 'fixture media');

  try {
    stagePublicAsset(project, destination, source);
    assert.equal(readFileSync(destination, 'utf8'), 'fixture media');
    symlinkSync(outside, link, 'junction');
    assert.throws(() => stagePublicAsset(project, join(link, 'existing.webp'), source), /Unsafe public asset directory/);
    linkSync(protectedFile, leaf);
    assert.throws(() => stagePublicAsset(project, leaf, source), /Unsafe public asset target/);
    assert.throws(() => stagePublicAsset(project, protectedFile, source), /escapes candidate root/);
    if (process.platform === 'win32' && /^[A-Za-z]:/.test(project)) {
      const otherDrive = project[0].toUpperCase() === 'C' ? 'D' : 'C';
      assert.throws(() => stagePublicAsset(project, otherDrive + ':\\outside.webp', source), /escapes candidate root/);
    }
    assert.equal(readFileSync(protectedFile, 'utf8'), 'untouched');
  } finally {
    for (const file of [destination, link, leaf, source, protectedFile]) {
      try { unlinkSync(file); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    rmdirSync(directory);
    rmdirSync(project);
    rmdirSync(outside);
    rmdirSync(fixture);
  }
});
