#!/usr/bin/env node
/**
 * Dev-only Fiuu Payment Flow Simulator (`npm run payments:simulate`).
 *
 * Security & Environment Rules:
 * - Refuses to run when NODE_ENV=production or FIUU_ENV=production.
 * - Never bypasses signature verification: every webhook is signed with local
 *   FIUU_SECRET_KEY using the official Fiuu skey formula and POSTed to the real
 *   /api/fiuu/notification route handler.
 * - Runs against the configured branch/dev PostgreSQL database (DATABASE_URL).
 */

import assert from 'node:assert/strict';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import { getFiuuConfig } from '../lib/fiuu/config.js';
import { computeSkey, computeVcode, formatAmount } from '../lib/fiuu/crypto.js';
import { ADMIN_COOKIE_NAME, signAdminSession } from '../lib/adminSession.js';
import { getActiveSessionVersion } from '../lib/adminCredentials.js';

function assertDevEnvironment() {
  const nodeEnv = String(process.env.NODE_ENV || '').trim().toLowerCase();
  const fiuuEnv = String(process.env.FIUU_ENV || '').trim().toLowerCase();

  if (nodeEnv === 'production') {
    console.error('REFUSED: payments:simulate cannot run when NODE_ENV=production.');
    process.exit(1);
  }
  if (fiuuEnv === 'production') {
    console.error('REFUSED: payments:simulate cannot run when FIUU_ENV=production.');
    process.exit(1);
  }
  if (!String(process.env.DATABASE_URL || '').trim()) {
    console.error('REFUSED: DATABASE_URL is not set. Point .env.local to your dev/branch PostgreSQL database.');
    process.exit(1);
  }
}

