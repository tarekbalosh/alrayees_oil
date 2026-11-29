import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { getFiuuConfig, getFiuuPublicStatus } from '../lib/fiuu/config.js';
import {
  computeVcode,
  computeSkey,
  verifySkey,
  validateFiuuWebhookFields,
  mapFiuuStatus,
  timingSafeHexEqual,
} from '../lib/fiuu/crypto.js';
import { createOrderRepository } from '../lib/orders/repository.js';
import { createFiuuCheckout } from '../lib/fiuu/checkout.js';
import { processFiuuPaymentEvent } from '../lib/fiuu/processPaymentEvent.js';
import { LEGAL_POLICIES_VERSION } from '../config/legal.js';
import { POST as returnPost, GET as returnGet } from '../app/api/fiuu/return/route.js';
import { POST as notificationPost } from '../app/api/fiuu/notification/route.js';
import { POST as callbackPost } from '../app/api/fiuu/callback/route.js';

const TEST_ENV = {
  FIUU_MERCHANT_ID: 'test_merchant_id',
  FIUU_VERIFY_KEY: 'test_verify_key',
  FIUU_SECRET_KEY: 'test_secret_key',
  FIUU_ENV: 'sandbox',
  FIUU_EXTENDED_VCODE: 'true',
};

const MOCK_DB_PRODUCTS = [
  {
    slug: 'soybean-oil', name: 'Soybean Oil', category: 'vegetable-oils', image: '/assets/images/soya_2.jpg',
    unitType: 'liter_container', unit: 'L', price: 1.06, currency: 'MYR',
    packSizes: [2, 5, 16, 18, 20], minOrderQty: 1, minQty: 1, minQtyKg: null,
    isActive: true, stockStatus: 'in_stock',
  },
  {
    slug: 'metal-scrap', name: 'Metal Scrap', category: 'scrap', image: '/assets/images/metal_scrap_placeholder.svg',
    unitType: 'mt', unit: 'MT', price: 730, currency: 'MYR',
    packSizes: [], minOrderQty: 1, minQty: null, minQtyKg: 1000,
    isActive: true, stockStatus: 'in_stock',
  },
];
const mockProductLookup = async (slugs) => MOCK_DB_PRODUCTS.filter((p) => slugs.includes(p.slug));

async function makeTempRepo() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'alrayees-fiuu-'));
  return createOrderRepository({ filePath: path.join(dir, 'orders.json') });
}

test('getFiuuConfig validates env vars without leaking secret values', () => {
  const cfg = getFiuuConfig(TEST_ENV);
  assert.equal(cfg.merchantId, 'test_merchant_id');
  assert.equal(cfg.isSandbox, true);
  assert.equal(cfg.paymentUrl, 'https://sandbox-payment.fiuu.com/RMS/pay/test_merchant_id/');

  const prod = getFiuuConfig({ ...TEST_ENV, FIUU_ENV: 'production' });
  assert.equal(prod.isSandbox, false);
  assert.equal(prod.paymentUrl, 'https://pay.fiuu.com/RMS/pay/test_merchant_id/');

  assert.throws(
    () => getFiuuConfig({ FIUU_MERCHANT_ID: 'm', FIUU_ENV: 'sandbox' }),
    /FIUU_VERIFY_KEY, FIUU_SECRET_KEY/,
  );
  assert.throws(
    () => getFiuuConfig({ ...TEST_ENV, FIUU_ENV: 'staging' }),
    /sandbox.*production/,
  );

  // Public status never exposes keys
  const pub = getFiuuPublicStatus(TEST_ENV);
  assert.deepEqual(pub, { configured: true, sandbox: true });
});

