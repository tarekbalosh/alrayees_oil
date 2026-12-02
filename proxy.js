import { NextResponse } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import { ADMIN_COOKIE_NAME, verifyAdminSession } from './lib/adminSession.js';
import { routing } from './i18n/routing';

const PUBLIC_ADMIN_PATHS = new Set([
  '/admin/login',
  '/api/admin/auth/login',
  '/api/admin/auth/logout',
]);

const handleIntl = createIntlMiddleware(routing);

// Next.js 16 request proxy:
//  - /admin and /api/admin/** require a valid admin session (never localized)
//  - every other page goes through next-intl (locale detection, /ar prefix, NEXT_LOCALE cookie)
export async function proxy(request) {
  const { pathname } = request.nextUrl;

  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin');
  if (!isAdmin) {
    return handleIntl(request);
  }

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
  // Admin + admin API (auth) and all localizable pages. Other /api routes, Next internals and files with an extension are skipped.
  matcher: ['/admin/:path*', '/api/admin/:path*', '/((?!api|admin|_next|_vercel|.*\\..*).*)'],
};
