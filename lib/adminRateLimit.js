// Sliding-window rate limiter for admin login attempts.
// Blocks an IP after MAX_ATTEMPTS failed logins within WINDOW_MS.

const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_MAX_ATTEMPTS = 5;

export function createLoginRateLimiter({ windowMs = DEFAULT_WINDOW_MS, maxAttempts = DEFAULT_MAX_ATTEMPTS } = {}) {
  const buckets = new Map();

  function prune(key, now) {
    const list = buckets.get(key) || [];
    const fresh = list.filter((ts) => now - ts < windowMs);
    if (fresh.length) buckets.set(key, fresh);
    else buckets.delete(key);
    return fresh;
  }

  return {
    check(key, now = Date.now()) {
      const fresh = prune(key, now);
      if (fresh.length >= maxAttempts) {
        const oldest = fresh[0];
        const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
        return { allowed: false, remaining: 0, retryAfterSec };
      }
      return { allowed: true, remaining: maxAttempts - fresh.length, retryAfterSec: 0 };
    },

    recordFailure(key, now = Date.now()) {
      const fresh = prune(key, now);
      fresh.push(now);
      buckets.set(key, fresh);
      return fresh.length;
    },

    reset(key) {
      buckets.delete(key);
    },
  };
}

const globalForLimiter = globalThis;
if (!globalForLimiter.__alrayeesAdminLoginLimiter) {
  globalForLimiter.__alrayeesAdminLoginLimiter = createLoginRateLimiter();
}
if (!globalForLimiter.__alrayeesAdminUploadLimiter) {
  // 20 uploads per minute per IP
  globalForLimiter.__alrayeesAdminUploadLimiter = createLoginRateLimiter({
    windowMs: 60 * 1000,
    maxAttempts: 20,
  });
}

export const adminLoginLimiter = globalForLimiter.__alrayeesAdminLoginLimiter;
export const adminUploadLimiter = globalForLimiter.__alrayeesAdminUploadLimiter;

export function getClientIp(request) {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'local';
}