test('vcode & skey formulas match official Fiuu specification with constant-time case-insensitive comparison', () => {
  const vExt = computeVcode({
    amount: 190.8,
    merchantId: 'test_merchant_id',
    orderId: 'SBX-20261125-ABC123',
    verifyKey: 'test_verify_key',
    currency: 'MYR',
    extended: true,
  });
  const vStd = computeVcode({
    amount: 190.8,
    merchantId: 'test_merchant_id',
    orderId: 'SBX-20261125-ABC123',
    verifyKey: 'test_verify_key',
    currency: 'MYR',
    extended: false,
  });
  assert.equal(vExt.length, 32);
  assert.notEqual(vExt, vStd);

  const payload = {
    tranID: '99887766',
    orderid: 'SBX-20261125-ABC123',
    status: '00',
    domain: 'test_merchant_id',
    amount: '190.80',
    currency: 'MYR',
    appcode: 'APP01',
    paydate: '2026-11-25 18:30:00',
  };
  payload.skey = computeSkey({ ...payload, secretKey: 'test_secret_key' });

  // Valid lowercase & uppercase skey
  assert.equal(verifySkey(payload, 'test_secret_key'), true);
  assert.equal(verifySkey({ ...payload, skey: payload.skey.toUpperCase() }, 'test_secret_key'), true);

  // Valid when appcode is empty string (typical on failed/pending channels)
  const noAppcode = { ...payload, appcode: '' };
  noAppcode.skey = computeSkey({ ...noAppcode, secretKey: 'test_secret_key' });
  assert.equal(verifySkey(noAppcode, 'test_secret_key'), true);

  // Tampered or malformed inputs rejected
  assert.equal(verifySkey({ ...payload, amount: '1.00' }, 'test_secret_key'), false);
  assert.equal(verifySkey(payload, 'wrong_secret'), false);
  assert.equal(verifySkey({ ...payload, skey: 'not-a-32-char-md5' }, 'test_secret_key'), false);
  assert.equal(verifySkey({ ...payload, tranID: '' }, 'test_secret_key'), false);
  assert.equal(verifySkey({ ...payload, amount: 190.8 }, 'test_secret_key'), false);
  assert.equal(verifySkey(null, 'test_secret_key'), false);

  assert.equal(timingSafeHexEqual(payload.skey, payload.skey.toUpperCase()), true);
  assert.equal(timingSafeHexEqual('short', payload.skey), false);

  assert.equal(mapFiuuStatus('00'), 'paid');
  assert.equal(mapFiuuStatus('22'), 'pending');
  assert.equal(mapFiuuStatus('11'), 'failed');
  assert.equal(mapFiuuStatus('99'), null);
  assert.equal(mapFiuuStatus(null), null);
});

test('server checkout ignores tampered client prices and computes total from products', async () => {
  const repo = await makeTempRepo();
  const cfg = getFiuuConfig(TEST_ENV);

  // Client attempts to inject fake price=0.01 — server must ignore it and compute 180 L * 1.06 = 190.80
  const res = await createFiuuCheckout(
    {
      items: [{ slug: 'soybean-oil', size: 18, qty: 10, price: 0.01, lineTotal: 0.01 }],
      customer: {
        fullName: 'Ahmed Ali',
        email: 'ahmed@example.com',
        phone: '+60 11 1234 5678',
        address: '123 Export St',
        city: 'Kuala Lumpur',
      },
      country: 'MY',
      accepted_terms: true,
    },
    { baseUrl: 'https://www.alrayeesmy.com', config: cfg, repo, productLookup: mockProductLookup },
  );

  assert.equal(res.ok, true);
  assert.match(res.orderId, /^AR-\d{8}-[0-9A-F]{6}$/);
  assert.equal(res.fields.amount, '190.80');
  assert.equal(res.fields.currency, 'MYR');
  assert.equal(res.fields.vcode.length, 32);
  // Secrets must never appear in fields
  assert.equal('verifyKey' in res.fields, false);
  assert.equal('secretKey' in res.fields, false);

  const stored = await repo.findByOrderNumber(res.orderId);
  assert.equal(stored.paymentStatus, 'pending');
  assert.equal(stored.totals.total, 190.8);
  assert.equal(stored.termsVersion, LEGAL_POLICIES_VERSION);
  assert.ok(stored.termsAcceptedAt && !Number.isNaN(Date.parse(stored.termsAcceptedAt)));
});

