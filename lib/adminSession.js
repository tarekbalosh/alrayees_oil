// Edge + Node compatible HMAC-SHA256 session token signing and verification.
// Uses Web Crypto API (`crypto.subtle`) so it works identically in Next.js proxy/middleware and Route Handlers.

export const ADMIN_COOKIE_NAME = 'alrayees_admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function importHmacKey(secret) {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
}

export function getSessionSecret(envSource = process.env) {
  const secret = String(envSource.ADMIN_SESSION_SECRET || '').trim();
  if (secret.length < 32) {
    throw new Error('Admin auth configuration error: ADMIN_SESSION_SECRET must be set (at least 32 characters).');
  }
  return secret;
}

export async function signAdminSession({
  ttlSeconds = SESSION_TTL_SECONDS,
  secret = null,
  sessionVersion = 1,
} = {}) {
  const keyStr = secret || getSessionSecret();
  const now = Math.floor(Date.now() / 1000);
  const sv = Number.isInteger(sessionVersion) && sessionVersion >= 1 ? sessionVersion : 1;
  const payload = { role: 'admin', sv, iat: now, exp: now + ttlSeconds };
  const enc = new TextEncoder();
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payload)));
  const key = await importHmacKey(keyStr);
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

export async function verifyAdminSession(token, { secret = null, expectedSessionVersion = null } = {}) {
  try {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, sigB64] = parts;
    if (!payloadB64 || !sigB64) return null;

    const keyStr = secret || getSessionSecret();
    const enc = new TextEncoder();
    const key = await importHmacKey(keyStr);
    const expectedBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
    const expected = new Uint8Array(expectedBuf);
    const received = fromBase64Url(sigB64);

    if (!constantTimeEqual(expected, received)) return null;

    const json = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(json);
    const now = Math.floor(Date.now() / 1000);
    if (!payload || payload.role !== 'admin' || typeof payload.exp !== 'number' || payload.exp <= now) {
      return null;
    }
    const sv = typeof payload.sv === 'number' ? payload.sv : 1;
    if (expectedSessionVersion != null && sv !== expectedSessionVersion) {
      return null;
    }
    return { ...payload, sv };
  } catch {
    return null;
  }
}
