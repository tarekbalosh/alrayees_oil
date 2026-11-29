import test from 'node:test';
import assert from 'node:assert/strict';
import { STORE_CURRENCY, formatCurrency, groupAmountsByCurrency } from '../config/currency.js';
import {
  computeOverviewMetrics,
  computePaymentsSummary,
  detectReconciliationAlerts,
  isTestOrDemoOrder,
  redactSensitivePayload,
  resolveDateRange,
  toSafeCsv,
} from '../lib/adminAnalytics.js';

const SAMPLE_PRODUCTS = [
  { slug: 'palm-oil', name: 'Palm Oil', category: 'vegetable-oils', unit: 'L', isActive: true, stockStatus: 'in_stock', stockQty: 120, lowStockThresholdRaw: 30 },
  { slug: 'rice', name: 'Rice', category: 'grains-foodstuffs', unit: 'MT', isActive: true, stockStatus: 'low', stockQty: 10, lowStockThresholdRaw: 25 },
  { slug: 'salt', name: 'Salt', category: 'grains-foodstuffs', unit: 'MT', isActive: true, stockStatus: 'out', stockQty: 0, lowStockThresholdRaw: 25 },
];

const CATEGORIES = [
  { id: 'vegetable-oils', label: 'Vegetable Oils' },
  { id: 'grains-foodstuffs', label: 'Grains & Foodstuffs' },
];

test('currency configuration is centralized on MYR and formats each currency accurately without conversion', () => {
  assert.equal(STORE_CURRENCY, 'MYR');
  assert.equal(formatCurrency(1234.5, 'MYR'), 'RM 1,234.50');
  assert.equal(formatCurrency(1234.5, 'USD'), '$1,234.50');
  assert.equal(formatCurrency(0, 'MYR'), 'RM 0.00');

  const grouped = groupAmountsByCurrency([
    { amount: 1000, currency: 'MYR' },
    { amount: 500, currency: 'USD' },
    { amount: 250.5, currency: 'MYR' },
  ]);
  assert.equal(grouped.length, 2);
  assert.deepEqual(grouped[0], { currency: 'MYR', total: 1250.5, count: 2, avg: 625.25 });
  assert.deepEqual(grouped[1], { currency: 'USD', total: 500, count: 1, avg: 500 });
});

