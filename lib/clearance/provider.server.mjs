import { createHash } from 'node:crypto';
import { createClearanceIntake } from './intake-adapters.server.mjs';

const QUEUE = 'zq:clearance:outbox';
const PREFIX = 'zq:clearance:enquiry:';
const I_O_MS = 4_000;
const MAIL_RETRY_WINDOW_MS = 23 * 60 * 60 * 1_000;
const MAIL_URL = 'https://api.resend.com/emails';
const LOCK = QUEUE + ':lock';
// Unresolved failures outlive a run: retrying jobs are scored by admission time,
// and jobs awaiting a confirmed manual-review alert are scored 0.
const ATTENTION = QUEUE + ':attention';
// Longer than the endpoint's maximum duration, so a killed run frees it on its own.
const LOCK_MS = 90_000;
// One claim, two sends and one settle, each capped at I_O_MS.
const JOB_BUDGET_MS = 4 * I_O_MS;
const DELAYED_AFTER_MS = 10 * 60_000;
const STALLED_AFTER_MS = 5 * 60_000;

const ADMIT = `
local prior = redis.call('HGET', KEYS[1], 'hash')
if prior then
  if prior == ARGV[1] then return 'duplicate' end
  return 'conflict'
end
local now = redis.call('TIME')
local quota = KEYS[3] .. ':' .. math.floor(tonumber(now[1]) / 60)
local count = redis.call('INCR', quota)
if count == 1 then redis.call('EXPIRE', quota, 120) end
if count > 25 then return 'limited' end
redis.call('HSET', KEYS[1], 'hash', ARGV[1], 'record', ARGV[2], 'status', 'pending')
redis.call('EXPIRE', KEYS[1], ARGV[3])
redis.call('ZADD', KEYS[2], tonumber(now[1]) * 1000, ARGV[4])
return 'accepted'
`;

const CLAIM = `
local time = redis.call('TIME')
local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
for i = 1, 10 do
  local id = redis.call('ZRANGEBYSCORE', KEYS[1], '-inf', now, 'LIMIT', 0, 1)[1]
  if not id then return {} end
  local key = ARGV[1] .. id
  local record = redis.call('HGET', key, 'record')
  if record then
    local claim = now + 40000
    redis.call('ZADD', KEYS[1], claim, id)
    -- The marker survives only when an earlier run never settled this job.
    local expired = redis.call('HSETNX', key, 'claimed', '1') == 0 and '1' or '0'
    return { id, tostring(claim), record, expired }
  end
  redis.call('ZREM', KEYS[1], id)
  redis.call('ZREM', KEYS[2], id)
end
return {}
`;

const SETTLE = `
local score = redis.call('ZSCORE', KEYS[1], ARGV[1])
if not score or tonumber(score) ~= tonumber(ARGV[2]) then return 0 end
if not redis.call('HGET', KEYS[2], 'record') then
  redis.call('ZREM', KEYS[1], ARGV[1])
  redis.call('ZREM', KEYS[3], ARGV[1])
  return 0
end
redis.call('HSET', KEYS[2], 'status', ARGV[4])
redis.call('HDEL', KEYS[2], 'claimed')
if ARGV[4] == 'retrying' then
  redis.call('ZADD', KEYS[3], ARGV[3], ARGV[1])
  local time = redis.call('TIME')
  local attempts = redis.call('HINCRBY', KEYS[2], 'attempts', 1)
  local delay = math.min(300, 15 * 2 ^ math.min(attempts, 5))
  redis.call('ZADD', KEYS[1], (tonumber(time[1]) + delay) * 1000, ARGV[1])
else
  redis.call('ZREM', KEYS[1], ARGV[1])
  if ARGV[4] == 'review' then
    redis.call('ZADD', KEYS[3], 0, ARGV[1])
  else
    redis.call('ZREM', KEYS[3], ARGV[1])
  end
end
return 1
`;

const RELEASE = `
if redis.call('GET', KEYS[1]) == ARGV[1] then redis.call('DEL', KEYS[1]) end
return redis.call('ZRANGEBYSCORE', KEYS[2], '-inf', ARGV[2], 'WITHSCORES')
`;

const envValue = (env, key) => (env['ZQ_CLEARANCE_' + key] || '').trim();
const mailbox = /^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/;
const referencePattern = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

export function clearanceProviderSettings(env) {
  let redisUrl;
  try {
    redisUrl = new URL(envValue(env, 'REDIS_URL'));
  } catch {
    return null;
  }
  if (redisUrl.protocol !== 'https:' || !redisUrl.hostname.endsWith('.upstash.io') ||
      redisUrl.username || redisUrl.password || redisUrl.port || redisUrl.pathname !== '/' ||
      redisUrl.search || redisUrl.hash) return null;
  const redisToken = envValue(env, 'REDIS_TOKEN');
  const mailKey = envValue(env, 'MAIL_KEY');
  const from = envValue(env, 'MAIL_FROM');
  const staffTo = envValue(env, 'STAFF_TO');
  const retentionDays = Number(envValue(env, 'RETENTION_DAYS'));
  const senderAddress = from.match(/^[^<>]+ <([^<>]+)>$/)?.[1] || from;
  if (!redisToken || !mailKey || /[\r\n]/.test(from) || !mailbox.test(senderAddress) ||
      !mailbox.test(staffTo) || !Number.isInteger(retentionDays) || retentionDays < 2 || retentionDays > 365) return null;
  return { redisUrl: redisUrl.href, redisToken, mailKey, from, staffTo, retentionSeconds: retentionDays * 86_400 };
}

