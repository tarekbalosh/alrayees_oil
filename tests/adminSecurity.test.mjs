import test from 'node:test';
import assert from 'node:assert/strict';
import { hashAdminPassword, verifyAdminRequest } from '../lib/adminAuthCore.js';
import { signAdminSession, verifyAdminSession, ADMIN_COOKIE_NAME } from '../lib/adminSession.js';
import {
  authenticateAdminLogin,
  changeAdminPassword,
  revokeAllAdminSessions,
  maskIpAddress,
} from '../lib/adminCredentials.js';
import { validatePasswordChangeInput } from '../lib/adminPasswordPolicy.js';

const TEST_SECRET = 'c'.repeat(64);

function createMockPrisma(initialHash) {
  let cred = initialHash
    ? {
        id: 'cred-1',
        username: 'admin',
        password_hash: initialHash,
        password_changed_at: null,
        session_version: 1,
        failed_attempts: 0,
        locked_until: null,
      }
    : null;
  const auditLogs = [];

  return {
    getState: () => ({ cred, auditLogs }),
    adminCredential: {
      async findUnique({ where }) {
        if (!cred || where.username !== cred.username) return null;
        return { ...cred };
      },
      async create({ data }) {
        cred = {
          id: 'cred-1',
          username: data.username,
          password_hash: data.password_hash,
          password_changed_at: null,
          session_version: data.session_version ?? 1,
          failed_attempts: data.failed_attempts ?? 0,
          locked_until: null,
        };
        return { ...cred };
      },
      async update({ data }) {
        const next = { ...cred };
        if (data.password_hash !== undefined) next.password_hash = data.password_hash;
        if (data.password_changed_at !== undefined) next.password_changed_at = data.password_changed_at;
        if (data.failed_attempts !== undefined) next.failed_attempts = data.failed_attempts;
        if (data.locked_until !== undefined) next.locked_until = data.locked_until;
        if (data.session_version?.increment) {
          next.session_version = (next.session_version || 1) + data.session_version.increment;
        }
        cred = next;
        return { ...cred };
      },
    },
    adminAuditLog: {
      async create({ data }) {
        const row = { id: `audit-${auditLogs.length + 1}`, ...data, created_at: new Date() };
        auditLogs.push(row);
        return row;
      },
    },
  };
}

