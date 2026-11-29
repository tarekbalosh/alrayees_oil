import { NextResponse } from 'next/server';
import { requireAdmin, clearSessionCookieOptions } from '../../../../../../lib/adminAuth.js';
import { revokeAllAdminSessions } from '../../../../../../lib/adminCredentials.js';
import { getClientIp } from '../../../../../../lib/adminRateLimit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const ip = getClientIp(request);
    const userAgent = request.headers.get('user-agent') || '';
    const result = await revokeAllAdminSessions({ ip, userAgent });
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.status, headers: NO_STORE_HEADERS },
      );
    }

    const res = NextResponse.json(
      { ok: true, sessionVersion: result.sessionVersion },
      { headers: NO_STORE_HEADERS },
    );
    res.cookies.set(clearSessionCookieOptions());
    return res;
  } catch (err) {
    console.error('[API:admin/settings/sessions/revoke POST] Error:', err?.message || 'Error');
    return NextResponse.json(
      { ok: false, error: 'Unable to revoke sessions.' },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
