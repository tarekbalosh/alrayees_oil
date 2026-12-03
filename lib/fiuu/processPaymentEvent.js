import { getFiuuConfig } from './config.js';
import {
  verifySkey,
  validateFiuuWebhookFields,
  formatAmount,
  parseStrictAmount,
  normalizeCurrency,
  amountsEqual,
  mapFiuuStatus,
} from './crypto.js';
import { orderRepository } from '../orders/repository.js';

const ALLOWED_WEBHOOK_SOURCES = new Set(['notification', 'callback']);
const TERMINAL_NON_PAYABLE_STATUSES = new Set(['cancelled', 'refunded']);

function mapPaymentAttemptStatus(orderStatus) {
  if (orderStatus === 'paid') return 'success';
  if (orderStatus === 'pending') return 'pending';
  return 'failed';
}

function sanitizePayloadForAudit(payload, extra = {}) {
  if (!payload || typeof payload !== 'object') return { ...extra };
  const copy = {};
  for (const [k, v] of Object.entries(payload)) {
    const lower = k.toLowerCase();
    // Never store secret keys or full skey in audit records/logs.
    if (lower.includes('secret') || lower.includes('verify_key') || lower === 'skey') continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v === null) {
      copy[k] = v;
    }
  }
  return { ...copy, ...extra };
}