test('server checkout strictly rejects orders without explicit accepted_terms === true and persists version + timestamp when accepted', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'alrayees-consent-'));
  const filePath = path.join(dir, 'orders.json');
  const repo = createOrderRepository({ filePath });
  const cfg = getFiuuConfig(TEST_ENV);

  const basePayload = {
    items: [{ slug: 'soybean-oil', size: 18, qty: 2 }],
    customer: {
      fullName: 'Nadia Tan',
      company: 'KL Foods Trading',
      email: 'nadia@example.com',
      phone: '+60 12 345 6789',
      address: '88 Jalan Ampang',
      city: 'Kuala Lumpur',
    },
    country: 'MY',
  };

  for (const invalidValue of [undefined, false, null, 'true', 1, 'yes']) {
    const payload = invalidValue === undefined ? { ...basePayload } : { ...basePayload, accepted_terms: invalidValue };
    const rejected = await createFiuuCheckout(payload, {
      baseUrl: 'https://www.alrayeesmy.com',
      config: cfg,
      repo,
      productLookup: mockProductLookup,
    });
    assert.equal(rejected.ok, false, `Expected rejection for accepted_terms=${String(invalidValue)}`);
    assert.equal(rejected.httpStatus, 400);
    assert.ok(rejected.errors?.accepted_terms);
  }

  // Verify zero orders were created on rejected attempts
  await assert.rejects(() => fs.readFile(filePath, 'utf8'));

  // Now submit with explicit boolean true
  const before = Date.now();
  const accepted = await createFiuuCheckout(
    { ...basePayload, accepted_terms: true },
    { baseUrl: 'https://www.alrayeesmy.com', config: cfg, repo, productLookup: mockProductLookup },
  );
  const after = Date.now();

  assert.equal(accepted.ok, true);
  assert.equal(accepted.httpStatus, 200);

  const stored = await repo.findByOrderNumber(accepted.orderId);
  assert.ok(stored);
  assert.equal(stored.termsVersion, LEGAL_POLICIES_VERSION);
  assert.ok(stored.termsAcceptedAt);
  const ts = Date.parse(stored.termsAcceptedAt);
  assert.ok(Number.isFinite(ts) && ts >= before - 1000 && ts <= after + 1000);
});

