// Pure Node-compatible Admin Authentication helpers (scrypt password hashing/verification,
// cookie extraction, CSRF verification, and session verification).
// Zero `next/*` imports so it can be imported directly by Node scripts and `node --test`.

import crypto from 'node:crypto';
import { ADMIN_COOKIE_NAME, verifyAdminSession } from './adminSession.js';

const SCRYPT_KEYLEN = 64;
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function hashAdminPassword(plainPassword, saltHex = null) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyAdminPassword(plainPassword, storedHash = process.env.ADMIN_PASSWORD_HASH) {
  if (!plainPassword || typeof plainPassword !== 'string') return false;
  const hashStr = String(storedHash || '').trim();
  const sep = hashStr.includes(':') ? ':' : '$';
  const parts = hashStr.split(sep);
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(plainPassword, salt, SCRYPT_KEYLEN);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function extractCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  const parts = String(cookieHeader).split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function verifyAdminCsrf(request) {
  const method = String(request.method || 'GET').toUpperCase();
  if (!MUTATING_METHODS.has(method)) return { ok: true };

  if (request.headers.get('x-admin-csrf') !== '1') {
    return { ok: false, reason: 'Missing CSRF header' };
  }

  const reqUrl = new URL(request.url);
  const expectedHost = (request.headers.get('x-forwarded-host') || request.headers.get('host') || reqUrl.host).toLowerCase();
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');

  if (origin) {
    try {
      if (new URL(origin).host.toLowerCase() !== expectedHost) {
        return { ok: false, reason: 'Origin mismatch' };
      }
    } catch {
      return { ok: false, reason: 'Invalid Origin' };
    }
  } else if (referer) {
    try {
      if (new URL(referer).host.toLowerCase() !== expectedHost) {
        return { ok: false, reason: 'Referer mismatch' };
      }
    } catch {
      return { ok: false, reason: 'Invalid Referer' };
    }
  }

  return { ok: true };
}

export async function verifyAdminRequest(
  request,
  { secret = null, checkSessionVersion = true, sessionVersionLookup = null } = {},
) {
  const token = extractCookie(request.headers.get('cookie'), ADMIN_COOKIE_NAME);
  const session = await verifyAdminSession(token, { secret });
  if (!session) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }
  if (checkSessionVersion) {
    let expectedVersion = null;
    if (typeof sessionVersionLookup === 'function') {
      expectedVersion = await sessionVersionLookup();
    } else if (process.env.DATABASE_URL) {
      const { getActiveSessionVersion } = await import('./adminCredentials.js');
      expectedVersion = await getActiveSessionVersion();
    }
    if (expectedVersion != null && session.sv !== expectedVersion) {
      return { ok: false, status: 401, error: 'Session expired. Please sign in again.' };
    }
  }
  const csrf = verifyAdminCsrf(request);
  if (!csrf.ok) {
    return { ok: false, status: 403, error: 'Forbidden (CSRF check failed)' };
  }
  return { ok: true, status: 200, session };
}