test('Overview revenue counts ONLY PAID (payments.status=success) production orders and excludes demo/sandbox by default', () => {
  const orders = [
    // Production PAID order (MYR) -> COUNTS
    {
      id: 'o1',
      order_number: 'AR-20261129-PROD01',
      env: 'production',
      currency: 'MYR',
      total_amount: 1000,
      status: 'paid',
      ship_country: 'MY',
      items: [{ product_slug: 'palm-oil', line_total: 1000 }],
      payments: [{ id: 'p1', status: 'success', amount: 1000, currency: 'MYR' }],
    },
    // Production PAID order (USD) -> COUNTS separately from MYR
    {
      id: 'o2',
      order_number: 'AR-20261129-PROD02',
      env: 'production',
      currency: 'USD',
      total_amount: 400,
      status: 'paid',
      ship_country: 'AE',
      items: [{ product_slug: 'rice', line_total: 400 }],
      payments: [{ id: 'p2', status: 'success', amount: 400, currency: 'USD' }],
    },
    // Production PENDING order -> MUST NOT count toward revenue
    {
      id: 'o3',
      order_number: 'AR-20261129-PROD03',
      env: 'production',
      currency: 'MYR',
      total_amount: 9999,
      status: 'pending',
      ship_country: 'MY',
      items: [{ product_slug: 'palm-oil', line_total: 9999 }],
      payments: [{ id: 'p3', status: 'pending', amount: 9999, currency: 'MYR' }],
    },
    // Production FAILED order -> MUST NOT count toward revenue
    {
      id: 'o4',
      order_number: 'AR-20261129-PROD04',
      env: 'production',
      currency: 'MYR',
      total_amount: 5555,
      status: 'failed',
      ship_country: 'SG',
      items: [{ product_slug: 'rice', line_total: 5555 }],
      payments: [{ id: 'p4', status: 'failed', amount: 5555, currency: 'MYR' }],
    },
    // Sandbox PAID order -> EXCLUDED by default, INCLUDED when includeTest=true
    {
      id: 'o5',
      order_number: 'AR-20261129-SBX001',
      env: 'sandbox',
      currency: 'MYR',
      total_amount: 777,
      status: 'paid',
      ship_country: 'MY',
      items: [{ product_slug: 'palm-oil', line_total: 777 }],
      payments: [{ id: 'p5', status: 'success', amount: 777, currency: 'MYR' }],
    },
    // DEMO- prefixed order even if env says production -> EXCLUDED by default
    {
      id: 'o6',
      order_number: 'DEMO-20261129-ABC123',
      env: 'production',
      currency: 'MYR',
      total_amount: 888,
      status: 'paid',
      ship_country: 'MY',
      items: [{ product_slug: 'palm-oil', line_total: 888 }],
      payments: [{ id: 'p6', status: 'success', amount: 888, currency: 'MYR' }],
    },
  ];

  assert.equal(isTestOrDemoOrder(orders[4]), true);
  assert.equal(isTestOrDemoOrder(orders[5]), true);
  assert.equal(isTestOrDemoOrder(orders[0]), false);

  // Default: includeTest = false
  const prodOnly = computeOverviewMetrics({
    orders,
    products: SAMPLE_PRODUCTS,
    categories: CATEGORIES,
    includeTest: false,
  });

  assert.equal(prodOnly.excludedTestCount, 2);
  assert.equal(prodOnly.hasTestDataIncluded, false);
  assert.equal(prodOnly.totalOrders, 4);
  assert.equal(prodOnly.paidOrdersCount, 2);
  assert.equal(prodOnly.pendingOrders, 1);
  // Separate MYR and USD totals — never mixed!
  assert.deepEqual(prodOnly.revenueByCurrency, [
    { currency: 'MYR', total: 1000, count: 1, avg: 1000 },
    { currency: 'USD', total: 400, count: 1, avg: 400 },
  ]);

  // Verify Orders by Status counts & percentages sum accurately
  const sumCounts = prodOnly.statusBreakdown.reduce((s, r) => s + r.count, 0);
  const sumPct = prodOnly.statusBreakdown.reduce((s, r) => s + r.pct, 0);
  assert.equal(sumCounts, 4);
  assert.equal(sumPct, 100);
  assert.equal(prodOnly.statusBreakdown.find((s) => s.id === 'paid').count, 2);
  assert.equal(prodOnly.statusBreakdown.find((s) => s.id === 'paid').pct, 50);

  // With includeTest = true
  const withTest = computeOverviewMetrics({
    orders,
    products: SAMPLE_PRODUCTS,
    categories: CATEGORIES,
    includeTest: true,
  });
  assert.equal(withTest.hasTestDataIncluded, true);
  assert.equal(withTest.totalOrders, 6);
  assert.equal(withTest.paidOrdersCount, 4);
  assert.deepEqual(withTest.revenueByCurrency, [
    { currency: 'MYR', total: 2665, count: 3, avg: 888.33 },
    { currency: 'USD', total: 400, count: 1, avg: 400 },
  ]);
});

test('redactSensitivePayload removes all skey, secret, verify_key, password, and token fields deeply', () => {
  const raw = {
    tranID: 'TXN999',
    status: '00',
    amount: '100.00',
    currency: 'MYR',
    skey: 'super-secret-skey-hash',
    secret_key: 'top-secret',
    verify_key: 'verify-secret',
    nested: {
      channel: 'FPX',
      api_key: 'should-vanish',
      password: 'plain-password',
      authToken: 'jwt-value',
    },
  };

  const cleaned = redactSensitivePayload(raw);
  const serialized = JSON.stringify(cleaned);
  assert.equal(cleaned.tranID, 'TXN999');
  assert.equal(cleaned.nested.channel, 'FPX');
  assert.equal(cleaned.skey, undefined);
  assert.equal(cleaned.secret_key, undefined);
  assert.equal(cleaned.verify_key, undefined);
  assert.equal(cleaned.nested.api_key, undefined);
  assert.equal(cleaned.nested.password, undefined);
  assert.equal(cleaned.nested.authToken, undefined);
  assert.ok(!serialized.includes('super-secret'));
  assert.ok(!serialized.includes('plain-password'));
});

