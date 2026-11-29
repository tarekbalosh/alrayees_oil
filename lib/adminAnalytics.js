// Pure, testable admin analytics, date-range resolution, secret redaction,
// payment reconciliation checks, and CSV serialization.
// Used by server API routes AND unit tests (zero browser/DOM dependencies).

import { STORE_CURRENCY, normalizeCurrency, groupAmountsByCurrency } from '../config/currency.js';

export const ADMIN_ORDER_STATUSES = Object.freeze([
  { id: 'pending', label: 'Pending', tone: 'amber' },
  { id: 'paid', label: 'Paid', tone: 'green' },
  { id: 'failed', label: 'Failed', tone: 'red' },
  { id: 'cancelled', label: 'Cancelled', tone: 'gray' },
  { id: 'refunded', label: 'Refunded', tone: 'purple' },
]);

export const PAYMENT_STATUS_META = Object.freeze({
  pending: { db: 'pending', code: 'PENDING', label: 'Pending', tone: 'amber' },
  success: { db: 'success', code: 'PAID', label: 'Paid', tone: 'green' },
  paid: { db: 'success', code: 'PAID', label: 'Paid', tone: 'green' },
  failed: { db: 'failed', code: 'FAILED', label: 'Failed', tone: 'red' },
  cancelled: { db: 'cancelled', code: 'CANCELLED', label: 'Cancelled', tone: 'gray' },
  refunded: { db: 'refunded', code: 'REFUNDED', label: 'Refunded', tone: 'purple' },
});

export const DATE_RANGE_PRESETS = Object.freeze([
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'this_month', label: 'This month' },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom range' },
]);

const TEST_ORDER_PREFIX_RE = /^(DEMO|SBX|TEST)-/i;
const SENSITIVE_KEY_RE = /(skey|secret|verify_?key|password|passwd|pwd|hash|token|api_?key|authorization|cookie|private_?key)/i;
const PAID_PAYMENT_STATUSES = new Set(['success', 'paid']);
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export function round2(n) {
  return Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
}

export function isPaidPaymentStatus(status) {
  return PAID_PAYMENT_STATUSES.has(String(status || '').trim().toLowerCase());
}

export function getPaymentStatusMeta(status) {
  const key = String(status || '').trim().toLowerCase();
  return PAYMENT_STATUS_META[key] || { db: key || 'unknown', code: (key || 'UNKNOWN').toUpperCase(), label: key || 'Unknown', tone: 'gray' };
}

export function isTestOrDemoOrder(order) {
  if (!order) return false;
  if (order.is_demo === true || order.isDemo === true || order.demo === true) return true;
  const env = String(order.env || '').trim().toLowerCase();
  if (env === 'sandbox' || env === 'test' || env === 'demo') return true;
  const num = String(order.order_number || order.orderNumber || order.id || '').trim();
  if (TEST_ORDER_PREFIX_RE.test(num)) return true;
  return false;
}

