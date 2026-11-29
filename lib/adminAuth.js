// Next.js server-only Admin Authentication wrappers.
// Never import this file from Client Components ('use client').

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_COOKIE_NAME, SESSION_TTL_SECONDS, signAdminSession, verifyAdminSession } from './adminSession.js';
import {
  hashAdminPassword,
  verifyAdminPassword,
  extractCookie,
  verifyAdminCsrf,
  verifyAdminRequest,
} from './adminAuthCore.js';

export { hashAdminPassword, verifyAdminPassword, extractCookie, verifyAdminCsrf, verifyAdminRequest };

// Helper for Route Handlers: returns NextResponse(401/403) if unauthorized, or null if authorized.
export async function requireAdmin(request) {
  const check = await verifyAdminRequest(request);
  if (!check.ok) {
    return NextResponse.json({ ok: false, error: check.error }, { status: check.status });
  }
  return null;
}

// Helper for Server Components (e.g. app/(admin)/admin/page.js).
export async function getAdminSessionFromCookies() {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value || null;
  const session = await verifyAdminSession(token);
  if (!session) return null;
  if (process.env.DATABASE_URL) {
    const { getActiveSessionVersion } = await import('./adminCredentials.js');
    const expectedVersion = await getActiveSessionVersion();
    if (expectedVersion != null && session.sv !== expectedVersion) {
      return null;
    }
  }
  return session;
}

export async function createSessionCookieHeader({ sessionVersion = 1 } = {}) {
  const token = await signAdminSession({ sessionVersion });
  return {
    name: ADMIN_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function clearSessionCookieOptions() {
  return {
    name: ADMIN_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  };
}
