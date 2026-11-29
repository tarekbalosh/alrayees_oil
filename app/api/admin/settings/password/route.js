import { NextResponse } from 'next/server';
import { requireAdmin, createSessionCookieHeader } from '../../../../../lib/adminAuth.js';
import { changeAdminPassword } from '../../../../../lib/adminCredentials.js';
import { createLoginRateLimiter, getClientIp } from '../../../../../lib/adminRateLimit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

const globalForPwLimiter = globalThis;
if (!globalForPwLimiter.__alrayeesAdminPasswordLimiter) {
  globalForPwLimiter.__alrayeesAdminPasswordLimiter = createLoginRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxAttempts: 5,
  });
}
const passwordLimiter = globalForPwLimiter.__alrayeesAdminPasswordLimiter;

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const ip = getClientIp(request);
  const limit = passwordLimiter.check(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many password change attempts. Please try again later.' },
      { status: 429, headers: { ...NO_STORE_HEADERS, 'Retry-After': String(limit.retryAfterSec) } },
    );
  }

  try {
    const body = await request.json();
    const userAgent = request.headers.get('user-agent') || '';
    const result = await changeAdminPassword({
      currentPassword: body?.currentPassword,
      newPassword: body?.newPassword,
      confirmPassword: body?.confirmPassword,
      ip,
      userAgent,
    });

    if (!result.ok) {
      if (result.status === 400 && result.errors?.currentPassword) {
        passwordLimiter.recordFailure(ip);
      } else if (result.status === 429) {
        passwordLimiter.recordFailure(ip);
      }
      const headers = {
        ...NO_STORE_HEADERS,
        ...(result.retryAfterSec ? { 'Retry-After': String(result.retryAfterSec) } : {}),
      };
      return NextResponse.json(
        { ok: false, error: result.error, ...(result.errors ? { errors: result.errors } : {}) },
        { status: result.status, headers },
      );
    }

    passwordLimiter.reset(ip);
    // Keep ONLY the current session alive by issuing a fresh cookie with the incremented session_version.
    const cookieOpts = await createSessionCookieHeader({ sessionVersion: result.sessionVersion });
    const res = NextResponse.json(
      {
        ok: true,
        passwordChangedAt: result.passwordChangedAt,
        sessionVersion: result.sessionVersion,
        notificationSent: result.notificationSent,
      },
      { headers: NO_STORE_HEADERS },
    );
    res.cookies.set(cookieOpts);
    return res;
  } catch (err) {
    console.error('[API:admin/settings/password POST] Error:', err?.message || 'Error');
    return NextResponse.json(
      { ok: false, error: 'Invalid request.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
}