export function resolveDateRange({ preset = '30d', from = '', to = '', now = new Date() } = {}) {
  const ref = now instanceof Date ? new Date(now.getTime()) : new Date(now);
  const startOfTodayUtc = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate(), 0, 0, 0, 0));
  const endOfTodayUtc = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate(), 23, 59, 59, 999));

  const p = String(preset || '30d').toLowerCase();

  if (p === 'today') {
    return {
      preset: 'today',
      label: 'Today',
      fromDate: startOfTodayUtc,
      toDate: endOfTodayUtc,
      fromIso: startOfTodayUtc.toISOString(),
      toIso: endOfTodayUtc.toISOString(),
    };
  }
  if (p === '7d') {
    const start = new Date(startOfTodayUtc.getTime() - 6 * 86400000);
    return {
      preset: '7d',
      label: 'Last 7 days',
      fromDate: start,
      toDate: endOfTodayUtc,
      fromIso: start.toISOString(),
      toIso: endOfTodayUtc.toISOString(),
    };
  }
  if (p === '30d') {
    const start = new Date(startOfTodayUtc.getTime() - 29 * 86400000);
    return {
      preset: '30d',
      label: 'Last 30 days',
      fromDate: start,
      toDate: endOfTodayUtc,
      fromIso: start.toISOString(),
      toIso: endOfTodayUtc.toISOString(),
    };
  }
  if (p === 'this_month') {
    const start = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), 1, 0, 0, 0, 0));
    return {
      preset: 'this_month',
      label: 'This month',
      fromDate: start,
      toDate: endOfTodayUtc,
      fromIso: start.toISOString(),
      toIso: endOfTodayUtc.toISOString(),
    };
  }
  if (p === 'custom') {
    const parsedFrom = from ? new Date(`${String(from).slice(0, 10)}T00:00:00.000Z`) : null;
    const parsedTo = to ? new Date(`${String(to).slice(0, 10)}T23:59:59.999Z`) : null;
    const validFrom = parsedFrom && !Number.isNaN(parsedFrom.getTime()) ? parsedFrom : null;
    const validTo = parsedTo && !Number.isNaN(parsedTo.getTime()) ? parsedTo : null;
    const fromLabel = validFrom ? validFrom.toISOString().slice(0, 10) : 'Start';
    const toLabel = validTo ? validTo.toISOString().slice(0, 10) : 'Now';
    return {
      preset: 'custom',
      label: `${fromLabel} → ${toLabel}`,
      fromDate: validFrom,
      toDate: validTo,
      fromIso: validFrom ? validFrom.toISOString() : null,
      toIso: validTo ? validTo.toISOString() : null,
    };
  }
  return {
    preset: 'all',
    label: 'All time',
    fromDate: null,
    toDate: null,
    fromIso: null,
    toIso: null,
  };
}

/**
 * Recursively strips any sensitive key (skey, secret, verify_key, password, token, etc.)
 * from payment raw responses or event payloads before returning them to the admin UI.
 */
export function redactSensitivePayload(value, depth = 0) {
  if (depth > 8 || value == null) return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitivePayload(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY_RE.test(k)) {
        continue; // Completely strip secret fields
      }
      out[k] = redactSensitivePayload(v, depth + 1);
    }
    return out;
  }
  return value;
}

/**
 * Computes Overview analytics strictly from PAID payments (`payments.status === 'success'`),
 * excludes test/demo/sandbox orders by default unless `includeTest === true`,
 * separates all monetary totals by currency (never mixing MYR + USD),
 * and produces exact Orders-by-Status percentages matching legend counts.
 */