export function createClearanceProvider(settings, fetchImpl = fetch) {
  async function post(url, token, body, deadlineAtMs, extraHeaders = {}) {
    const remaining = Math.min(I_O_MS, deadlineAtMs - Date.now());
    if (remaining <= 0) throw new Error('Provider deadline expired.');
    const response = await fetchImpl(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(remaining),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...extraHeaders },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error('Provider did not confirm the operation.');
    return response.json();
  }

  async function redis(command, deadlineAtMs = Date.now() + I_O_MS) {
    const reply = await post(settings.redisUrl, settings.redisToken, command, deadlineAtMs);
    if (reply.error || !Object.hasOwn(reply, 'result')) throw new Error('Redis did not confirm the operation.');
    return reply.result;
  }

  async function sendMail({ idempotencyKey, to, subject, text }, { deadlineAtMs }) {
    const receipt = await post(MAIL_URL, settings.mailKey, {
      from: settings.from, to: [to || settings.staffTo], subject, text,
    }, deadlineAtMs, { 'Idempotency-Key': idempotencyKey });
    if (typeof receipt.id !== 'string' || !receipt.id) throw new Error('Mail receipt missing.');
  }

  const intake = createClearanceIntake({
    notifyStaff: sendMail,
    acknowledgeCustomer: sendMail,
    store: {
      async admit({ submissionId, lead, notifications }, { deadlineAtMs }) {
        const hash = createHash('sha256').update(JSON.stringify(lead)).digest('hex');
        const status = await redis(['EVAL', ADMIT, '3', PREFIX + submissionId, QUEUE, 'zq:clearance:quota',
          hash, JSON.stringify({ lead, notifications, createdAt: Date.now() }), String(settings.retentionSeconds), submissionId], deadlineAtMs);
        return { status, submissionId, ...(status === 'limited' ? { retryAfter: 60 } : {}) };
      },
    },
  });

  return {
    admit: intake.admit,
    async acquireRunLock(token) {
      return await redis(['SET', LOCK, token, 'NX', 'PX', String(LOCK_MS)]) === 'OK';
    },
    async releaseRunLock(token) {
      const entries = await redis(['EVAL', RELEASE, '2', LOCK, ATTENTION, token, String(Date.now() - DELAYED_AFTER_MS)]);
      const unresolved = { delayed: 0, review: [] };
      for (let index = 0; index < entries.length; index += 2) {
        if (Number(entries[index + 1]) === 0) unresolved.review.push(entries[index]);
        else unresolved.delayed += 1;
      }
      return unresolved;
    },
    async clearReviewAlerts(references) {
      await redis(['ZREM', ATTENTION, ...references]);
    },
    async backlog() {
      return redis(['ZCOUNT', QUEUE, '-inf', String(Date.now() - STALLED_AFTER_MS)]);
    },
    async alertStaff({ idempotencyKey, subject, text }) {
      await sendMail({ idempotencyKey, subject, text }, { deadlineAtMs: Date.now() + I_O_MS });
    },
    async lookup(reference) {
      if (!referencePattern.test(reference)) throw new Error('Invalid enquiry reference.');
      const [record, status] = await redis(['HMGET', PREFIX + reference.toLowerCase(), 'record', 'status']);
      return record ? { ...JSON.parse(record), status } : null;
    },
    async drain({ deadlineAtMs = Infinity } = {}) {
      const counts = { sent: 0, retrying: 0, review: 0, reviewReferences: [], expiredClaims: 0, truncated: false };
      for (let index = 0; ; index += 1) {
        if (index === 10 || Date.now() + JOB_BUDGET_MS > deadlineAtMs) {
          counts.truncated = true;
          break;
        }
        const [reference, lease, rawRecord, expired] = await redis(['EVAL', CLAIM, '2', QUEUE, ATTENTION, PREFIX]);
        if (!reference) break;
        if (expired === '1') counts.expiredClaims += 1;
        let status = 'review';
        let record;
        try { record = JSON.parse(rawRecord); } catch {}
        if (record?.lead?.submissionId === reference && Number.isFinite(record.createdAt) &&
            Date.now() < record.createdAt + MAIL_RETRY_WINDOW_MS &&
            Array.isArray(record.notifications) && record.notifications.length === 2 &&
            record.notifications.every(notification => notification?.reference === reference)) {
          try {
            for (const notification of record.notifications) {
              await intake.deliver(notification, { deadlineAtMs: Date.now() + I_O_MS });
            }
            status = 'sent';
          } catch {
            status = 'retrying';
          }
        }
        if (await redis(['EVAL', SETTLE, '3', QUEUE, PREFIX + reference, ATTENTION,
          reference, lease, String(record?.createdAt || 0), status]) === 1) {
          counts[status]++;
          if (status === 'review') counts.reviewReferences.push(reference);
        }
      }
      return counts;
    },
  };
}
