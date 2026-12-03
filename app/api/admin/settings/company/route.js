import { NextResponse } from 'next/server';
import { requireAdmin } from '../../../../../lib/adminAuth.js';
import { getCompanySettings, saveCompanySettings } from '../../../../../lib/companySettings.js';
import { recordAdminAudit } from '../../../../../lib/adminCredentials.js';
import { getClientIp } from '../../../../../lib/adminRateLimit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const result = await getCompanySettings();
  return NextResponse.json(
    {
      ok: true,
      settings: result.settings,
      updatedAt: result.updatedAt,
      updatedBy: result.updatedBy,
      source: result.source,
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function PUT(request) {
  const denied = await requireAdmin(request, { csrf: true });
  if (denied) return denied;

  let body = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const saved = await saveCompanySettings(body, { updatedBy: 'admin' });
  if (!saved.ok) {
    return NextResponse.json(
      { ok: false, error: saved.error, errors: saved.errors },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  await recordAdminAudit({
    action: 'company_settings_updated',
    ip: getClientIp(request),
    userAgent: request.headers.get('user-agent') || '',
    metadata: { source: saved.source },
  });

  return NextResponse.json(
    {
      ok: true,
      settings: saved.settings,
      updatedAt: saved.updatedAt,
      updatedBy: saved.updatedBy,
      source: saved.source,
    },
    { headers: NO_STORE_HEADERS },
  );
}
