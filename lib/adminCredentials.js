// Server-only DB-backed Admin Credentials, Lockout, Session Version, and Security Audit Log.
// Uses typed Prisma delegates when available, with safe parameterized $queryRaw fallback
// so dev hot-reloads after `prisma generate` never fail with undefined delegates.
// NEVER import from Client Components ('use client').
// NEVER log or return plaintext passwords or password hashes.

import { getPrisma } from './db/prisma.js';
import { hashAdminPassword, verifyAdminPassword } from './adminAuthCore.js';
import { validatePasswordChangeInput } from './adminPasswordPolicy.js';

export const ADMIN_USERNAME = 'admin';
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const FORBIDDEN_AUDIT_KEYS = /(password|passwd|pwd|hash|secret|skey|token|cookie)/i;

export function maskIpAddress(rawIp) {
  const s = String(rawIp || '').trim();
  if (!s || s === 'local') return 'local';
  if (s === '::1' || s === '127.0.0.1') return '127.0.x.x';
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) {
    const parts = s.split('.');
    return `${parts[0]}.${parts[1]}.xxx.xxx`;
  }
  if (s.includes(':')) {
    const parts = s.split(':').filter(Boolean);
    return `${parts.slice(0, 3).join(':')}::xxxx`;
  }
  return 'masked';
}

function sanitizeAuditMetadata(meta) {
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return {};
  const clean = {};
  for (const [k, v] of Object.entries(meta)) {
    if (FORBIDDEN_AUDIT_KEYS.test(k)) continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v === null) {
      clean[k] = v;
    }
  }
  return clean;
}

// ── Low-level data accessors (Prisma delegate + parameterized SQL fallback) ──

async function findCredentialRow(db) {
  if (typeof db?.adminCredential?.findUnique === 'function') {
    return db.adminCredential.findUnique({ where: { username: ADMIN_USERNAME } });
  }
  if (typeof db?.$queryRaw === 'function') {
    const rows = await db.$queryRaw`
      SELECT id, username, password_hash, password_changed_at, session_version,
             failed_attempts, locked_until, created_at, updated_at
      FROM "admin_credentials"
      WHERE username = ${ADMIN_USERNAME}
      LIMIT 1
    `;
    return rows?.[0] || null;
  }
  return null;
}

async function createCredentialRow(db, seedHash) {
  if (typeof db?.adminCredential?.create === 'function') {
    return db.adminCredential.create({
      data: {
        username: ADMIN_USERNAME,
        password_hash: seedHash,
        session_version: 1,
        failed_attempts: 0,
      },
    });
  }
  const rows = await db.$queryRaw`
    INSERT INTO "admin_credentials" (username, password_hash, session_version, failed_attempts)
    VALUES (${ADMIN_USERNAME}, ${seedHash}, 1, 0)
    ON CONFLICT (username) DO UPDATE SET username = EXCLUDED.username
    RETURNING id, username, password_hash, password_changed_at, session_version,
              failed_attempts, locked_until, created_at, updated_at
  `;
  return rows?.[0] || null;
}

async function updateCredentialFailure(db, id, { failedAttempts, lockedUntil }) {
  if (typeof db?.adminCredential?.update === 'function') {
    return db.adminCredential.update({
      where: { id },
      data: { failed_attempts: failedAttempts, locked_until: lockedUntil },
    });
  }
  const rows = await db.$queryRaw`
    UPDATE "admin_credentials"
    SET failed_attempts = ${failedAttempts}, locked_until = ${lockedUntil}
    WHERE id = ${id}::uuid
    RETURNING id, session_version, password_changed_at
  `;
  return rows?.[0] || null;
}

async function updateCredentialPassword(db, id, { nextHash, now }) {
  if (typeof db?.adminCredential?.update === 'function') {
    return db.adminCredential.update({
      where: { id },
      data: {
        password_hash: nextHash,
        password_changed_at: now,
        session_version: { increment: 1 },
        failed_attempts: 0,
        locked_until: null,
      },
      select: { session_version: true, password_changed_at: true },
    });
  }
  const rows = await db.$queryRaw`
    UPDATE "admin_credentials"
    SET password_hash = ${nextHash},
        password_changed_at = ${now},
        session_version = session_version + 1,
        failed_attempts = 0,
        locked_until = NULL
    WHERE id = ${id}::uuid
    RETURNING session_version, password_changed_at
  `;
  return rows?.[0] || { session_version: 2, password_changed_at: now };
}

async function incrementSessionVersion(db, id) {
  if (typeof db?.adminCredential?.update === 'function') {
    return db.adminCredential.update({
      where: { id },
      data: { session_version: { increment: 1 } },
      select: { session_version: true },
    });
  }
  const rows = await db.$queryRaw`
    UPDATE "admin_credentials"
    SET session_version = session_version + 1
    WHERE id = ${id}::uuid
    RETURNING session_version
  `;
  return rows?.[0] || { session_version: 2 };
}

