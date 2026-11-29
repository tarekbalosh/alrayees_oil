import { NextResponse } from 'next/server';
import {
  verifyAdminCsrf,
  createSessionCookieHeader,
} from '../../../../../lib/adminAuth.js';
import { authenticateAdminLogin } from '../../../../../lib/adminCredentials.js';
import { adminLoginLimiter, getClientIp } from '../../../../../lib/adminRateLimit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const csrf = verifyAdminCsrf(request);
  if (!csrf.ok) {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = adminLoginLimiter.check(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many failed login attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } },
    );
  }

  try {
    const body = await request.json();
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!process.env.ADMIN_SESSION_SECRET) {
      console.error('[AdminAuth] ADMIN_SESSION_SECRET is not configured.');
      return NextResponse.json({ ok: false, error: 'Admin authentication is not configured.' }, { status: 503 });
    }

    const userAgent = request.headers.get('user-agent') || '';
    const auth = await authenticateAdminLogin({ password, ip, userAgent });

    if (!auth.ok) {
      if (auth.status === 401 || auth.status === 429) {
        adminLoginLimiter.recordFailure(ip);
      }
      const headers = auth.retryAfterSec ? { 'Retry-After': String(auth.retryAfterSec) } : {};
      return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status, headers });
    }

    adminLoginLimiter.reset(ip);
    const cookieOpts = await createSessionCookieHeader({ sessionVersion: auth.sessionVersion });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(cookieOpts);
    return res;
  } catch (err) {
    console.error('[AdminAuth:login] Error:', err?.message || 'Error');
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }
}