export function computeOverviewMetrics({
  orders = [],
  products = [],
  categories = [],
  countryNameResolver = (code) => code || 'Unknown',
  includeTest = false,
} = {}) {
  const excludedTestCount = orders.filter((o) => isTestOrDemoOrder(o)).length;
  const scopedOrders = includeTest ? orders : orders.filter((o) => !isTestOrDemoOrder(o));

  // An order counts toward revenue ONLY if it has at least one PAID (`success`) payment.
  const paidOrders = [];
  const paidPaymentEntries = [];

  for (const order of scopedOrders) {
    const orderPayments = Array.isArray(order.payments) ? order.payments : [];
    const paidPayment = orderPayments.find((p) => isPaidPaymentStatus(p.status));
    if (paidPayment) {
      paidOrders.push({ order, payment: paidPayment });
      paidPaymentEntries.push({
        amount: Number(paidPayment.amount ?? order.total_amount ?? 0),
        currency: normalizeCurrency(paidPayment.currency || order.currency),
      });
    }
  }

  const revenueByCurrency = groupAmountsByCurrency(
    paidPaymentEntries,
    (e) => e.amount,
    (e) => e.currency,
  );

  // Revenue by Category — strictly from PAID orders, separated by currency
  const slugToCat = new Map(products.map((p) => [p.slug, p.category]));
  const catLabels = new Map(categories.map((c) => [c.id, c.label]));
  const catBuckets = new Map();

  for (const c of categories) {
    catBuckets.set(c.id, {
      id: c.id,
      label: c.label,
      totalsByCurrency: new Map(),
      itemCount: 0,
    });
  }

  for (const { order, payment } of paidOrders) {
    const cur = normalizeCurrency(payment.currency || order.currency);
    for (const item of order.items || []) {
      const slug = item.product_slug || item.slug;
      const catId = slugToCat.get(slug) || 'uncategorized';
      if (!catBuckets.has(catId)) {
        catBuckets.set(catId, {
          id: catId,
          label: catLabels.get(catId) || 'Other',
          totalsByCurrency: new Map(),
          itemCount: 0,
        });
      }
      const bucket = catBuckets.get(catId);
      const prevAmt = bucket.totalsByCurrency.get(cur) || 0;
      bucket.totalsByCurrency.set(cur, round2(prevAmt + Number(item.line_total ?? item.lineTotal ?? 0)));
      bucket.itemCount += 1;
    }
  }

  const revenueByCategory = [...catBuckets.values()]
    .map((b) => {
      const currencies = [...b.totalsByCurrency.entries()]
        .map(([currency, total]) => ({ currency, total }))
        .sort((a, b2) => (a.currency === STORE_CURRENCY ? -1 : b2.total - a.total));
      const primaryTotal = currencies[0]?.total || 0;
      return {
        id: b.id,
        label: b.label,
        currencies,
        primaryCurrency: currencies[0]?.currency || STORE_CURRENCY,
        primaryTotal,
        itemCount: b.itemCount,
      };
    })
    .sort((a, b) => b.primaryTotal - a.primaryTotal);

  // Orders by Status — exact match between counts, legend, and strip segments
  const statusCountsMap = new Map(ADMIN_ORDER_STATUSES.map((s) => [s.id, 0]));
  for (const o of scopedOrders) {
    const st = String(o.status || 'pending').toLowerCase();
    statusCountsMap.set(st, (statusCountsMap.get(st) || 0) + 1);
  }
  const totalOrders = scopedOrders.length;
  const statusBreakdown = ADMIN_ORDER_STATUSES.map((s) => {
    const count = statusCountsMap.get(s.id) || 0;
    const pct = totalOrders > 0 ? round2((count / totalOrders) * 100) : 0;
    return { ...s, count, pct };
  });
  // Include any unexpected status stored in DB so the strip always sums to totalOrders
  for (const [st, count] of statusCountsMap.entries()) {
    if (count > 0 && !ADMIN_ORDER_STATUSES.some((s) => s.id === st)) {
      statusBreakdown.push({
        id: st,
        label: st.charAt(0).toUpperCase() + st.slice(1),
        tone: 'gray',
        count,
        pct: totalOrders > 0 ? round2((count / totalOrders) * 100) : 0,
      });
    }
  }

  // Top Export Destinations — strictly from PAID orders, separated by currency
  const countryMap = new Map();
  for (const { order, payment } of paidOrders) {
    const code = String(order.ship_country || order.country?.code || 'N/A').toUpperCase();
    const name = countryNameResolver(code);
    const cur = normalizeCurrency(payment.currency || order.currency);
    const amt = Number(payment.amount ?? order.total_amount ?? 0);
    const prev = countryMap.get(code) || { code, name, orders: 0, totalsByCurrency: new Map() };
    prev.orders += 1;
    prev.totalsByCurrency.set(cur, round2((prev.totalsByCurrency.get(cur) || 0) + amt));
    countryMap.set(code, prev);
  }
  const topCountries = [...countryMap.values()]
    .map((c) => {
      const currencies = [...c.totalsByCurrency.entries()]
        .map(([currency, total]) => ({ currency, total }))
        .sort((a, b) => (a.currency === STORE_CURRENCY ? -1 : b.total - a.total));
      return {
        code: c.code,
        name: c.name,
        orders: c.orders,
        currencies,
        primaryTotal: currencies[0]?.total || 0,
      };
    })
    .sort((a, b) => b.primaryTotal - a.primaryTotal)
    .slice(0, 6);

  // Inventory metrics from products
  const activeProducts = products.filter((p) => p.isActive !== false && p.status !== 'draft').length;
  const outOfStockProducts = products.filter((p) => p.stockStatus === 'out' || p.status === 'out_of_stock' || Number(p.stockQty ?? p.stock ?? 0) <= 0);
  const lowStockProducts = products.filter((p) => {
    const isOut = p.stockStatus === 'out' || p.status === 'out_of_stock' || Number(p.stockQty ?? p.stock ?? 0) <= 0;
    if (isOut) return false;
    return p.stockStatus === 'low' || Number(p.stockQty ?? p.stock ?? 0) <= Number(p.lowStockThresholdRaw ?? p.lowStockThreshold ?? 0);
  });

  const pendingOrders = scopedOrders.filter((o) => String(o.status || '').toLowerCase() === 'pending').length;

  return {
    includeTest,
    excludedTestCount,
    hasTestDataIncluded: includeTest && excludedTestCount > 0,
    totalOrders,
    paidOrdersCount: paidOrders.length,
    pendingOrders,
    revenueByCurrency,
    revenueByCategory,
    statusBreakdown,
    topCountries,
    totalProducts: products.length,
    activeProducts,
    lowStockCount: lowStockProducts.length,
    outOfStockCount: outOfStockProducts.length,
    lowStockProducts: lowStockProducts.slice(0, 6),
    outOfStockProducts: outOfStockProducts.slice(0, 6),
  };
}

