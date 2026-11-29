import { NextResponse } from 'next/server';
import { getPrisma } from '../../../../lib/db/prisma.js';
import { requireAdmin } from '../../../../lib/adminAuth.js';
import {
  resolveDateRange,
  isTestOrDemoOrder,
  getPaymentStatusMeta,
  toSafeCsv,
} from '../../../../lib/adminAnalytics.js';
import { normalizeCurrency } from '../../../../config/currency.js';
import { getCountry } from '../../../../data/countries.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };
const ALLOWED_SORT_FIELDS = new Set(['created_at', 'total_amount', 'status', 'order_number']);

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10) || 20));
    const q = (searchParams.get('q') || '').trim();
    const status = (searchParams.get('status') || 'all').trim().toLowerCase();
    const env = (searchParams.get('env') || 'all').trim().toLowerCase();
    const currency = (searchParams.get('currency') || 'all').trim().toUpperCase();
    const range = searchParams.get('range') || 'all';
    const from = searchParams.get('from') || '';
    const to = searchParams.get('to') || '';
    const sortByRaw = (searchParams.get('sortBy') || 'created_at').trim();
    const sortBy = ALLOWED_SORT_FIELDS.has(sortByRaw) ? sortByRaw : 'created_at';
    const sortDir = searchParams.get('sortDir') === 'asc' ? 'asc' : 'desc';
    const format = (searchParams.get('format') || 'json').toLowerCase();

    const dateRange = resolveDateRange({ preset: range, from, to });
    const where = {};

    if (dateRange.fromDate || dateRange.toDate) {
      where.created_at = {};
      if (dateRange.fromDate) where.created_at.gte = dateRange.fromDate;
      if (dateRange.toDate) where.created_at.lte = dateRange.toDate;
    }
    if (status && status !== 'all') where.status = status;
    if (env && env !== 'all') where.env = env;
    if (currency && currency !== 'ALL') where.currency = currency;
    if (q) {
      where.OR = [
        { order_number: { contains: q, mode: 'insensitive' } },
        { ship_country: { contains: q, mode: 'insensitive' } },
        { ship_city: { contains: q, mode: 'insensitive' } },
        { customer: { full_name: { contains: q, mode: 'insensitive' } } },
        { customer: { company: { contains: q, mode: 'insensitive' } } },
        { customer: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const prisma = getPrisma();
    const take = format === 'csv' ? 2000 : pageSize;
    const skip = format === 'csv' ? 0 : (page - 1) * pageSize;

    const [total, rows, currencyRows] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { [sortBy]: sortDir },
        skip,
        take,
        select: {
          id: true,
          order_number: true,
          env: true,
          currency: true,
          subtotal: true,
          total_amount: true,
          status: true,
          ship_country: true,
          ship_city: true,
          created_at: true,
          paid_at: true,
          customer: {
            select: {
              full_name: true,
              company: true,
              email: true,
              phone: true,
            },
          },
          _count: { select: { items: true } },
          payments: {
            orderBy: { created_at: 'desc' },
            take: 1,
            select: {
              id: true,
              status: true,
              tran_id: true,
              channel: true,
              amount: true,
              currency: true,
            },
          },
        },
      }),
      prisma.order.groupBy({ by: ['currency'] }),
    ]);

    const items = rows.map((row) => {
      const latestPay = row.payments[0] || null;
      const payMeta = getPaymentStatusMeta(latestPay?.status || 'pending');
      return {
        id: row.id,
        orderNumber: row.order_number,
        env: row.env,
        isTest: isTestOrDemoOrder(row),
        currency: normalizeCurrency(row.currency),
        subtotal: Number(row.subtotal),
        totalAmount: Number(row.total_amount),
        status: row.status,
        paymentId: latestPay?.id || null,
        paymentStatus: latestPay ? payMeta.code : 'NONE',
        paymentTone: latestPay ? payMeta.tone : 'gray',
        tranId: latestPay?.tran_id || null,
        channel: latestPay?.channel || null,
        itemsCount: row._count.items,
        countryCode: row.ship_country,
        countryName: getCountry(row.ship_country)?.name || row.ship_country || '—',
        city: row.ship_city,
        customerName: row.customer?.full_name || '—',
        customerCompany: row.customer?.company || '',
        customerEmail: row.customer?.email || '',
        customerPhone: row.customer?.phone || '',
        adminNotes: row.admin_notes || '',
        createdAt: row.created_at.toISOString(),
        paidAt: row.paid_at ? row.paid_at.toISOString() : null,
      };
    });

    if (format === 'csv') {
      const headers = [
        'Order Number',
        'Created At',
        'Paid At',
        'Environment',
        'Order Status',
        'Payment Status',
        'Fiuu Tran ID',
        'Customer',
        'Company',
        'Email',
        'Destination',
        'Items Count',
        'Currency',
        'Total Amount',
      ];
      const csvRows = items.map((o) => [
        o.orderNumber,
        o.createdAt,
        o.paidAt || '',
        o.env,
        o.status,
        o.paymentStatus,
        o.tranId || '',
        o.customerName,
        o.customerCompany,
        o.customerEmail,
        o.countryName,
        o.itemsCount,
        o.currency,
        o.totalAmount.toFixed(2),
      ]);
      const csv = toSafeCsv(headers, csvRows);
      const dateStr = new Date().toISOString().slice(0, 10);
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="alrayees-orders-${dateStr}.csv"`,
          ...NO_STORE_HEADERS,
        },
      });
    }

    return NextResponse.json(
      {
        ok: true,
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
    console.error('[API:admin/orders GET] Error:', err?.message || 'Database error');
    return NextResponse.json(
      { ok: false, error: 'Unable to load orders from database.' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