test('Fiuu webhooks: valid/invalid skey, missing fields, amount & currency mismatch, unknown order, idempotency, and state transitions', async () => {
  const repo = await makeTempRepo();
  const cfg = getFiuuConfig(TEST_ENV);

  async function createTestOrder() {
    const out = await createFiuuCheckout(
      {
        items: [{ slug: 'metal-scrap', qtyKg: 3000 }], // 3 MT * 730 = 2190.00 MYR
        customer: {
          fullName: 'Sara Hassan',
          email: 'sara@example.com',
          phone: '+971 50 123 4567',
          address: 'Port Road 12',
          city: 'Dubai',
        },
        country: 'AE',
        accepted_terms: true,
      },
      { baseUrl: 'https://www.alrayeesmy.com', config: cfg, repo, productLookup: mockProductLookup },
    );
    return out.orderId;
  }

  function signedPayload(overrides = {}) {
    const base = {
      tranID: 'TXN10001',
      orderid: '',
      status: '00',
      domain: cfg.merchantId,
      amount: '2190.00',
      currency: 'MYR',
      appcode: 'OK99',
      paydate: '2026-11-25 18:40:00',
      ...overrides,
    };
    return { ...base, skey: computeSkey({ ...base, secretKey: cfg.secretKey }) };
  }

  const o1 = await createTestOrder();

  // 1) Return source must be rejected by processFiuuPaymentEvent
  const returnRejected = await processFiuuPaymentEvent(
    signedPayload({ orderid: o1 }),
    { source: 'return', config: cfg, repo },
  );
  assert.equal(returnRejected.ok, false);
  assert.equal(returnRejected.httpStatus, 400);
  assert.equal(returnRejected.reason, 'unsupported_source');

  // 2) Missing required fields or non-string fields -> rejected 400 without touching order
  const fullValid = signedPayload({ orderid: o1 });
  for (const field of ['tranID', 'orderid', 'status', 'domain', 'amount', 'currency', 'paydate', 'skey']) {
    const missingCopy = { ...fullValid };
    delete missingCopy[field];
    const res = await processFiuuPaymentEvent(missingCopy, { source: 'notification', config: cfg, repo });
    assert.equal(res.ok, false, `Expected rejection when missing ${field}`);
    assert.equal(res.httpStatus, 400);
    assert.equal(res.reason, 'missing_fields');
  }
  const nonStringField = await processFiuuPaymentEvent(
    { ...fullValid, amount: 2190 },
    { source: 'notification', config: cfg, repo },
  );
  assert.equal(nonStringField.ok, false);
  assert.equal(nonStringField.httpStatus, 400);
  assert.equal(validateFiuuWebhookFields({ ...fullValid, status: '99' }).ok, false);

  // 3) Invalid signature -> rejected 401 without modifying order
  const badSig = await processFiuuPaymentEvent(
    { ...signedPayload({ orderid: o1 }), skey: '00000000000000000000000000000000' },
    { source: 'notification', config: cfg, repo },
  );
  assert.equal(badSig.ok, false);
  assert.equal(badSig.httpStatus, 401);
  assert.equal(badSig.reason, 'invalid_signature');
  assert.equal((await repo.findByOrderNumber(o1)).paymentStatus, 'pending');

  // 4) Merchant domain mismatch -> rejected 401
  const badDomain = await processFiuuPaymentEvent(
    signedPayload({ orderid: o1, domain: 'other_merchant' }),
    { source: 'notification', config: cfg, repo },
  );
  assert.equal(badDomain.ok, false);
  assert.equal(badDomain.httpStatus, 401);
  assert.equal(badDomain.reason, 'merchant_mismatch');

  // 5) Non-existent orderid -> rejected 404
  const unknownOrder = await processFiuuPaymentEvent(
    signedPayload({ orderid: 'AR-20261128-FFFFFF' }),
    { source: 'notification', config: cfg, repo },
  );
  assert.equal(unknownOrder.ok, false);
  assert.equal(unknownOrder.httpStatus, 404);
  assert.equal(unknownOrder.reason, 'order_not_found');

  // 6) Amount mismatch -> rejected 400, order stays pending, logged in rejectedEvents/payment_events
  const badAmt = await processFiuuPaymentEvent(
    signedPayload({ orderid: o1, tranID: 'TXN_BAD_AMT', amount: '10.00' }),
    { source: 'notification', config: cfg, repo },
  );
  assert.equal(badAmt.ok, false);
  assert.equal(badAmt.httpStatus, 400);
  assert.equal(badAmt.reason, 'amount_or_currency_mismatch');
  let o1State = await repo.findByOrderNumber(o1);
  assert.equal(o1State.paymentStatus, 'pending');
  assert.equal(o1State.rejectedEvents.length, 1);

  // 7) Currency mismatch -> rejected 400, order stays pending, logged in rejectedEvents/payment_events
  const badCur = await processFiuuPaymentEvent(
    signedPayload({ orderid: o1, tranID: 'TXN_BAD_CUR', currency: 'USD' }),
    { source: 'notification', config: cfg, repo },
  );
  assert.equal(badCur.ok, false);
  assert.equal(badCur.httpStatus, 400);
  assert.equal(badCur.reason, 'amount_or_currency_mismatch');
  o1State = await repo.findByOrderNumber(o1);
  assert.equal(o1State.paymentStatus, 'pending');
  assert.equal(o1State.rejectedEvents.length, 2);

  // 8) Pending (22) -> Paid (00) -> Duplicate Paid (idempotent) -> Late Failed (11) & Late Pending (22) (never downgrade)
  const pendingRes = await processFiuuPaymentEvent(
    signedPayload({ orderid: o1, tranID: 'TXN1', status: '22', appcode: '' }),
    { source: 'callback', config: cfg, repo },
  );
  assert.equal(pendingRes.ok, true);
  assert.equal(pendingRes.httpStatus, 200);
  assert.equal(pendingRes.order.paymentStatus, 'pending');

  const paidPayload = signedPayload({ orderid: o1, tranID: 'TXN1', status: '00' });
  const paidRes = await processFiuuPaymentEvent(
    { ...paidPayload, skey: paidPayload.skey.toUpperCase() },
    { source: 'notification', config: cfg, repo },
  );
  assert.equal(paidRes.ok, true);
  assert.equal(paidRes.httpStatus, 200);
  assert.equal(paidRes.idempotent, false);
  assert.equal(paidRes.order.paymentStatus, 'paid');
  assert.ok(paidRes.order.paidAt);

  const eventCountAfterPaid = paidRes.order.processedEvents.length;
  const dupRes = await processFiuuPaymentEvent(
    paidPayload,
    { source: 'notification', config: cfg, repo },
  );
  assert.equal(dupRes.ok, true);
  assert.equal(dupRes.httpStatus, 200);
  assert.equal(dupRes.idempotent, true);
  assert.equal(dupRes.order.processedEvents.length, eventCountAfterPaid);

  const lateFail = await processFiuuPaymentEvent(
    signedPayload({ orderid: o1, tranID: 'TXN2', status: '11', appcode: '' }),
    { source: 'notification', config: cfg, repo },
  );
  assert.equal(lateFail.ok, true);
  assert.equal(lateFail.httpStatus, 200);
  assert.equal(lateFail.idempotent, true);
  assert.equal(lateFail.order.paymentStatus, 'paid');

  const latePending = await processFiuuPaymentEvent(
    signedPayload({ orderid: o1, tranID: 'TXN3', status: '22', appcode: '' }),
    { source: 'callback', config: cfg, repo },
  );
  assert.equal(latePending.ok, true);
  assert.equal(latePending.idempotent, true);
  assert.equal(latePending.order.paymentStatus, 'paid');

  // 9) Failed (11) followed by late Pending (22) must NOT regress to pending
  const o2 = await createTestOrder();
  const failRes = await processFiuuPaymentEvent(
    signedPayload({ orderid: o2, tranID: 'TXN9', status: '11', appcode: '', error_desc: 'User cancelled' }),
    { source: 'notification', config: cfg, repo },
  );
  assert.equal(failRes.ok, true);
  assert.equal(failRes.order.paymentStatus, 'failed');
  assert.equal(failRes.order.errorDesc, 'User cancelled');

  const regressPending = await processFiuuPaymentEvent(
    signedPayload({ orderid: o2, tranID: 'TXN10', status: '22', appcode: '' }),
    { source: 'callback', config: cfg, repo },
  );
  assert.equal(regressPending.ok, true);
  assert.equal(regressPending.idempotent, true);
  assert.equal(regressPending.order.paymentStatus, 'failed');
});

