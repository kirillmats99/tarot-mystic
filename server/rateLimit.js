export function createRateLimiter({ limit, windowMs }) {
  if (!Number.isInteger(limit) || limit < 1 || !Number.isFinite(windowMs) || windowMs < 1) throw new TypeError('A positive limit and windowMs are required');
  const buckets = new Map();
  let lastSweep = 0;
  return {
    consume(key, now = Date.now()) {
      const normalizedKey = String(key ?? 'anonymous');
      let bucket = buckets.get(normalizedKey);
      if (!bucket || now - bucket.startedAt >= windowMs || now < bucket.startedAt) {
        bucket = { startedAt: now, count: 0 };
        buckets.set(normalizedKey, bucket);
      }
      if (bucket.count >= limit) return { allowed: false, retryAfterMs: Math.max(1, windowMs - (now - bucket.startedAt)) };
      bucket.count += 1;
      if (buckets.size > 2000 && now - lastSweep >= windowMs) {
        for (const [bucketKey, entry] of buckets) if (now - entry.startedAt >= windowMs || now < entry.startedAt) buckets.delete(bucketKey);
        lastSweep = now;
      }
      return { allowed: true, retryAfterMs: 0 };
    },
  };
}