export async function listRecentAdminAuditLogs({ limit = 20, prisma = null } = {}) {
  const db = prisma || getPrisma();
  if (typeof db?.adminAuditLog?.findMany === 'function') {
    return db.adminAuditLog.findMany({
      orderBy: { created_at: 'desc' },
      take: limit,
      select: {
        id: true,
        action: true,
        masked_ip: true,
        user_agent: true,
        metadata: true,
        created_at: true,
      },
    });
  }
  if (typeof db?.$queryRaw === 'function') {
    return db.$queryRaw`
      SELECT id, action, masked_ip, user_agent, metadata, created_at
      FROM "admin_audit_logs"
      ORDER BY created_at DESC
      LIMIT ${limit}
    `;
  }
  return [];
}

export async function recordAdminAudit({
  action,
  ip = 'unknown',
  userAgent = '',
  metadata = {},
  prisma = null,
}) {
  try {
    const db = prisma || getPrisma();
    const safeAction = String(action || 'unknown').slice(0, 64);
    const maskedIp = maskIpAddress(ip);
    const safeUa = userAgent ? String(userAgent).slice(0, 200) : null;
    const safeMeta = sanitizeAuditMetadata(metadata);

    if (typeof db?.adminAuditLog?.create === 'function') {
      return await db.adminAuditLog.create({
        data: {
          action: safeAction,
          masked_ip: maskedIp,
          user_agent: safeUa,
          metadata: safeMeta,
        },
      });
    }
    if (typeof db?.$executeRaw === 'function') {
      const metaJson = JSON.stringify(safeMeta);
      await db.$executeRaw`
        INSERT INTO "admin_audit_logs" (action, masked_ip, user_agent, metadata)
        VALUES (${safeAction}, ${maskedIp}, ${safeUa}, ${metaJson}::jsonb)
      `;
      return { ok: true };
    }
    return null;
  } catch (err) {
    console.warn('[AdminAudit] Could not persist audit log:', err?.message || 'error');
    return null;
  }
}

export async function getOrSeedAdminCredential({
  prisma = null,
  envHash = process.env.ADMIN_PASSWORD_HASH,
} = {}) {
  const db = prisma || getPrisma();
  const existing = await findCredentialRow(db);
  if (existing) {
    return { credential: existing, source: 'database' };
  }

  const seedHash = String(envHash || '').trim();
  if (!seedHash || (!seedHash.startsWith('scrypt:') && !seedHash.startsWith('scrypt$'))) {
    return { credential: null, source: 'unconfigured' };
  }

  try {
    const created = await createCredentialRow(db, seedHash);
    return { credential: created, source: 'seeded_from_env' };
  } catch (err) {
    if (err?.code === 'P2002') {
      const raced = await findCredentialRow(db);
      return { credential: raced, source: 'database' };
    }
    throw err;
  }
}

export async function getActiveSessionVersion({ prisma = null } = {}) {
  try {
    const db = prisma || getPrisma();
    const row = await findCredentialRow(db);
    return row ? Number(row.session_version) : 1;
  } catch {
    return null;
  }
}

export async function authenticateAdminLogin({
  password,
  ip = 'unknown',
  userAgent = '',
  prisma = null,
  now = new Date(),
  envHash = process.env.ADMIN_PASSWORD_HASH,
}) {
  const db = prisma || getPrisma();
  const { credential } = await getOrSeedAdminCredential({ prisma: db, envHash });
  if (!credential) {
    return { ok: false, status: 503, error: 'Admin authentication is not configured.' };
  }

  const nowMs = now.getTime();
  if (credential.locked_until && new Date(credential.locked_until).getTime() > nowMs) {
    const retryAfterSec = Math.max(1, Math.ceil((new Date(credential.locked_until).getTime() - nowMs) / 1000));
    await recordAdminAudit({
      action: 'login_locked',
      ip,
      userAgent,
      metadata: { retryAfterSec },
      prisma: db,
    });
    return {
      ok: false,
      status: 429,
      retryAfterSec,
      error: 'Too many failed attempts. Account temporarily locked; please try again later.',
    };
  }

  const matched = verifyAdminPassword(password, credential.password_hash);
  if (!matched) {
    const nextFailed = (credential.failed_attempts || 0) + 1;
    const shouldLock = nextFailed >= MAX_FAILED_ATTEMPTS;
    const lockedUntil = shouldLock ? new Date(nowMs + LOCKOUT_WINDOW_MS) : null;

    await updateCredentialFailure(db, credential.id, {
      failedAttempts: shouldLock ? 0 : nextFailed,
      lockedUntil,
    });

    await recordAdminAudit({
      action: shouldLock ? 'login_locked' : 'login_failed',
      ip,
      userAgent,
      metadata: { attempts: nextFailed },
      prisma: db,
    });

    if (shouldLock) {
      return {
        ok: false,
        status: 429,
        retryAfterSec: Math.ceil(LOCKOUT_WINDOW_MS / 1000),
        error: 'Too many failed attempts. Account temporarily locked for 15 minutes.',
      };
    }
    return { ok: false, status: 401, error: 'Invalid credentials.' };
  }

  if (credential.failed_attempts > 0 || credential.locked_until) {
    await updateCredentialFailure(db, credential.id, { failedAttempts: 0, lockedUntil: null });
  }

  await recordAdminAudit({
    action: 'login_success',
    ip,
    userAgent,
    metadata: { sessionVersion: Number(credential.session_version) },
    prisma: db,
  });

  return {
    ok: true,
    status: 200,
    sessionVersion: Number(credential.session_version),
  };
}

