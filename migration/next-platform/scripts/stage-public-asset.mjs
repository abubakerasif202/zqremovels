import { copyFileSync, lstatSync, mkdirSync, realpathSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';

// Stage generated public media without following pre-existing junctions,
// symlinks or multiply linked files in the writable build directory.
export function stagePublicAsset(candidateRoot, absolutePath, source) {
  const root = realpathSync(candidateRoot);
  const rel = relative(candidateRoot, absolutePath);
  if (!rel || isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep) || resolve(candidateRoot, rel) !== absolutePath) {
    throw new Error('Public asset path escapes candidate root.');
  }
  const segments = rel.split(sep);
  const leaf = segments.pop();
  let current = root;
  for (const segment of segments) {
    current = resolve(current, segment);
    const info = lstatSync(current, { throwIfNoEntry: false });
    if (!info) mkdirSync(current);
    else if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Unsafe public asset directory: ' + current);
  }
  const target = resolve(current, leaf);
  const info = lstatSync(target, { throwIfNoEntry: false });
  if (info && (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1)) {
    throw new Error('Unsafe public asset target: ' + target);
  }
  copyFileSync(source, target);
}
