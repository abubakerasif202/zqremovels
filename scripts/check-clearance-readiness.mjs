import { clearanceReadiness } from '../lib/clearance/activation.server.mjs';

const readiness = clearanceReadiness(process.env);
for (const { name, flag, requested, enabled, blockers } of readiness.capabilities) {
  console.log(`${enabled ? 'READY' : 'BLOCKED'} ${name} (${flag}; ${requested ? 'requested' : 'off'}): ${blockers.join(' ')}`);
}
process.exitCode = readiness.ready ? 0 : 1;
