import { NextResponse } from 'next/server';
import { getPrisma } from '../../../../lib/db/prisma.js';
import { requireAdmin } from '../../../../lib/adminAuth.js';
import {
  resolveDateRange,
  computeOverviewMetrics,
  isTestOrDemoOrder,
  getPaymentStatusMeta,
} from '../../../../lib/adminAnalytics.js';
import { STORE_CURRENCY, normalizeCurrency } from '../../../../config/currency.js';
import { CATEGORIES } from '../../../../lib/storeClient.js';
import { getCountry } from '../../../../data/countries.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const t0 = performance.now();
  try {
    const { searchParams } = new URL(request.url);
    const rangePreset = searchParams.get('range') || '30d';
    const from = searchParams.get('from') || '';
    const to = searchParams.get('to') || '';
    const includeTest = searchParams.get('includeTest') === '1' || searchParams.get('includeTest') === 'true';

    const dateRange = resolveDateRange({ preset: rangePreset, from, to });
    const createdAtFilter = {};
    if (dateRange.fromDate) createdAtFilter.gte = dateRange.fromDate;
    if (dateRange.toDate) createdAtFilter.lte = dateRange.toDate;
    const orderWhere = Object.keys(createdAtFilter).length ? { created_at: createdAtFilter } : {};

    const prisma = getPrisma();

    const [orders, products] = await Promise.all([
      prisma.order.findMany({
        where: orderWhere,
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          order_number: true,
          env: true,
          currency: true,
          total_amount: true,
          status: true,
          ship_country: true,
          created_at: true,
          paid_at: true,
          customer: {
            select: {
              full_name: true,
              company: true,
              email: true,
            },
          },
          items: {
            select: {
              product_slug: true,
              line_total: true,
            },
          },
          payments: {
            orderBy: { created_at: 'desc' },
            select: {
              id: true,
              status: true,
              amount: true,
              currency: true,
              tran_id: true,
              created_at: true,
            },
          },
        },
      }),
      prisma.product.findMany({
        orderBy: [{ sort_order: 'asc' }, { name: 'asc' }],
        select: {
          slug: true,
          name: true,
          category: true,
          unit_type: true,
          is_active: true,
          stock_status: true,
          stock_qty: true,
          low_stock_threshold: true,
        },
      }),
    ]);

    const mappedProducts = products.map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      unit: p.unit_type === 'liter_container' ? 'L' : 'MT',
      isActive: Boolean(p.is_active),
      status: !p.is_active ? 'draft' : p.stock_status === 'out' ? 'out_of_stock' : 'active',
      stockStatus: p.stock_status,
      stockQty: Number(p.stock_qty ?? 0),
      lowStockThresholdRaw: Number(p.low_stock_threshold ?? 0),
    }));

    const metrics = computeOverviewMetrics({
      orders,
      products: mappedProducts,
      categories: CATEGORIES,
      countryNameResolver: (code) => getCountry(code)?.name || code || 'Unknown',
      includeTest,
    });

    const scopedOrders = includeTest ? orders : orders.filter((o) => !isTestOrDemoOrder(o));
    const recentOrders = scopedOrders.slice(0, 6).map((o) => {
      const latestPay = o.payments[0] || null;
      const payMeta = getPaymentStatusMeta(latestPay?.status || o.status);
      return {
        id: o.id,
        orderNumber: o.order_number,
        env: o.env,
        isTest: isTestOrDemoOrder(o),
        status: o.status,
        paymentStatus: payMeta.code,
        paymentTone: payMeta.tone,
        currency: normalizeCurrency(o.currency),
        totalAmount: Number(o.total_amount),
        customerName: o.customer?.full_name || '—',
        customerCompany: o.customer?.company || '',
        countryCode: o.ship_country,
        countryName: getCountry(o.ship_country)?.name || o.ship_country || '—',
        createdAt: o.created_at.toISOString(),
        paidAt: o.paid_at ? o.paid_at.toISOString() : null,
      };
    });

    const fiuuEnv = String(process.env.FIUU_ENV || 'sandbox').trim().toLowerCase() === 'production'
      ? 'production'
      : 'sandbox';

    const queryMs = Math.round((performance.now() - t0) * 100) / 100;

    return NextResponse.json(
      {
        ok: true,
        queryMs,
        storeCurrency: STORE_CURRENCY,
        fiuuEnv,
        dateRange: {
          preset: dateRange.preset,
          label: dateRange.label,
          fromIso: dateRange.fromIso,
          toIso: dateRange.toIso,
        },
        metrics,
        recentOrders,
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error('[API:admin/overview GET] Error:', err?.message || 'Database error');
    return NextResponse.json(
      { ok: false, error: 'Unable to load overview analytics from database.' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