/**
 * Computes Payments summary cards strictly grouped by currency.
 */
export function computePaymentsSummary(payments = []) {
  const paid = [];
  const pending = [];
  const failedOrCancelled = [];
  const refunded = [];

  for (const p of payments) {
    const st = String(p.status || '').toLowerCase();
    if (st === 'success' || st === 'paid') paid.push(p);
    else if (st === 'pending') pending.push(p);
    else if (st === 'failed' || st === 'cancelled') failedOrCancelled.push(p);
    else if (st === 'refunded') refunded.push(p);
  }

  const resolvedAttempts = paid.length + failedOrCancelled.length + refunded.length;
  const successRate = resolvedAttempts > 0 ? round2((paid.length / resolvedAttempts) * 100) : null;

  return {
    totalCount: payments.length,
    paidCount: paid.length,
    pendingCount: pending.length,
    failedCancelledCount: failedOrCancelled.length,
    refundedCount: refunded.length,
    successRate,
    paidByCurrency: groupAmountsByCurrency(paid, (p) => p.amount, (p) => p.currency),
    pendingByCurrency: groupAmountsByCurrency(pending, (p) => p.amount, (p) => p.currency),
    failedCancelledByCurrency: groupAmountsByCurrency(failedOrCancelled, (p) => p.amount, (p) => p.currency),
    refundedByCurrency: groupAmountsByCurrency(refunded, (p) => p.amount, (p) => p.currency),
  };
}

/**
 * Read-only reconciliation checks ("Needs Review") — NEVER auto-corrects DB rows.
 */