test('admin route protection rejects unauthenticated requests (401) and missing CSRF header (403)', async () => {
  const unauthReq = new Request('https://admin.example/api/admin/payments', { method: 'GET' });
  const unauthRes = await verifyAdminRequest(unauthReq, { secret: TEST_SECRET, checkSessionVersion: false });
  assert.equal(unauthRes.ok, false);
  assert.equal(unauthRes.status, 401);

  const token = await signAdminSession({ secret: TEST_SECRET, sessionVersion: 1 });
  const noCsrfReq = new Request('https://admin.example/api/admin/settings/password', {
    method: 'POST',
    headers: { cookie: `${ADMIN_COOKIE_NAME}=${token}` },
  });
  const noCsrfRes = await verifyAdminRequest(noCsrfReq, {
    secret: TEST_SECRET,
    sessionVersionLookup: async () => 1,
  });
  assert.equal(noCsrfRes.ok, false);
  assert.equal(noCsrfRes.status, 403);

  const okReq = new Request('https://admin.example/api/admin/settings/password', {
    method: 'POST',
    headers: {
      cookie: `${ADMIN_COOKIE_NAME}=${token}`,
      'x-admin-csrf': '1',
      origin: 'https://admin.example',
    },
  });
  const okRes = await verifyAdminRequest(okReq, {
    secret: TEST_SECRET,
    sessionVersionLookup: async () => 1,
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.status, 200);
});

test('password policy rejects weak, short, common, mismatched, and identical passwords', () => {
  assert.equal(
    validatePasswordChangeInput({ currentPassword: 'OldPassword!123', newPassword: 'short', confirmPassword: 'short' }).ok,
    false,
  );
  assert.equal(
    validatePasswordChangeInput({ currentPassword: 'OldPassword!123', newPassword: 'OldPassword!123', confirmPassword: 'OldPassword!123' }).ok,
    false,
  );
  assert.equal(
    validatePasswordChangeInput({ currentPassword: 'OldPassword!123', newPassword: 'password1234', confirmPassword: 'password1234' }).ok,
    false,
  );
  assert.equal(
    validatePasswordChangeInput({ currentPassword: 'OldPassword!123', newPassword: 'Strong#Pass2026!', confirmPassword: 'Different#Pass2026!' }).ok,
    false,
  );
  assert.equal(
    validatePasswordChangeInput({ currentPassword: 'OldPassword!123', newPassword: 'Strong#Pass2026!', confirmPassword: 'Strong#Pass2026!' }).ok,
    true,
  );
});

test('full password change flow: wrong current rejected, valid change rotates hash & bumps session_version, old session & old password fail, zero secret leaks', async () => {
  const initialPw = 'Initial#Admin2026!';
  const nextPw = 'Rotated$Vault9876!';
  const prisma = createMockPrisma(null);
  const envHash = hashAdminPassword(initialPw);

  // 1. First login auto-seeds admin_credentials from ADMIN_PASSWORD_HASH
  const login1 = await authenticateAdminLogin({
    password: initialPw,
    ip: '203.0.113.42',
    prisma,
    envHash,
  });
  assert.equal(login1.ok, true);
  assert.equal(login1.sessionVersion, 1);

  const oldToken = await signAdminSession({ secret: TEST_SECRET, sessionVersion: 1 });

  // 2. Wrong current password is rejected
  const wrongCur = await changeAdminPassword({
    currentPassword: 'Wrong#Password999!',
    newPassword: nextPw,
    confirmPassword: nextPw,
    ip: '203.0.113.42',
    prisma,
    envHash,
  });
  assert.equal(wrongCur.ok, false);
  assert.equal(wrongCur.status, 400);

  // 3. Valid password change succeeds & increments session_version -> 2
  const changed = await changeAdminPassword({
    currentPassword: initialPw,
    newPassword: nextPw,
    confirmPassword: nextPw,
    ip: '203.0.113.42',
    prisma,
    envHash,
  });
  assert.equal(changed.ok, true);
  assert.equal(changed.sessionVersion, 2);

  // Ensure neither password appears in response or audit logs
  const serializedResp = JSON.stringify(changed);
  const serializedLogs = JSON.stringify(prisma.getState().auditLogs);
  assert.ok(!serializedResp.includes(initialPw) && !serializedResp.includes(nextPw));
  assert.ok(!serializedLogs.includes(initialPw) && !serializedLogs.includes(nextPw));
  assert.ok(serializedLogs.includes('203.0.xxx.xxx'));
  assert.ok(!serializedLogs.includes('203.0.113.42'));

  // 4. Old session token (sv=1) is now INVALID against DB session_version=2
  const oldSessionCheck = await verifyAdminSession(oldToken, {
    secret: TEST_SECRET,
    expectedSessionVersion: prisma.getState().cred.session_version,
  });
  assert.equal(oldSessionCheck, null);

  // 5. New session token (sv=2) is VALID
  const newToken = await signAdminSession({ secret: TEST_SECRET, sessionVersion: 2 });
  const newSessionCheck = await verifyAdminSession(newToken, {
    secret: TEST_SECRET,
    expectedSessionVersion: prisma.getState().cred.session_version,
  });
  assert.ok(newSessionCheck);
  assert.equal(newSessionCheck.sv, 2);

  // 6. Login with OLD password fails; login with NEW password succeeds
  const oldLogin = await authenticateAdminLogin({ password: initialPw, ip: '203.0.113.42', prisma, envHash });
  assert.equal(oldLogin.ok, false);
  assert.equal(oldLogin.status, 401);

  const newLogin = await authenticateAdminLogin({ password: nextPw, ip: '203.0.113.42', prisma, envHash });
  assert.equal(newLogin.ok, true);
  assert.equal(newLogin.sessionVersion, 2);

  // 7. Sign out all devices increments session_version -> 3, invalidating sv=2
  const revoked = await revokeAllAdminSessions({ ip: '203.0.113.42', prisma, envHash });
  assert.equal(revoked.ok, true);
  assert.equal(revoked.sessionVersion, 3);
  assert.equal(
    await verifyAdminSession(newToken, { secret: TEST_SECRET, expectedSessionVersion: 3 }),
    null,
  );
});

test('5 failed password change attempts trigger 15-minute DB lockout (429)', async () => {
  const initialPw = 'Initial#Admin2026!';
  const prisma = createMockPrisma(hashAdminPassword(initialPw));
  const now = new Date('2026-11-29T12:00:00Z');

  for (let i = 0; i < 4; i += 1) {
    const res = await changeAdminPassword({
      currentPassword: 'Wrong#Password999!',
      newPassword: 'Strong#NewPass2026!',
      confirmPassword: 'Strong#NewPass2026!',
      ip: '198.51.100.7',
      prisma,
      now,
    });
    assert.equal(res.status, 400);
  }

  // 5th failure triggers lockout (429)
  const fifth = await changeAdminPassword({
    currentPassword: 'Wrong#Password999!',
    newPassword: 'Strong#NewPass2026!',
    confirmPassword: 'Strong#NewPass2026!',
    ip: '198.51.100.7',
    prisma,
    now,
  });
  assert.equal(fifth.status, 429);
  assert.ok(fifth.retryAfterSec >= 60);

  // Even the correct password is blocked during lockout window
  const duringLock = await changeAdminPassword({
    currentPassword: initialPw,
    newPassword: 'Strong#NewPass2026!',
    confirmPassword: 'Strong#NewPass2026!',
    ip: '198.51.100.7',
    prisma,
    now: new Date(now.getTime() + 60_000),
  });
  assert.equal(duringLock.status, 429);
  assert.equal(maskIpAddress('198.51.100.7'), '198.51.xxx.xxx');
});
