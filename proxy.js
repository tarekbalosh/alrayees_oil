import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, verifyAdminSession } from './lib/adminSession.js';

const PUBLIC_ADMIN_PATHS = new Set([
  '/admin/login',
  '/api/admin/auth/login',
  '/api/admin/auth/logout',
]);

// Next.js 16 request proxy enforcing server-side authentication on /admin and /api/admin/**.
export async function proxy(request) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_ADMIN_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value || null;
  const session = await verifyAdminSession(token);

  if (!session) {
    if (pathname.startsWith('/api/admin')) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }
    const loginUrl = new URL('/admin/login', request.url);
    return NextResponse.redirect(loginUrl, 303);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
