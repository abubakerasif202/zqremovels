import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function run(script) {
  return new Promise((resolve, reject) => {
    const file = fileURLToPath(new URL(script, import.meta.url));
    const child = spawn(process.execPath, [file, '--clearance-review'], { stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(script + ' stopped: ' + (signal || code)));
    });
  });
}

await run('./build-site.mjs');
await run('./serve-site.mjs');
