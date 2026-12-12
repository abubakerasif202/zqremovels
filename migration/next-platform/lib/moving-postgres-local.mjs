import { spawn } from 'node:child_process';
import { movingIdPattern } from './moving-local-post.mjs';

const databasePattern = /^zq_moving_rehearsal_[a-f0-9]{12}$/;
const hexPattern = /^[a-f0-9]+$/;
const roles = Object.freeze({ intake: 'zq_moving_fixture_intake', worker: 'zq_moving_fixture_worker' });

function psql(database, role, sql, limit) {
  return new Promise((resolve, reject) => {
    const inherited = Object.fromEntries(Object.entries(process.env)
      .filter(([key]) => /^(path|systemroot|windir|temp|tmp)$/i.test(key)));
    const child = spawn('psql', [
      '-X', '-w', '-h', '127.0.0.1', '-p', '55418', '-d', database,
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
    const unavailable = () => reject(new Error('Local moving database unavailable.'));
    child.once('error', unavailable);
    child.once('close', (code) => {
      if (code !== 0 || output.length > 2048) unavailable();
      else resolve(output.trim());
    });
    child.stdin.end(sql + '\n', 'utf8');
  });
}

export function createLocalMovingDatabase(env = process.env) {
  const database = env.ZQ_MOVING_LOCAL_DB;
  if (env.VERCEL || !databasePattern.test(database ?? '')) return null;
  const query = (role, sql) => psql(database, role, sql, 2500);

  return {
    async admit(lead) {
      const submissionId = lead?.submissionId;
      if (typeof submissionId !== 'string' || !movingIdPattern.test(submissionId) || lead.consent !== true) {
        throw new Error('Expected a validated local moving lead.');
      }
      const payload = Buffer.from(JSON.stringify(lead), 'utf8');
      const encoded = payload.toString('hex');
      if (payload.length > 32768 || !hexPattern.test(encoded)) throw new Error('Invalid local moving payload.');
      const status = await query(roles.intake, "select zq_moving_fixture.admit('" + submissionId
        + "'::uuid,convert_from(decode('" + encoded + "','hex'),'UTF8')::jsonb);");
      if (!['accepted', 'duplicate', 'conflict'].includes(status)) throw new Error('Invalid local moving response.');
      return status;
    },
    async hasAccepted(submissionId) {
      if (typeof submissionId !== 'string' || !movingIdPattern.test(submissionId)) return false;
      const result = await query(roles.intake, "select zq_moving_fixture.has_accepted('" + submissionId + "'::uuid);");
      if (result !== 't' && result !== 'f') throw new Error('Invalid local moving receipt.');
      return result === 't';
    },
    async drainOneMock() {
      const result = await query(roles.worker, 'select row_to_json(job) from zq_moving_fixture.drain_mock() job;');
      if (!result) return { status: 'idle' };
      const { submissionId, kind } = JSON.parse(result);
      if (!movingIdPattern.test(submissionId) || !['staff-notification', 'customer-acknowledgement'].includes(kind)) {
        throw new Error('Invalid local moving mock delivery receipt.');
      }
      return { status: 'delivered', submissionId, kind, idempotencyKey: 'zq-moving:' + submissionId + ':' + kind };
    },
  };
}