async function notifyOwnerSecurityChange({ event, maskedIp, timestamp }) {
  const hookUrl = String(process.env.ADMIN_SECURITY_WEBHOOK_URL || '').trim();
  if (!hookUrl) return { sent: false, reason: 'no_channel_configured' };
  try {
    const res = await fetch(hookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ service: 'alrayees-admin', event, maskedIp, timestamp }),
      signal: AbortSignal.timeout(4000),
    });
    return { sent: res.ok, status: res.status };
  } catch {
    return { sent: false, reason: 'delivery_failed' };
  }
}

export async function changeAdminPassword({
  currentPassword,
  newPassword,
  confirmPassword,
  ip = 'unknown',
  userAgent = '',
  prisma = null,
  now = new Date(),
  envHash = process.env.ADMIN_PASSWORD_HASH,
}) {
  const db = prisma || getPrisma();
  const { credential } = await getOrSeedAdminCredential({ prisma: db, envHash });
  if (!credential) {
    return { ok: false, status: 503, error: 'Admin credentials are not initialized.' };
  }

  const nowMs = now.getTime();
  if (credential.locked_until && new Date(credential.locked_until).getTime() > nowMs) {
    const retryAfterSec = Math.max(1, Math.ceil((new Date(credential.locked_until).getTime() - nowMs) / 1000));
    return {
      ok: false,
      status: 429,
      retryAfterSec,
      error: 'Too many failed attempts. Password changes are temporarily locked.',
    };
  }

  const check = validatePasswordChangeInput({ currentPassword, newPassword, confirmPassword });
  if (!check.ok) {
    const firstErr = Object.values(check.errors)[0] || 'Invalid password input.';
    return { ok: false, status: 400, error: firstErr, errors: check.errors };
  }

  const validCurrent = verifyAdminPassword(currentPassword, credential.password_hash);
  if (!validCurrent) {
    const nextFailed = (credential.failed_attempts || 0) + 1;
    const shouldLock = nextFailed >= MAX_FAILED_ATTEMPTS;
    const lockedUntil = shouldLock ? new Date(nowMs + LOCKOUT_WINDOW_MS) : null;

    await updateCredentialFailure(db, credential.id, {
      failedAttempts: shouldLock ? 0 : nextFailed,
      lockedUntil,
    });

    await recordAdminAudit({
      action: shouldLock ? 'password_change_locked' : 'password_change_failed',
      ip,
      userAgent,
      metadata: { attempts: nextFailed },
      prisma: db,
    });

    if (shouldLock) {
      return {
        ok: false,
        status: 429,
        retryAfterSec: Math.ceil(LOCKOUT_WINDOW_MS / 1000),
        error: 'Too many incorrect password attempts. Locked for 15 minutes.',
      };
    }

    return {
      ok: false,
      status: 400,
      error: 'Current password is incorrect.',
      errors: { currentPassword: 'Current password is incorrect.' },
    };
  }

  const nextHash = hashAdminPassword(newPassword);
  const updated = await updateCredentialPassword(db, credential.id, { nextHash, now });
  const nextVersion = Number(updated.session_version);

  const maskedIp = maskIpAddress(ip);
  await recordAdminAudit({
    action: 'password_changed',
    ip,
    userAgent,
    metadata: { sessionVersion: nextVersion },
    prisma: db,
  });

  const notification = await notifyOwnerSecurityChange({
    event: 'admin_password_changed',
    maskedIp,
    timestamp: now.toISOString(),
  });

  const changedAt = updated.password_changed_at instanceof Date
    ? updated.password_changed_at.toISOString()
    : (updated.password_changed_at ? new Date(updated.password_changed_at).toISOString() : now.toISOString());

  return {
    ok: true,
    status: 200,
    sessionVersion: nextVersion,
    passwordChangedAt: changedAt,
    notificationSent: notification.sent,
  };
}

export async function revokeAllAdminSessions({
  ip = 'unknown',
  userAgent = '',
  prisma = null,
  envHash = process.env.ADMIN_PASSWORD_HASH,
} = {}) {
  const db = prisma || getPrisma();
  const { credential } = await getOrSeedAdminCredential({ prisma: db, envHash });
  if (!credential) {
    return { ok: false, status: 503, error: 'Admin credentials are not initialized.' };
  }

  const updated = await incrementSessionVersion(db, credential.id);
  const nextVersion = Number(updated.session_version);

  await recordAdminAudit({
    action: 'sessions_revoked',
    ip,
    userAgent,
    metadata: { sessionVersion: nextVersion },
    prisma: db,
  });

  return { ok: true, status: 200, sessionVersion: nextVersion };
}