export function detectReconciliationAlerts({
  orders = [],
  payments = [],
  rejectedEvents = [],
  securityEvents = [],
  now = new Date(),
} = {}) {
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const statusMismatches = [];
  const amountCurrencyMismatches = [];
  const stalePendingPayments = [];
  const ordersWithoutPayments = [];

  const paymentsByOrderId = new Map();
  for (const p of payments) {
    const oid = p.order_id || p.orderId;
    if (!oid) continue;
    const list = paymentsByOrderId.get(oid) || [];
    list.push(p);
    paymentsByOrderId.set(oid, list);
  }

  for (const order of orders) {
    const oid = order.id;
    const orderNum = order.order_number || order.orderNumber || oid;
    const orderStatus = String(order.status || '').toLowerCase();
    const orderPayments = paymentsByOrderId.get(oid) || order.payments || [];

    if (orderPayments.length === 0) {
      ordersWithoutPayments.push({
        orderId: oid,
        orderNumber: orderNum,
        orderStatus,
        amount: Number(order.total_amount ?? 0),
        currency: normalizeCurrency(order.currency),
        createdAt: order.created_at instanceof Date ? order.created_at.toISOString() : order.created_at,
      });
      continue;
    }

    const hasPaidPayment = orderPayments.some((p) => isPaidPaymentStatus(p.status));
    if (hasPaidPayment && orderStatus !== 'paid' && orderStatus !== 'refunded') {
      statusMismatches.push({
        kind: 'paid_payment_unpaid_order',
        orderId: oid,
        orderNumber: orderNum,
        orderStatus,
        paymentStatus: 'PAID',
        detail: `Payment is PAID but order status is "${orderStatus}"`,
      });
    } else if (!hasPaidPayment && orderStatus === 'paid') {
      statusMismatches.push({
        kind: 'paid_order_without_paid_payment',
        orderId: oid,
        orderNumber: orderNum,
        orderStatus,
        paymentStatus: getPaymentStatusMeta(orderPayments[0]?.status).code,
        detail: 'Order is marked paid but has no PAID payment record',
      });
    }

    for (const p of orderPayments) {
      const pAmt = round2(Number(p.amount ?? 0));
      const oAmt = round2(Number(order.total_amount ?? 0));
      const pCur = normalizeCurrency(p.currency);
      const oCur = normalizeCurrency(order.currency);
      if (pAmt !== oAmt || pCur !== oCur) {
        amountCurrencyMismatches.push({
          paymentId: p.id,
          orderId: oid,
          orderNumber: orderNum,
          paymentAmount: pAmt,
          paymentCurrency: pCur,
          orderAmount: oAmt,
          orderCurrency: oCur,
        });
      }

      if (String(p.status || '').toLowerCase() === 'pending') {
        const createdMs = new Date(p.created_at || p.createdAt).getTime();
        if (Number.isFinite(createdMs) && nowMs - createdMs > TWENTY_FOUR_HOURS_MS) {
          stalePendingPayments.push({
            paymentId: p.id,
            orderId: oid,
            orderNumber: orderNum,
            amount: pAmt,
            currency: pCur,
            ageHours: Math.floor((nowMs - createdMs) / 3600000),
            createdAt: p.created_at instanceof Date ? p.created_at.toISOString() : p.created_at,
          });
        }
      }
    }
  }

  // Rejected signatures & rejected webhook events: counts & timestamps ONLY (no secrets)
  const invalidSignatureEvents = [
    ...(securityEvents || []).map((e) => ({
      source: e.source || 'notification',
      reason: e.reason || 'invalid_signature',
      receivedAt: e.received_at instanceof Date ? e.received_at.toISOString() : e.received_at,
    })),
    ...(rejectedEvents || [])
      .filter((e) => String(e.event_key || '').startsWith('rejected:'))
      .map((e) => ({
        source: e.source || 'notification',
        reason: e.payload?._reason || 'rejected_event',
        receivedAt: e.received_at instanceof Date ? e.received_at.toISOString() : e.received_at,
      })),
  ].sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());

  const totalAlerts =
    statusMismatches.length +
    amountCurrencyMismatches.length +
    stalePendingPayments.length +
    ordersWithoutPayments.length +
    invalidSignatureEvents.length;

  return {
    totalAlerts,
    statusMismatches,
    amountCurrencyMismatches,
    stalePendingPayments,
    ordersWithoutPayments,
    rejectedNotifications: {
      count: invalidSignatureEvents.length,
      recentTimestamps: invalidSignatureEvents.slice(0, 10),
    },
  };
}

function escapeCsvCell(val) {
  let s = String(val ?? '');
  // Prevent CSV formula injection in spreadsheet apps
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function toSafeCsv(headers, rows) {
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
