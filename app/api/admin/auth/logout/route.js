import { NextResponse } from 'next/server';
import { verifyAdminCsrf, clearSessionCookieOptions } from '../../../../../lib/adminAuth.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const csrf = verifyAdminCsrf(request);
  if (!csrf.ok) {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(clearSessionCookieOptions());
  return res;
}
