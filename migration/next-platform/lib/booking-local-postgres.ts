import { spawn } from 'node:child_process';

const databasePattern = /^zq_booking_rehearsal_[a-f0-9]{12}$/;
export const bookingTokenPattern = /^[a-f0-9]{64}$/;
const utcPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/;

function query(database: string, sql: string) {
  return new Promise<string>((resolve, reject) => {
    const inherited = Object.fromEntries(Object.entries(process.env)
      .filter(([key]) => /^(path|systemroot|windir|temp|tmp)$/i.test(key)));
    const child = spawn('psql', [
      '-X', '-w', '-h', '127.0.0.1', '-p', '55419', '-d', database,
      '-U', 'zq_booking_fixture_app', '-v', 'ON_ERROR_STOP=1', '-qAt',
    ], {
      env: {
        ...inherited, NODE_ENV: 'test', PGCONNECT_TIMEOUT: '2', PGSSLMODE: 'disable',
        PGCLIENTENCODING: 'UTF8', PGOPTIONS: '-c statement_timeout=2500',
      },
      stdio: ['pipe', 'pipe', 'ignore'],
      windowsHide: true,
      timeout: 2750,
    });
    let output = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      output += chunk;
      if (output.length > 1024) child.kill();
    });
    child.stdin.on('error', () => {});
    const unavailable = () => reject(new Error('Booking fixture unavailable.'));
    child.once('error', unavailable);
    child.once('close', (code) => {
      if (code !== 0 || output.length > 1024) unavailable();
      else resolve(output.trim());
    });
    child.stdin.end(sql + '\n', 'utf8');
  });
}

type Hold = { status: 'held'; token: string; expiresAt: string } | { status: 'invalid' | 'conflict' };

export function createLocalBookingDatabase(env = process.env) {
  const database = env.ZQ_BOOKING_LOCAL_DB;
  if (env.VERCEL || !database || !databasePattern.test(database)) return null;

  return {
    async hold(startsAt: string, allocationMinutes: number): Promise<Hold> {
      if (!utcPattern.test(startsAt) || !Number.isInteger(allocationMinutes)
        || allocationMinutes < 240 || allocationMinutes > 1500) throw new Error('Invalid fixture input.');
      const result = JSON.parse(await query(database,
        "select zq_booking_fixture.hold('" + startsAt + "'::timestamptz," + allocationMinutes + ");"));
      if (result?.status === 'conflict' || result?.status === 'invalid') return { status: result.status };
      if (result?.status !== 'held' || typeof result.token !== 'string' || !bookingTokenPattern.test(result.token)
        || typeof result.expiresAt !== 'string' || !Number.isFinite(Date.parse(result.expiresAt))) {
        throw new Error('Invalid booking fixture response.');
      }
      return { status: 'held', token: result.token, expiresAt: new Date(result.expiresAt).toISOString() };
    },
    async act(token: string, action: 'confirm' | 'cancel') {
      if (!bookingTokenPattern.test(token) || (action !== 'confirm' && action !== 'cancel')) {
        throw new Error('Invalid fixture input.');
      }
      const result = await query(database, "select zq_booking_fixture.act('" + token + "','" + action + "');");
      if (result === '') return null;
      if (!['held', 'expired', 'confirmed', 'cancelled'].includes(result)) throw new Error('Invalid fixture response.');
      return result;
    },
  };
}