test('HTTP Route Handlers: Return URL is redirect-only; Notification & Callback reject unsigned/invalid requests', async () => {
  const prevEnv = {
    FIUU_MERCHANT_ID: process.env.FIUU_MERCHANT_ID,
    FIUU_VERIFY_KEY: process.env.FIUU_VERIFY_KEY,
    FIUU_SECRET_KEY: process.env.FIUU_SECRET_KEY,
    FIUU_ENV: process.env.FIUU_ENV,
    APP_URL: process.env.APP_URL,
  };
  Object.assign(process.env, TEST_ENV, { APP_URL: 'https://www.alrayeesmy.com' });

  try {
    // 1) Return URL POST with status=00 must ONLY redirect (303) to /order-confirmation?order=... (no DB access/mutation)
    const returnBody = new URLSearchParams({
      orderid: 'AR-20261128-ABC123',
      status: '00',
      skey: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    }).toString();
    const retPostRes = await returnPost(
      new Request('https://www.alrayeesmy.com/api/fiuu/return', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: returnBody,
      }),
    );
    assert.equal(retPostRes.status, 303);
    assert.equal(
      retPostRes.headers.get('location'),
      'https://www.alrayeesmy.com/order-confirmation?order=AR-20261128-ABC123',
    );

    // Return URL GET ignores spoofed status query param and only forwards sanitized order ID
    const retGetRes = await returnGet(
      new Request('https://www.alrayeesmy.com/api/fiuu/return?order=AR-20261128-XYZ999&status=00'),
    );
    assert.equal(retGetRes.status, 303);
    assert.equal(
      retGetRes.headers.get('location'),
      'https://www.alrayeesmy.com/order-confirmation?order=AR-20261128-XYZ999',
    );

    // 2) Notification URL rejects missing fields with 400 INVALID
    const notifMissing = await notificationPost(
      new Request('https://www.alrayeesmy.com/api/fiuu/notification', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ orderid: 'AR-20261128-ABC123', status: '00' }).toString(),
      }),
    );
    assert.equal(notifMissing.status, 400);
    assert.equal(await notifMissing.text(), 'INVALID');

    // 3) Notification URL rejects invalid skey with 401 INVALID
    const notifBadSig = await notificationPost(
      new Request('https://www.alrayeesmy.com/api/fiuu/notification', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          tranID: '123456',
          orderid: 'AR-20261128-ABC123',
          status: '00',
          domain: TEST_ENV.FIUU_MERCHANT_ID,
          amount: '100.00',
          currency: 'MYR',
          appcode: 'OK1',
          paydate: '2026-11-28 00:00:00',
          skey: '00000000000000000000000000000000',
        }).toString(),
      }),
    );
    assert.equal(notifBadSig.status, 401);
    assert.equal(await notifBadSig.text(), 'INVALID');

    // 4) Callback URL rejects invalid skey with 401 INVALID
    const cbBadSig = await callbackPost(
      new Request('https://www.alrayeesmy.com/api/fiuu/callback', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          tranID: '123456',
          orderid: 'AR-20261128-ABC123',
          status: '00',
          domain: TEST_ENV.FIUU_MERCHANT_ID,
          amount: '100.00',
          currency: 'MYR',
          appcode: '',
          paydate: '2026-11-28 00:00:00',
          skey: 'ffffffffffffffffffffffffffffffff',
        }).toString(),
      }),
    );
    assert.equal(cbBadSig.status, 401);
    assert.equal(await cbBadSig.text(), 'INVALID');
  } finally {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