test('detectReconciliationAlerts detects all 5 integrity conditions without modifying records', () => {
  const now = new Date('2026-11-29T12:00:00Z');
  const orders = [
    // 1. PAID payment on pending order + amount mismatch
    {
      id: 'o1',
      order_number: 'AR-MISMATCH-1',
      status: 'pending',
      total_amount: 500,
      currency: 'MYR',
      created_at: new Date('2026-11-29T10:00:00Z'),
    },
    // 2. Pending payment older than 24h
    {
      id: 'o2',
      order_number: 'AR-STALE-2',
      status: 'pending',
      total_amount: 200,
      currency: 'MYR',
      created_at: new Date('2026-11-27T08:00:00Z'),
    },
    // 3. Order without any payment
    {
      id: 'o3',
      order_number: 'AR-NOPAY-3',
      status: 'pending',
      total_amount: 300,
      currency: 'MYR',
      created_at: new Date('2026-11-29T09:00:00Z'),
    },
  ];

  const payments = [
    { id: 'p1', order_id: 'o1', status: 'success', amount: 450, currency: 'MYR', created_at: new Date('2026-11-29T10:01:00Z') },
    { id: 'p2', order_id: 'o2', status: 'pending', amount: 200, currency: 'MYR', created_at: new Date('2026-11-27T08:01:00Z') },
  ];

  const securityEvents = [
    { id: 's1', source: 'notification', reason: 'invalid_signature', received_at: new Date('2026-11-29T11:00:00Z') },
  ];

  const alerts = detectReconciliationAlerts({ orders, payments, securityEvents, now });
  assert.equal(alerts.statusMismatches.length, 1);
  assert.equal(alerts.amountCurrencyMismatches.length, 1);
  assert.equal(alerts.stalePendingPayments.length, 1);
  assert.equal(alerts.ordersWithoutPayments.length, 1);
  assert.equal(alerts.rejectedNotifications.count, 1);
  assert.equal(alerts.totalAlerts, 5);
});

test('computePaymentsSummary separates currencies and computes real success rate', () => {
  const summary = computePaymentsSummary([
    { status: 'success', amount: 100, currency: 'MYR' },
    { status: 'success', amount: 50, currency: 'USD' },
    { status: 'failed', amount: 200, currency: 'MYR' },
    { status: 'pending', amount: 300, currency: 'MYR' },
  ]);
  assert.equal(summary.paidCount, 2);
  assert.equal(summary.pendingCount, 1);
  assert.equal(summary.failedCancelledCount, 1);
  // 2 paid out of 3 resolved (2 paid + 1 failed) = 66.67%
  assert.equal(summary.successRate, 66.67);
  assert.equal(summary.paidByCurrency.length, 2);

  const empty = computePaymentsSummary([]);
  assert.equal(empty.successRate, null);
});

test('resolveDateRange and toSafeCsv work accurately and neutralize CSV formulas', () => {
  const r = resolveDateRange({ preset: '7d', now: new Date('2026-11-29T10:00:00Z') });
  assert.equal(r.preset, '7d');
  assert.equal(r.fromIso, '2026-11-23T00:00:00.000Z');
  assert.equal(r.toIso, '2026-11-29T23:59:59.999Z');

  const csv = toSafeCsv(['Name', 'Note'], [['=CMD()', 'Hello, "world"']]);
  assert.ok(csv.includes("'=CMD()"));
  assert.ok(csv.includes('"Hello, ""world"""'));
});
