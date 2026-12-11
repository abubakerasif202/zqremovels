import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';

const databasePattern = /^zq_clearance_rehearsal_[a-f0-9]{12}$/;
const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const hexPattern = /^[a-f0-9]+$/;
const roles = Object.freeze({ intake: 'zq_fixture_intake', worker: 'zq_fixture_worker' });

function psql(database, role, sql, limit) {
  return new Promise((resolve, reject) => {
    const inherited = Object.fromEntries(Object.entries(process.env)
      .filter(([key]) => /^(path|systemroot|windir|temp|tmp)$/i.test(key)));
    const child = spawn('psql', [
      '-X', '-w', '-h', '127.0.0.1', '-p', '55417', '-d', database,
      '-U', role, '-v', 'ON_ERROR_STOP=1', '-qAt',
    ], {
      env: {
        ...inherited, PGCONNECT_TIMEOUT: '2', PGSSLMODE: 'disable',
        PGCLIENTENCODING: 'UTF8', PGOPTIONS: '-c statement_timeout=' + limit,
      },
      stdio: ['pipe', 'pipe', 'ignore'],
      windowsHide: true,
      timeout: limit + 250,
    });
    let output = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      output += chunk;
      if (output.length > 2048) child.kill();
    });
    child.stdin.on('error', () => {});
    const unavailable = () => reject(new Error('Local clearance database unavailable.'));
    child.once('error', unavailable);
    child.once('close', (code) => {
      if (code !== 0 || output.length > 2048) unavailable();
      else resolve(output.trim());
    });
    child.stdin.end(sql + '\n', 'utf8');
  });
}

export function createLocalClearanceDatabase(env = process.env) {
  const database = env.ZQ_CLEARANCE_LOCAL_DB;
  if (env.VERCEL || !databasePattern.test(database ?? '')) return null;
  const query = (role, sql, limit = 2500) => psql(database, role, sql, limit);

  return {
    async admit({ submissionId, lead }, { deadlineAtMs } = {}) {
      if (!uuidPattern.test(submissionId) || lead?.submissionId !== submissionId || lead.consent !== true) {
        throw new Error('Expected a validated local clearance lead.');
      }
      const limit = Number.isFinite(deadlineAtMs) ? Math.min(2500, Math.trunc(deadlineAtMs - Date.now() - 300)) : 2500;
      if (limit < 1) return { submissionId, status: 'pending' };
      const payload = Buffer.from(JSON.stringify(lead), 'utf8');
      const encoded = payload.toString('hex');
      if (payload.length > 32768 || !hexPattern.test(encoded)) throw new Error('Invalid local clearance payload.');
      const digest = createHash('sha256').update(payload).digest('hex');
      // All interpolants are validated UUIDs or hex; no raw request text enters SQL or argv.
      const status = await query(roles.intake, "select zq_fixture.admit('" + submissionId
        + "'::uuid,'" + digest + "',convert_from(decode('" + encoded + "','hex'),'UTF8')::jsonb);", limit);
      if (!['accepted', 'duplicate', 'conflict'].includes(status)) throw new Error('Invalid local clearance response.');
      return { submissionId, status };
    },

    async hasAccepted(submissionId) {
      if (!uuidPattern.test(submissionId)) return false;
      const answer = await query(roles.intake, "select zq_fixture.has_accepted('" + submissionId + "'::uuid);");
      if (answer !== 't' && answer !== 'f') throw new Error('Invalid local clearance receipt response.');
      return answer === 't';
    },

    async drainOneMock({ fail = false } = {}) {
      const result = await query(roles.worker, 'select row_to_json(job) from zq_fixture.claim() job;');
      if (!result) return { status: 'idle' };
      const { id, submissionId, token, kind, attempts } = JSON.parse(result);
      if (typeof id !== 'string' || !/^[1-9]\d{0,18}$/.test(id) || !uuidPattern.test(token) || !uuidPattern.test(submissionId)
        || !['staff-notification', 'customer-acknowledgement'].includes(kind)
        || !Number.isInteger(attempts) || attempts < 1 || attempts > 5) {
        throw new Error('Invalid local clearance job.');
      }
      const finished = await query(roles.worker, "select zq_fixture.complete(" + id + ",'" + token + "'::uuid," + (!fail) + ');');
      if (finished !== 't' && finished !== 'f') throw new Error('Invalid local clearance delivery response.');
      const status = finished === 'f' ? 'stale' : fail ? (attempts === 5 ? 'failed' : 'retry') : 'delivered';
      return { id, submissionId, kind, attempts, status, idempotencyKey: 'zq-clearance:' + id };
    },
  };
}