function maskSecret(val, keepStart = 3, keepEnd = 3) {
  const s = String(val || '');
  if (!s) return '(empty)';
  if (s.length <= keepStart + keepEnd) return '***';
  return `${s.slice(0, keepStart)}***${s.slice(-keepEnd)} (len=${s.length})`;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 3199;
      srv.close(() => resolve(port));
    });
  });
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function isServerReady(baseUrl) {
  try {
    const res = await fetchWithTimeout(`${baseUrl}/api/fiuu/status`, { cache: 'no-store' }, 5000);
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForServer(baseUrl, timeoutMs = 45000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await isServerReady(baseUrl)) return;
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for local Next.js server at ${baseUrl}`);
}

async function startLocalDevServer() {
  if (process.env.SIMULATE_BASE_URL) {
    const url = process.env.SIMULATE_BASE_URL.replace(/\/+$/, '');
    await waitForServer(url, 10000);
    return { baseUrl: url, stop: async () => {} };
  }

  // Reuse already-running local dev server if present (Next.js locks .next/dev to one instance)
  for (const candidate of ['http://127.0.0.1:3000', 'http://localhost:3000']) {
    if (await isServerReady(candidate)) {
      return { baseUrl: candidate, stop: async () => {} };
    }
  }

  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const logs = [];

  const child = spawn('npx', ['next', 'dev', '-p', String(port), '-H', '127.0.0.1'], {
    env: { ...process.env, NODE_ENV: 'development' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (d) => logs.push(d.toString()));
  child.stderr.on('data', (d) => logs.push(d.toString()));

  try {
    await waitForServer(baseUrl, 45000);
  } catch (err) {
    child.kill('SIGTERM');
    console.error('Local server failed to start. Recent logs:\n', logs.slice(-20).join(''));
    throw err;
  }

  return {
    baseUrl,
    stop: async () => {
      if (!child.killed) {
        child.kill('SIGTERM');
        await new Promise((r) => setTimeout(r, 500));
        if (!child.killed) child.kill('SIGKILL');
      }
    },
  };
}

async function buildAdminCookie() {
  if (!String(process.env.ADMIN_SESSION_SECRET || '').trim()) {
    return null;
  }
  const sv = await getActiveSessionVersion();
  const token = await signAdminSession({ sessionVersion: sv ?? 1 });
  return `${ADMIN_COOKIE_NAME}=${token}`;
}

async function fetchAdminPayment(baseUrl, adminCookie, orderNumber) {
  if (!adminCookie) {
    return { skipped: true, reason: 'ADMIN_SESSION_SECRET not configured' };
  }
  const res = await fetchWithTimeout(
    `${baseUrl}/api/admin/payments?env=sandbox&range=30d&q=${encodeURIComponent(orderNumber)}`,
    {
      headers: { cookie: adminCookie },
      cache: 'no-store',
    },
  );
  assert.equal(res.status, 200, `Admin payments API returned ${res.status}`);
  const data = await res.json();
  assert.equal(data.ok, true, 'Admin payments API ok=true');
  const match = (data.items || []).find((it) => it.orderNumber === orderNumber);
  return { skipped: false, item: match || null };
}

async function postNotification(baseUrl, payload) {
  const formBody = new URLSearchParams();
  for (const [k, v] of Object.entries(payload)) {
    if (v !== undefined && v !== null) formBody.set(k, String(v));
  }
  const res = await fetchWithTimeout(`${baseUrl}/api/fiuu/notification`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: formBody.toString(),
  });
  const text = await res.text();
  return { status: res.status, text };
}

function buildFiuuNotification({
  cfg,
  orderNumber,
  amount,
  currency = 'MYR',
  statusCode,
  tranID,
  appcode = '',
  channel = 'FPX_MB2U',
  errorCode = '',
  errorDesc = '',
  paydate = '2026-11-30 14:30:00',
}) {
  const payload = {
    tranID,
    orderid: orderNumber,
    status: statusCode,
    domain: cfg.merchantId,
    amount,
    currency,
    appcode,
    paydate,
    channel,
    error_code: errorCode,
    error_desc: errorDesc,
  };
  payload.skey = computeSkey({
    tranID: payload.tranID,
    orderid: payload.orderid,
    status: payload.status,
    domain: payload.domain,
    amount: payload.amount,
    currency: payload.currency,
    appcode: payload.appcode,
    paydate: payload.paydate,
    secretKey: cfg.secretKey,
  });
  return payload;
}

async function createPendingOrder(baseUrl, productItem) {
  const res = await fetchWithTimeout(`${baseUrl}/api/fiuu/checkout`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      customer: {
        fullName: 'Fiuu Simulator Test',
        company: 'Al Rayees QA',
        email: 'sim-test@alrayees-local.test',
        phone: '+60123456789',
        address: 'Lot 12, Jalan Pelabuhan, Port Klang',
        city: 'Klang',
        postalCode: '42000',
        notes: 'Local payment simulation',
      },
      country: 'MY',
      items: [productItem],
      accepted_terms: true,
    }),
  });
  const data = await res.json();
  assert.equal(res.status, 200, `Checkout API failed: ${JSON.stringify(data)}`);
  assert.equal(data.ok, true);
  assert.ok(data.orderId, 'Missing orderId from checkout');
  return data;
}

async function verifyConfirmationAndOrderApi(baseUrl, orderNumber, expectedStatus, { cancelled = false } = {}) {
  const apiRes = await fetchWithTimeout(`${baseUrl}/api/orders/${encodeURIComponent(orderNumber)}`, { cache: 'no-store' });
  assert.equal(apiRes.status, 200, `/api/orders/${orderNumber} returned ${apiRes.status}`);
  const apiData = await apiRes.json();
  assert.equal(apiData.ok, true);
  assert.equal(apiData.order.paymentStatus, expectedStatus, `Expected /api/orders status=${expectedStatus}`);

  // ConfirmationClient clears cart ONLY when data.order.paymentStatus === 'paid'
  const shouldClearCart = apiData.order.paymentStatus === 'paid';

  const pageUrl = `${baseUrl}/order-confirmation?order=${encodeURIComponent(orderNumber)}${cancelled ? '&cancelled=1' : ''}`;
  const pageRes = await fetchWithTimeout(pageUrl, { cache: 'no-store' });
  assert.equal(pageRes.status, 200, `Confirmation page returned ${pageRes.status}`);

  return { paymentStatus: apiData.order.paymentStatus, shouldClearCart };
}

async function inspectDbOrder(prisma, orderNumber) {
  const order = await prisma.order.findUnique({
    where: { order_number: orderNumber },
    include: {
      payments: { orderBy: { created_at: 'desc' } },
      payment_events: { orderBy: { received_at: 'asc' } },
    },
  });
  return order;
}

function inspectOutgoingFields(cfg, checkoutData) {
  const f = checkoutData.fields || {};
  const masked = {
    ...f,
    merchant_id: maskSecret(f.merchant_id, 3, 2),
    vcode: maskSecret(f.vcode, 6, 4),
  };

  console.log('\n=== P03 Diagnostic: Outgoing Fiuu HPP Request Fields (masked) ===');
  console.log('paymentUrl:', checkoutData.paymentUrl.replace(cfg.merchantId, maskSecret(cfg.merchantId, 3, 2)));
  console.log('FIUU_EXTENDED_VCODE:', cfg.extendedVcode);
  console.log('fields:', JSON.stringify(masked, null, 2));

  const amountValid = /^\d+\.\d{2}$/.test(String(f.amount || ''));
  const orderIdLen = String(f.orderid || '').length;
  const expectedVcode = computeVcode({
    amount: f.amount,
    merchantId: cfg.merchantId,
    orderId: f.orderid,
    verifyKey: cfg.verifyKey,
    currency: f.currency,
    extended: cfg.extendedVcode,
  });

  console.log('Checks:');
  console.log(`  - amount format (2 decimals): ${amountValid ? 'OK' : 'INVALID'} (${f.amount})`);
  console.log(`  - currency: ${f.currency}`);
  console.log(`  - orderid: ${f.orderid} (len=${orderIdLen}, max 32)`);
  console.log(`  - bill_name: ${Boolean(f.bill_name)}, bill_email: ${Boolean(f.bill_email)}, bill_mobile: ${Boolean(f.bill_mobile)}, bill_desc: ${Boolean(f.bill_desc)}, country: ${f.country}`);
  console.log(`  - vcode matches local formula (extended=${cfg.extendedVcode}): ${f.vcode === expectedVcode}`);
}

async function main() {
  assertDevEnvironment();

  const cfg = getFiuuConfig();
  const dbUrl = new URL(process.env.DATABASE_URL);
  console.log('=== Fiuu Local Payment Simulation (Dev/Branch DB) ===');
  console.log(`DB Host: ${dbUrl.hostname} | DB Name: ${dbUrl.pathname.replace(/^\//, '')}`);
  console.log(`FIUU_ENV: ${cfg.env} | FIUU_EXTENDED_VCODE: ${cfg.extendedVcode}`);

  const prisma = new PrismaClient();
  const server = await startLocalDevServer();
  console.log(`Local server ready at ${server.baseUrl}`);

  const results = [];
  let printedP03 = false;

  try {
    const product = await prisma.product.findFirst({
      where: { is_active: true, stock_status: { not: 'out' } },
      orderBy: { sort_order: 'asc' },
    });
    assert.ok(product, 'No active in-stock product found in DB to create simulation order.');

    const productItem = product.unit_type === 'liter_container'
      ? {
          slug: product.slug,
          size: Number(product.container_sizes_l?.[0] || 18),
          qty: Math.max(1, Math.ceil(Number(product.min_order_qty || 1))),
        }
      : {
          slug: product.slug,
          qtyKg: Math.max(1000, Math.ceil(Number(product.min_order_qty || 1) * 1000)),
        };

    const adminCookie = await buildAdminCookie();

    // Helper to create order + verify initial pending state
    async function setupOrder(label) {
      const checkout = await createPendingOrder(server.baseUrl, productItem);
      if (!printedP03) {
        inspectOutgoingFields(cfg, checkout);
        printedP03 = true;
      }
      const dbInit = await inspectDbOrder(prisma, checkout.orderId);
      assert.equal(dbInit.status, 'pending', `${label}: initial order status must be pending`);
      assert.equal(dbInit.payments[0]?.status, 'pending', `${label}: initial payment status must be pending`);
      assert.equal(dbInit.payment_events.length, 0, `${label}: initial payment_events must be empty`);
      return { orderId: checkout.orderId, amount: checkout.fields.amount, currency: checkout.fields.currency };
    }

    // 1. Paid
    {
      const { orderId, amount, currency } = await setupOrder('1. paid');
      const tranID = `SIM_PAID_${Date.now()}`;
      const payload = buildFiuuNotification({ cfg, orderNumber: orderId, amount, currency, statusCode: '00', tranID, appcode: 'SIM001' });
      const res = await postNotification(server.baseUrl, payload);
      assert.equal(res.status, 200);
      assert.equal(res.text, 'CBTOKEN:MPSTATOK');

      const db = await inspectDbOrder(prisma, orderId);
      assert.equal(db.status, 'paid');
      assert.ok(db.paid_at, 'paid_at must be set');
      assert.equal(db.payments[0].status, 'success');
      assert.equal(db.payment_events.length, 1);

      const ret = await fetchWithTimeout(`${server.baseUrl}/api/fiuu/return?order=${encodeURIComponent(orderId)}`, { redirect: 'manual' });
      assert.equal(ret.status, 303);

      const conf = await verifyConfirmationAndOrderApi(server.baseUrl, orderId, 'paid');
      assert.equal(conf.shouldClearCart, true, 'Cart should clear after paid');

      const admin = await fetchAdminPayment(server.baseUrl, adminCookie, orderId);
      if (!admin.skipped) {
        assert.equal(admin.item?.status, 'PAID');
      }
      results.push({ scenario: '1. paid', orderId, orderStatus: db.status, paymentStatus: db.payments[0].status, events: db.payment_events.length, cartCleared: conf.shouldClearCart, adminStatus: admin.item?.status || 'skipped' });
      console.log(`✔ Scenario 1 (paid): ${orderId}`);
    }

    // 2. Failed
    {
      const { orderId, amount, currency } = await setupOrder('2. failed');
      const tranID = `SIM_FAIL_${Date.now()}`;
      const payload = buildFiuuNotification({ cfg, orderNumber: orderId, amount, currency, statusCode: '11', tranID, errorCode: 'E01', errorDesc: 'Declined by issuer' });
      const res = await postNotification(server.baseUrl, payload);
      assert.equal(res.status, 200);
      assert.equal(res.text, 'CBTOKEN:MPSTATOK');

      const db = await inspectDbOrder(prisma, orderId);
      assert.equal(db.status, 'failed');
      assert.equal(db.paid_at, null);
      assert.equal(db.payments[0].status, 'failed');
      assert.equal(db.payment_events.length, 1);

      const conf = await verifyConfirmationAndOrderApi(server.baseUrl, orderId, 'failed');
      assert.equal(conf.shouldClearCart, false, 'Cart must NOT clear on failed');

      const admin = await fetchAdminPayment(server.baseUrl, adminCookie, orderId);
      if (!admin.skipped) {
        assert.equal(admin.item?.status, 'FAILED');
      }
      results.push({ scenario: '2. failed', orderId, orderStatus: db.status, paymentStatus: db.payments[0].status, events: db.payment_events.length, cartCleared: conf.shouldClearCart, adminStatus: admin.item?.status || 'skipped' });
      console.log(`✔ Scenario 2 (failed): ${orderId}`);
    }

    // 3. Cancelled
    {
      const { orderId, amount, currency } = await setupOrder('3. cancelled');
      // Customer hits cancelurl while order is still pending
      const preConf = await verifyConfirmationAndOrderApi(server.baseUrl, orderId, 'pending', { cancelled: true });
      assert.equal(preConf.shouldClearCart, false, 'Cart must NOT clear on cancelurl');

      // Fiuu sends status=11 cancellation notification
      const tranID = `SIM_CANCEL_${Date.now()}`;
      const payload = buildFiuuNotification({ cfg, orderNumber: orderId, amount, currency, statusCode: '11', tranID, errorCode: 'C01', errorDesc: 'Cancelled by customer' });
      const res = await postNotification(server.baseUrl, payload);
      assert.equal(res.status, 200);
      assert.equal(res.text, 'CBTOKEN:MPSTATOK');

      const db = await inspectDbOrder(prisma, orderId);
      assert.equal(db.status, 'failed');
      assert.equal(db.payments[0].status, 'failed');
      assert.equal(db.payment_events.length, 1);

      const postConf = await verifyConfirmationAndOrderApi(server.baseUrl, orderId, 'failed', { cancelled: true });
      assert.equal(postConf.shouldClearCart, false);

      const admin = await fetchAdminPayment(server.baseUrl, adminCookie, orderId);
      if (!admin.skipped) {
        assert.equal(admin.item?.status, 'FAILED');
      }
      results.push({ scenario: '3. cancelled', orderId, orderStatus: db.status, paymentStatus: db.payments[0].status, events: db.payment_events.length, cartCleared: postConf.shouldClearCart, adminStatus: admin.item?.status || 'skipped' });
      console.log(`✔ Scenario 3 (cancelled): ${orderId}`);
    }

    // 4. Duplicate notification (idempotency)
    {
      const { orderId, amount, currency } = await setupOrder('4. duplicate');
      const tranID = `SIM_DUP_${Date.now()}`;
      const payload = buildFiuuNotification({ cfg, orderNumber: orderId, amount, currency, statusCode: '00', tranID, appcode: 'SIMDUP' });

      const r1 = await postNotification(server.baseUrl, payload);
      const r2 = await postNotification(server.baseUrl, payload);
      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.equal(r2.text, 'CBTOKEN:MPSTATOK');

      const db = await inspectDbOrder(prisma, orderId);
      assert.equal(db.status, 'paid');
      assert.equal(db.payments[0].status, 'success');
      assert.equal(db.payment_events.length, 1, 'Duplicate notification must NOT insert a second payment_event');

      const conf = await verifyConfirmationAndOrderApi(server.baseUrl, orderId, 'paid');
      assert.equal(conf.shouldClearCart, true);

      const admin = await fetchAdminPayment(server.baseUrl, adminCookie, orderId);
      if (!admin.skipped) {
        assert.equal(admin.item?.status, 'PAID');
      }
      results.push({ scenario: '4. duplicate', orderId, orderStatus: db.status, paymentStatus: db.payments[0].status, events: db.payment_events.length, cartCleared: conf.shouldClearCart, adminStatus: admin.item?.status || 'skipped' });
      console.log(`✔ Scenario 4 (duplicate): ${orderId}`);
    }

    // 5. Pending then Paid
    {
      const { orderId, amount, currency } = await setupOrder('5. pending->paid');
      const tranID = `SIM_P2P_${Date.now()}`;

      const pPayload = buildFiuuNotification({ cfg, orderNumber: orderId, amount, currency, statusCode: '22', tranID, channel: '7Eleven' });
      const rPending = await postNotification(server.baseUrl, pPayload);
      assert.equal(rPending.status, 200);

      const dbMid = await inspectDbOrder(prisma, orderId);
      assert.equal(dbMid.status, 'pending');
      assert.equal(dbMid.payments[0].status, 'pending');
      assert.equal(dbMid.payment_events.length, 1);

      const confMid = await verifyConfirmationAndOrderApi(server.baseUrl, orderId, 'pending');
      assert.equal(confMid.shouldClearCart, false, 'Cart must NOT clear while pending');

      const paidPayload = buildFiuuNotification({ cfg, orderNumber: orderId, amount, currency, statusCode: '00', tranID, appcode: 'SIMP2P', channel: '7Eleven' });
      const rPaid = await postNotification(server.baseUrl, paidPayload);
      assert.equal(rPaid.status, 200);

      const dbEnd = await inspectDbOrder(prisma, orderId);
      assert.equal(dbEnd.status, 'paid');
      assert.equal(dbEnd.payments[0].status, 'success');
      assert.equal(dbEnd.payment_events.length, 2);

      const confEnd = await verifyConfirmationAndOrderApi(server.baseUrl, orderId, 'paid');
      assert.equal(confEnd.shouldClearCart, true, 'Cart should clear once paid');

      const admin = await fetchAdminPayment(server.baseUrl, adminCookie, orderId);
      if (!admin.skipped) {
        assert.equal(admin.item?.status, 'PAID');
      }
      results.push({ scenario: '5. pending->paid', orderId, orderStatus: dbEnd.status, paymentStatus: dbEnd.payments[0].status, events: dbEnd.payment_events.length, cartCleared: confEnd.shouldClearCart, adminStatus: admin.item?.status || 'skipped' });
      console.log(`✔ Scenario 5 (pending->paid): ${orderId}`);
    }

    // 6. Wrong signature (rejected 401)
    {
      const { orderId, amount, currency } = await setupOrder('6. invalid_skey');
      const tranID = `SIM_BADSIG_${Date.now()}`;
      const payload = buildFiuuNotification({ cfg, orderNumber: orderId, amount, currency, statusCode: '00', tranID });
      payload.skey = '0'.repeat(32);

      const res = await postNotification(server.baseUrl, payload);
      assert.equal(res.status, 401, 'Invalid signature must be rejected with 401');
      assert.equal(res.text, 'INVALID');

      const db = await inspectDbOrder(prisma, orderId);
      assert.equal(db.status, 'pending');
      assert.equal(db.payments[0].status, 'pending');
      assert.equal(db.payment_events.length, 0);

      const secEvent = await prisma.paymentSecurityEvent.findFirst({
        where: { order_number_hint: orderId, reason: 'invalid_signature' },
      });
      assert.ok(secEvent, 'Expected invalid_signature record in payment_security_events');

      const conf = await verifyConfirmationAndOrderApi(server.baseUrl, orderId, 'pending');
      assert.equal(conf.shouldClearCart, false);

      const admin = await fetchAdminPayment(server.baseUrl, adminCookie, orderId);
      if (!admin.skipped) {
        assert.equal(admin.item?.status, 'PENDING');
      }
      results.push({ scenario: '6. invalid_skey (rejected 401)', orderId, orderStatus: db.status, paymentStatus: db.payments[0].status, events: db.payment_events.length, cartCleared: conf.shouldClearCart, adminStatus: admin.item?.status || 'skipped' });
      console.log(`✔ Scenario 6 (invalid_skey): ${orderId}`);
    }

    // 7. Mismatched amount or currency (rejected 400)
    {
      const { orderId, amount, currency } = await setupOrder('7. mismatch');
      const badAmtPayload = buildFiuuNotification({
        cfg,
        orderNumber: orderId,
        amount: formatAmount(1),
        currency,
        statusCode: '00',
        tranID: `SIM_BADAMT_${Date.now()}`,
      });
      const rAmt = await postNotification(server.baseUrl, badAmtPayload);
      assert.equal(rAmt.status, 400, 'Amount mismatch must be rejected with 400');
      assert.equal(rAmt.text, 'INVALID');

      const badCurPayload = buildFiuuNotification({
        cfg,
        orderNumber: orderId,
        amount,
        currency: 'USD',
        statusCode: '00',
        tranID: `SIM_BADCUR_${Date.now()}`,
      });
      const rCur = await postNotification(server.baseUrl, badCurPayload);
      assert.equal(rCur.status, 400, 'Currency mismatch must be rejected with 400');
      assert.equal(rCur.text, 'INVALID');

      const db = await inspectDbOrder(prisma, orderId);
      assert.equal(db.status, 'pending');
      assert.equal(db.payments[0].status, 'pending');
      assert.equal(db.payment_events.length, 2, 'Expected 2 rejected audit events');
      assert.ok(db.payment_events.every((e) => e.event_key.startsWith('rejected:mismatch:')));

      const conf = await verifyConfirmationAndOrderApi(server.baseUrl, orderId, 'pending');
      assert.equal(conf.shouldClearCart, false);

      const admin = await fetchAdminPayment(server.baseUrl, adminCookie, orderId);
      if (!admin.skipped) {
        assert.equal(admin.item?.status, 'PENDING');
      }
      results.push({ scenario: '7. amt/cur mismatch (rejected 400)', orderId, orderStatus: db.status, paymentStatus: db.payments[0].status, events: db.payment_events.length, cartCleared: conf.shouldClearCart, adminStatus: admin.item?.status || 'skipped' });
      console.log(`✔ Scenario 7 (amt/cur mismatch): ${orderId}`);
    }

    console.log('\n=== Simulation Summary ===');
    console.table(results);
    console.log('ALL 7 SCENARIOS PASSED.');
  } finally {
    await server.stop();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('\nSimulation FAILED:', err);
  process.exit(1);
});
