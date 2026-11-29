import { NextResponse } from 'next/server';
import { getPrisma } from '../../../../lib/db/prisma.js';
import { requireAdmin } from '../../../../lib/adminAuth.js';
import { getOrSeedAdminCredential, listRecentAdminAuditLogs } from '../../../../lib/adminCredentials.js';
import { STORE_CURRENCY } from '../../../../config/currency.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

function summarizeUserAgent(ua) {
  const s = String(ua || '');
  if (!s) return 'Current browser session';
  let browser = 'Browser';
  if (s.includes('Edg/')) browser = 'Edge';
  else if (s.includes('Chrome/') && !s.includes('Edg/')) browser = 'Chrome';
  else if (s.includes('Safari/') && !s.includes('Chrome/')) browser = 'Safari';
  else if (s.includes('Firefox/')) browser = 'Firefox';

  let os = '';
  if (s.includes('Mac OS X') || s.includes('Macintosh')) os = 'macOS';
  else if (s.includes('Windows')) os = 'Windows';
  else if (s.includes('iPhone') || s.includes('iPad')) os = 'iOS';
  else if (s.includes('Android')) os = 'Android';
  else if (s.includes('Linux')) os = 'Linux';

  return os ? `${browser} on ${os}` : browser;
}

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const prisma = getPrisma();
  const fiuuEnv = String(process.env.FIUU_ENV || 'sandbox').trim().toLowerCase() === 'production'
    ? 'production'
    : 'sandbox';
  const currentDevice = summarizeUserAgent(request.headers.get('user-agent'));

  // Load credential status & audit log independently so a partial error never blanks the whole page.
  const [credResult, auditResult] = await Promise.allSettled([
    getOrSeedAdminCredential({ prisma }),
    listRecentAdminAuditLogs({ limit: 20, prisma }),
  ]);

  const errors = [];

  let security = {
    storageSource: 'unavailable',
    seededFromEnv: false,
    passwordChangedAt: null,
    sessionVersion: null,
    currentDevice,
    notificationChannelConfigured: Boolean(String(process.env.ADMIN_SECURITY_WEBHOOK_URL || '').trim()),
  };

  if (credResult.status === 'fulfilled') {
    const { credential, source } = credResult.value;
    const changedAt = credential?.password_changed_at
      ? new Date(credential.password_changed_at).toISOString()
      : null;
    security = {
      ...security,
      storageSource: source === 'unconfigured' ? 'unconfigured' : 'database',
      seededFromEnv: source === 'seeded_from_env',
      passwordChangedAt: changedAt,
      sessionVersion: credential?.session_version != null ? Number(credential.session_version) : 1,
    };
  } else {
    console.error('[API:admin/settings GET] Credential lookup failed:', credResult.reason?.message || 'Error');
    errors.push('Could not load session and credential status.');
  }

  let auditLogs = [];
  let auditAvailable = true;
  if (auditResult.status === 'fulfilled') {
    auditLogs = (auditResult.value || []).map((row) => ({
      id: row.id,
      action: row.action,
      maskedIp: row.masked_ip,
      device: summarizeUserAgent(row.user_agent),
      createdAt: new Date(row.created_at).toISOString(),
    }));
  } else {
    auditAvailable = false;
    console.error('[API:admin/settings GET] Audit log lookup failed:', auditResult.reason?.message || 'Error');
    errors.push('Could not load recent security audit logs.');
  }

  // If both failed, return 503 with clear explanation; otherwise return 200 with partial warning.
  if (credResult.status === 'rejected' && auditResult.status === 'rejected') {
    return NextResponse.json(
      {
        ok: false,
        error: 'Unable to load session status and audit logs from the database. You can still retry or update your password.',
      },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  // NEVER return password_hash or any password value.
  return NextResponse.json(
    {
      ok: true,
      partialError: errors.length > 0 ? errors.join(' ') : null,
      security,
      environment: {
        fiuuEnv,
        storeCurrency: STORE_CURRENCY,
      },
      auditAvailable,
      auditLogs,
    },
    { headers: NO_STORE_HEADERS },
  );
}
