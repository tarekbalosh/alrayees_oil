import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { ADMIN_COOKIE_NAME, signAdminSession, verifyAdminSession } from '../lib/adminSession.js';
import { createLoginRateLimiter } from '../lib/adminRateLimit.js';

const SECRET = 'a'.repeat(64);

function hashPasswordLocal(plain, saltHex = null) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

test('admin session signing, verification, expiry, and tamper rejection', async () => {
  const token = await signAdminSession({ ttlSeconds: 600, secret: SECRET });
  const valid = await verifyAdminSession(token, { secret: SECRET });
  assert.ok(valid);
  assert.equal(valid.role, 'admin');

  // Tampered token rejected
  assert.equal(await verifyAdminSession(`${token}x`, { secret: SECRET }), null);
  assert.equal(await verifyAdminSession(token, { secret: 'b'.repeat(64) }), null);

  // Expired token rejected
  const expired = await signAdminSession({ ttlSeconds: -10, secret: SECRET });
  assert.equal(await verifyAdminSession(expired, { secret: SECRET }), null);
});

test('login rate limiter blocks after 5 failed attempts and resets on success', () => {
  const limiter = createLoginRateLimiter({ windowMs: 60_000, maxAttempts: 5 });
  const t0 = 1_000_000;
  for (let i = 0; i < 5; i += 1) {
    assert.equal(limiter.check('1.2.3.4', t0 + i * 100).allowed, true);
    limiter.recordFailure('1.2.3.4', t0 + i * 100);
  }
  const blocked = limiter.check('1.2.3.4', t0 + 1000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec > 0);

  // Different IP is unaffected
  assert.equal(limiter.check('5.6.7.8', t0 + 1000).allowed, true);

  // Reset clears block
  limiter.reset('1.2.3.4');
  assert.equal(limiter.check('1.2.3.4', t0 + 1000).allowed, true);
});

test('scrypt password hash format verifies matching password and rejects wrong password', () => {
  const h = hashPasswordLocal('StrongPass!2026');
  const [alg, salt, hex] = h.split('$');
  assert.equal(alg, 'scrypt');
  const derived = crypto.scryptSync('StrongPass!2026', salt, 64);
  assert.equal(crypto.timingSafeEqual(derived, Buffer.from(hex, 'hex')), true);
  const wrong = crypto.scryptSync('WrongPass', salt, 64);
  assert.equal(crypto.timingSafeEqual(wrong, Buffer.from(hex, 'hex')), false);
  assert.equal(ADMIN_COOKIE_NAME, 'alrayees_admin_session');
});