// Verifies and processes an incoming server-to-server Fiuu payment event (Notification / nurl or Callback / curl).
// Return URL MUST NOT call this — browser redirects never confirm payment.
// Guarantees:
// 1) Rejects missing/non-string required fields and unknown status codes (400) before touching DB
// 2) Verifies cryptographic skey with FIUU_SECRET_KEY in constant time (401) before trusting any field
// 3) Verifies merchant domain matches configured account (401)
// 4) Matches orderid, server-calculated total_amount, currency, and allowed order state against DB;
//    logs any mismatch in payment_events without changing order/payment state (400)
// 5) Idempotent via UNIQUE payment_events.event_key (`tranID:status`) inside a single DB transaction
// 6) Protects state transitions: paid never downgrades; failed never regresses to pending; logs contain zero secrets
export async function processFiuuPaymentEvent(
  payload,
  { source = 'notification', config = null, repo = orderRepository } = {},
) {
  if (!ALLOWED_WEBHOOK_SOURCES.has(source)) {
    console.warn(`[Fiuu:${String(source)}] Rejected unsupported event source`);
    return { ok: false, httpStatus: 400, reason: 'unsupported_source' };
  }

  const cfg = config || getFiuuConfig();

  // 0. Strict field presence, type, and status-code check
  const fieldCheck = validateFiuuWebhookFields(payload);
  if (!fieldCheck.ok) {
    const safeOrder = typeof payload?.orderid === 'string' ? payload.orderid.trim() : 'missing';
    console.warn(
      `[Fiuu:${source}] Rejected incomplete/invalid payload orderId=${safeOrder} fields=${fieldCheck.missing.join(',')}`,
    );
    return { ok: false, httpStatus: 400, reason: 'missing_fields', missingFields: fieldCheck.missing };
  }

  const orderId = payload.orderid.trim();
  const tranID = payload.tranID.trim();
  const statusCode = payload.status.trim();
  const domain = payload.domain.trim();
  const currency = normalizeCurrency(payload.currency);

  // 1. Verify cryptographic signature (skey) BEFORE looking up or mutating anything
  if (!verifySkey(payload, cfg.secretKey)) {
    console.warn(`[Fiuu:${source}] Suspicious event rejected (invalid skey) orderId=${orderId} tranID=${tranID}`);
    if (typeof repo.recordSecurityEvent === 'function') {
      try {
        await repo.recordSecurityEvent({ source, reason: 'invalid_signature', orderNumberHint: orderId });
      } catch {
        // Non-blocking audit insert — never alters webhook handling
      }
    }
    return { ok: false, httpStatus: 401, reason: 'invalid_signature' };
  }

  // 2. Verify merchant ID matches configured account
  if (domain !== cfg.merchantId) {
    console.warn(`[Fiuu:${source}] Suspicious event rejected (merchant domain mismatch) orderId=${orderId} tranID=${tranID}`);
    if (typeof repo.recordSecurityEvent === 'function') {
      try {
        await repo.recordSecurityEvent({ source, reason: 'merchant_mismatch', orderNumberHint: orderId });
      } catch {
        // Non-blocking audit insert — never alters webhook handling
      }
    }
    return { ok: false, httpStatus: 401, reason: 'merchant_mismatch' };
  }

  const mappedOrderStatus = mapFiuuStatus(statusCode);
  if (!mappedOrderStatus) {
    console.warn(`[Fiuu:${source}] Rejected unknown status code orderId=${orderId} tranID=${tranID}`);
    return { ok: false, httpStatus: 400, reason: 'invalid_status' };
  }

  // 3. Look up authoritative order in DB (never trust browser data)
  const existing = await repo.findByOrderNumber(orderId);
  if (!existing) {
    console.warn(`[Fiuu:${source}] Rejected unknown orderId=${orderId} tranID=${tranID}`);
    return { ok: false, httpStatus: 404, reason: 'order_not_found' };
  }

  // 4a. Verify exact amount and currency against server-calculated order total
  const expectedAmount = formatAmount(existing.totals?.total);
  const incomingAmount = parseStrictAmount(payload.amount);
  const expectedCurrency = normalizeCurrency(existing.currency || 'MYR');

  if (!incomingAmount || !amountsEqual(incomingAmount, expectedAmount) || currency !== expectedCurrency) {
    console.warn(
      `[Fiuu:${source}] Rejected amount/currency mismatch for orderId=${orderId} tranID=${tranID}: expected=${expectedAmount} ${expectedCurrency}, got=${incomingAmount || 'invalid'} ${currency}`,
    );
    if (typeof repo.recordRejectedEvent === 'function') {
      await repo.recordRejectedEvent({
        orderNumber: orderId,
        eventKey: `rejected:mismatch:${tranID}:${statusCode}`,
        source,
        reason: 'amount_or_currency_mismatch',
        rawPayload: sanitizePayloadForAudit(payload, {
          _rejected: true,
          _reason: 'amount_or_currency_mismatch',
          _expectedAmount: expectedAmount,
          _expectedCurrency: expectedCurrency,
        }),
      });
    }
    return { ok: false, httpStatus: 400, reason: 'amount_or_currency_mismatch' };
  }

  // 4b. Verify current order state allows payment transition
  if (TERMINAL_NON_PAYABLE_STATUSES.has(existing.paymentStatus)) {
    console.warn(
      `[Fiuu:${source}] Rejected payment event for non-payable orderId=${orderId} state=${existing.paymentStatus} tranID=${tranID}`,
    );
    if (typeof repo.recordRejectedEvent === 'function') {
      await repo.recordRejectedEvent({
        orderNumber: orderId,
        eventKey: `rejected:state:${tranID}:${statusCode}`,
        source,
        reason: 'invalid_order_state',
        rawPayload: sanitizePayloadForAudit(payload, {
          _rejected: true,
          _reason: 'invalid_order_state',
          _currentOrderStatus: existing.paymentStatus,
        }),
      });
    }
    return { ok: false, httpStatus: 400, reason: 'invalid_order_state' };
  }

  const mappedPaymentStatus = mapPaymentAttemptStatus(mappedOrderStatus);
  const eventKey = `${tranID}:${statusCode}`;

  const result = await repo.recordPaymentEvent({
    orderNumber: orderId,
    eventKey,
    source,
    rawPayload: sanitizePayloadForAudit(payload),
    mappedOrderStatus,
    mappedPaymentStatus,
    tranId: tranID,
    paydate: payload.paydate.trim(),
    appcode: typeof payload.appcode === 'string' ? payload.appcode.trim() : '',
    channel: typeof payload.channel === 'string' ? payload.channel.trim() : '',
    errorCode: typeof payload.error_code === 'string' ? payload.error_code.trim() : '',
    errorDesc: typeof payload.error_desc === 'string' ? payload.error_desc.trim() : '',
    amount: incomingAmount,
    currency,
  });

  if (!result.found) {
    return { ok: false, httpStatus: 404, reason: 'order_not_found' };
  }

  if (result.rejected) {
    return { ok: false, httpStatus: 400, reason: result.reason || 'invalid_order_state' };
  }

  console.info(
    `[Fiuu:${source}] Processed orderId=${orderId} tranID=${tranID} status=${mappedOrderStatus} idempotent=${result.idempotent}`,
  );

  return { ok: true, httpStatus: 200, idempotent: result.idempotent, order: result.order };
}
