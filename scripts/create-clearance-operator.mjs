// Issues one operator token. The token goes only into a new file outside the
// repository; the terminal shows the hash entry for ZQ_CLEARANCE_OPERATORS.
import { createHash, randomBytes } from 'node:crypto';
import { realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [name, directory, ...extra] = process.argv.slice(2);
const repository = fileURLToPath(new URL('../', import.meta.url));

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!/^[a-z0-9-]{2,40}$/.test(name || '') || !directory || extra.length) {
  fail('Usage: node scripts/create-clearance-operator.mjs <operator-name> <existing folder outside the repository>');
}
// Network and device paths can name a local folder in ways that defeat comparison.
if (/^[\\/]{2}/.test(directory)) fail('Use a local folder path, not a network or device path.');
let folder;
try {
  folder = realpathSync.native(path.resolve(directory));
} catch {
  fail('The folder does not exist.');
}
// Compare resolved locations so links into the repository are caught.
const fromRepository = path.relative(realpathSync.native(repository), folder);
const outside = fromRepository === '..' || fromRepository.startsWith('..' + path.sep) || path.isAbsolute(fromRepository);
if (!outside || /^[\\/]{2}/.test(folder)) fail('Choose a local folder outside the repository.');

const token = randomBytes(32).toString('base64url');
const file = path.join(folder, 'zq-clearance-token-' + name + '.txt');
try {
  writeFileSync(file, token + '\n', { flag: 'wx', mode: 0o600 });
} catch {
  fail('Could not create the token file. It may already exist.');
}
console.log('Token file: ' + file);
console.log('Hand it to ' + name + ' privately, then delete it.');
console.log('Add this entry to ZQ_CLEARANCE_OPERATORS (comma separated):');
console.log(name + ':' + createHash('sha256').update(token).digest('hex'));
