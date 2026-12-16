const memoryStore = new Map();

if (typeof setInterval !== "undefined") {
  const intervalId = setInterval(() => {
    const now = Date.now();
    for (const [key, value] of memoryStore.entries()) {
      if (now > value.resetTime) {
        memoryStore.delete(key);
      }
    }
  }, 300000);
  if (intervalId && typeof intervalId.unref === "function") {
    intervalId.unref();
  }
}

function checkRateLimitMemory(ip) {
  const now = Date.now();
  const record = memoryStore.get(ip);
  if (!record || now > record.resetTime) {
    memoryStore.set(ip, {
      count: 1,
      resetTime: now + 60000,
    });
    return false;
  }
  record.count += 1;
  return record.count > 5;
}

async function checkRateLimitKV(ip, kvUrl, kvToken) {
  const key = `rate_limit:${ip}:${Math.floor(Date.now() / 60000)}`;
  try {
    const target = new URL(kvUrl);
    if (target.protocol !== "https:" || target.username || target.password) throw new Error("Invalid datastore configuration");
    const response = await fetch(target.href, {
      method: "POST", redirect: "error",
      headers: { Authorization: `Bearer ${kvToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n", "1", key]),
      signal: AbortSignal.timeout(5000),
    });
    const data = await response.json();
    if (!response.ok || data.error || !Number.isInteger(data.result) || data.result < 1) throw new Error("Datastore unavailable");
    return data.result > 5;
  } catch {
    // Keep an abuse limit during datastore outages instead of allowing unlimited sends.
    return checkRateLimitMemory(ip);
  }
}

async function isQuoteLimited(ip) {
  const { KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = process.env;
  return url && token ? checkRateLimitKV(ip, url, token) : checkRateLimitMemory(ip);
}

module.exports = { isQuoteLimited };
