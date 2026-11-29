import { NextResponse } from 'next/server';
import { getPrisma } from '../../../../lib/db/prisma.js';
import { requireAdmin } from '../../../../lib/adminAuth.js';
import {
  resolveDateRange,
  getPaymentStatusMeta,
  computePaymentsSummary,
  detectReconciliationAlerts,
  isTestOrDemoOrder,
  toSafeCsv,
} from '../../../../lib/adminAnalytics.js';
import { normalizeCurrency } from '../../../../config/currency.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };
const ALLOWED_SORT_FIELDS = new Set(['created_at', 'amount', 'status', 'updated_at']);

function mapFilterStatusToDb(rawStatus) {
  const s = String(rawStatus || 'all').trim().toLowerCase();
  if (s === 'all' || !s) return null;
  if (s === 'paid' || s === 'success') return 'success';
  if (s === 'failed_cancelled') return { in: ['failed', 'cancelled'] };
  if (['pending', 'failed', 'cancelled', 'refunded'].includes(s)) return s;
  return null;
}

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const t0 = performance.now();
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10) || 20));
    const q = (searchParams.get('q') || '').trim();
    const statusParam = searchParams.get('status') || 'all';
    const rangePreset = searchParams.get('range') || '30d';
    const from = searchParams.get('from') || '';
    const to = searchParams.get('to') || '';
    const currency = (searchParams.get('currency') || 'all').trim().toUpperCase();
    const env = (searchParams.get('env') || 'all').trim().toLowerCase();
    const sortByRaw = (searchParams.get('sortBy') || 'created_at').trim();
    const sortBy = ALLOWED_SORT_FIELDS.has(sortByRaw) ? sortByRaw : 'created_at';
    const sortDir = searchParams.get('sortDir') === 'asc' ? 'asc' : 'desc';
    const format = (searchParams.get('format') || 'json').toLowerCase();

    const dateRange = resolveDateRange({ preset: rangePreset, from, to });

    // Base where for period, currency, env (used for summary cards so cards reflect period + env + currency)
    const periodWhere = {};
    if (dateRange.fromDate || dateRange.toDate) {
      periodWhere.created_at = {};
      if (dateRange.fromDate) periodWhere.created_at.gte = dateRange.fromDate;
      if (dateRange.toDate) periodWhere.created_at.lte = dateRange.toDate;
    }
    if (currency && currency !== 'ALL') periodWhere.currency = currency;
    if (env && env !== 'all') periodWhere.order = { env };

    // Table where adds status & search query
    const tableWhere = { ...periodWhere };
    const dbStatus = mapFilterStatusToDb(statusParam);
    if (dbStatus) tableWhere.status = dbStatus;
    if (q) {
      tableWhere.OR = [
        { tran_id: { contains: q, mode: 'insensitive' } },
        { channel: { contains: q, mode: 'insensitive' } },
        { order: { order_number: { contains: q, mode: 'insensitive' } } },
        { order: { customer: { full_name: { contains: q, mode: 'insensitive' } } } },
        { order: { customer: { email: { contains: q, mode: 'insensitive' } } } },
        { order: { customer: { company: { contains: q, mode: 'insensitive' } } } },
      ];
    }

    const prisma = getPrisma();
    const take = format === 'csv' ? 2000 : pageSize;
    const skip = format === 'csv' ? 0 : (page - 1) * pageSize;

    const [
      total,
      rows,
      summaryAggRows,
      currencyRows,
      reconcileOrders,
      rejectedEvents,
      securityEvents,
    ] = await Promise.all([
      prisma.payment.count({ where: tableWhere }),
      prisma.payment.findMany({
        where: tableWhere,
        orderBy: { [sortBy]: sortDir },
        skip,
        take,
        select: {
          id: true,
          order_id: true,
          provider: true,
          tran_id: true,
          amount: true,
          currency: true,
          status: true,
          channel: true,
          appcode: true,
          paydate: true,
          error_code: true,
          error_desc: true,
          created_at: true,
          updated_at: true,
          order: {
            select: {
              id: true,
              order_number: true,
              env: true,
              status: true,
              paid_at: true,
              total_amount: true,
              currency: true,
              customer: {
                select: {
                  full_name: true,
                  company: true,
                  email: true,
                },
              },
            },
          },
        },
      }),
      prisma.payment.groupBy({
        by: ['status', 'currency'],
        where: periodWhere,
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.payment.groupBy({ by: ['currency'] }),
      // Reconciliation dataset (lightweight select, no raw_response / payloads)
      format === 'csv'
        ? Promise.resolve([])
        : prisma.order.findMany({
            where: {
              ...(env && env !== 'all' ? { env } : {}),
            },
            orderBy: { created_at: 'desc' },
            take: 500,
            select: {
              id: true,
              order_number: true,
              status: true,
              total_amount: true,
              currency: true,
              env: true,
              created_at: true,
              payments: {
                select: {
                  id: true,
                  order_id: true,
                  status: true,
                  amount: true,
                  currency: true,
                  created_at: true,
                },
              },
            },
          }),
      format === 'csv'
        ? Promise.resolve([])
        : prisma.paymentEvent.findMany({
            where: { event_key: { startsWith: 'rejected:' } },
            orderBy: { received_at: 'desc' },
            take: 50,
            select: {
              id: true,
              event_key: true,
              source: true,
              received_at: true,
              payload: true,
            },
          }),
      format === 'csv'
        ? Promise.resolve([])
        : (typeof prisma.paymentSecurityEvent?.findMany === 'function'
            ? prisma.paymentSecurityEvent.findMany({
                orderBy: { received_at: 'desc' },
                take: 50,
                select: {
                  id: true,
                  source: true,
                  reason: true,
                  received_at: true,
                },
              })
            : prisma.$queryRaw`
                SELECT id, source, reason, received_at
                FROM "payment_security_events"
                ORDER BY received_at DESC
                LIMIT 50
              `.catch(() => [])),
    ]);

    const items = rows.map((p) => {
      const meta = getPaymentStatusMeta(p.status);
      const confirmedAt =
        meta.code === 'PAID'
          ? (p.order?.paid_at ? p.order.paid_at.toISOString() : p.updated_at.toISOString())
          : null;
      return {
        id: p.id,
        orderId: p.order_id,
        orderNumber: p.order?.order_number || '—',
        orderStatus: p.order?.status || '—',
        env: p.order?.env || 'sandbox',
        isTest: isTestOrDemoOrder(p.order),
        customerName: p.order?.customer?.full_name || '—',
        customerCompany: p.order?.customer?.company || '',
        customerEmail: p.order?.customer?.email || '',
        provider: p.provider,
        tranId: p.tran_id || null,
        amount: Number(p.amount),
        currency: normalizeCurrency(p.currency),
        status: meta.code,
        statusLabel: meta.label,
        statusTone: meta.tone,
        dbStatus: p.status,
        channel: p.channel || null,
        appcode: p.appcode || null,
        paydate: p.paydate || null,
        errorCode: p.error_code || null,
        errorDesc: p.error_desc || null,
        createdAt: p.created_at.toISOString(),
        confirmedAt,
        updatedAt: p.updated_at.toISOString(),
      };
    });

    if (format === 'csv') {
      const headers = [
        'Payment ID',
        'Order Number',
        'Customer',
        'Email',
        'Environment',
        'Amount',
        'Currency',
        'Status',
        'Fiuu Tran ID',
        'Channel',
        'Created At',
        'Confirmed At',
      ];
      const csvRows = items.map((p) => [
        p.id,
        p.orderNumber,
        p.customerName,
        p.customerEmail,
        p.env,
        p.amount.toFixed(2),
        p.currency,
        p.status,
        p.tranId || '',
        p.channel || '',
        p.createdAt,
        p.confirmedAt || '',
      ]);
      const csv = toSafeCsv(headers, csvRows);
      const dateStr = new Date().toISOString().slice(0, 10);
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="alrayees-payments-${dateStr}.csv"`,
          ...NO_STORE_HEADERS,
        },
      });
    }

    // Build summary from DB groupBy rows (server-aggregated, zero memory bloat)
    const expandedForSummary = [];
    for (const grp of summaryAggRows) {
      const count = grp._count._all;
      const sum = Number(grp._sum.amount ?? 0);
      const cur = normalizeCurrency(grp.currency);
      // Represent each group cleanly for computePaymentsSummary without inflating arrays:
      expandedForSummary.push({ status: grp.status, currency: cur, total: sum, count });
    }

    const summary = (() => {
      const buckets = {
        paid: new Map(),
        pending: new Map(),
        failedCancelled: new Map(),
        refunded: new Map(),
      };
      let paidCount = 0;
      let pendingCount = 0;
      let failedCancelledCount = 0;
      let refundedCount = 0;
      let totalCount = 0;

      const addTo = (map, cur, amt, cnt) => {
        const prev = map.get(cur) || { currency: cur, total: 0, count: 0 };
        prev.total = Math.round((prev.total + amt + Number.EPSILON) * 100) / 100;
        prev.count += cnt;
        map.set(cur, prev);
      };

      for (const g of expandedForSummary) {
        totalCount += g.count;
        const st = String(g.status || '').toLowerCase();
        if (st === 'success' || st === 'paid') {
          paidCount += g.count;
          addTo(buckets.paid, g.currency, g.total, g.count);
        } else if (st === 'pending') {
          pendingCount += g.count;
          addTo(buckets.pending, g.currency, g.total, g.count);
        } else if (st === 'failed' || st === 'cancelled') {
          failedCancelledCount += g.count;
          addTo(buckets.failedCancelled, g.currency, g.total, g.count);
        } else if (st === 'refunded') {
          refundedCount += g.count;
          addTo(buckets.refunded, g.currency, g.total, g.count);
        }
      }

      const resolved = paidCount + failedCancelledCount + refundedCount;
      return {
        totalCount,
        paidCount,
        pendingCount,
        failedCancelledCount,
        refundedCount,
        successRate: resolved > 0 ? Math.round(((paidCount / resolved) * 100 + Number.EPSILON) * 100) / 100 : null,
        paidByCurrency: [...buckets.paid.values()],
        pendingByCurrency: [...buckets.pending.values()],
        failedCancelledByCurrency: [...buckets.failedCancelled.values()],
        refundedByCurrency: [...buckets.refunded.values()],
      };
    })();

    const allReconcilePayments = reconcileOrders.flatMap((o) => o.payments || []);
    const reconciliation = detectReconciliationAlerts({
      orders: reconcileOrders,
      payments: allReconcilePayments,
      rejectedEvents,
      securityEvents,
    });

    const fiuuEnv = String(process.env.FIUU_ENV || 'sandbox').trim().toLowerCase() === 'production'
      ? 'production'
      : 'sandbox';
    const queryMs = Math.round((performance.now() - t0) * 100) / 100;

    return NextResponse.json(
      {
        ok: true,
        queryMs,
        fiuuEnv,
        dateRange: {
          preset: dateRange.preset,
          label: dateRange.label,
          fromIso: dateRange.fromIso,
          toIso: dateRange.toIso,
        },
        summary,
        reconciliation,
        items,
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
        currencies: currencyRows.map((c) => normalizeCurrency(c.currency)),
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error('[API:admin/payments GET] Error:', err?.message || 'Database error');
    return NextResponse.json(
      { ok: false, error: 'Unable to load payments from database.' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}

// Keep unused export reference silent
export { computePaymentsSummary };
