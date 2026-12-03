import crypto from 'node:crypto';

const MD5_HEX_RE = /^[0-9a-f]{32}$/;
const AMOUNT_RE = /^\d+(?:\.\d{1,2})?$/;
export const VALID_FIUU_STATUS_CODES = new Set(['00', '11', '22']);

export function md5(input) {
  return crypto.createHash('md5').update(String(input), 'utf8').digest('hex');
}

export function formatAmount(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return '0.00';
  return n.toFixed(2);
}

// Fiuu may send currency as "MYR" or "RM" — treat both as Malaysian Ringgit.
export function normalizeCurrency(value) {
  const c = String(value ?? '').trim().toUpperCase();
  return c === 'RM' ? 'MYR' : c;
}

export function amountsEqual(incoming, stored) {
  const a = Number(incoming);
  const b = Number(stored);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return a.toFixed(2) === b.toFixed(2);
}

export function parseStrictAmount(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!AMOUNT_RE.test(trimmed)) return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n.toFixed(2);
}

// Fiuu Hosted Payment Page request signature (`vcode`).
// Extended Format (Multi-Currency): md5(amount + merchantID + orderid + verify_key + currency)
// Standard Format:                  md5(amount + merchantID + orderid + verify_key)
export function computeVcode({ amount, merchantId, orderId, verifyKey, currency, extended = true }) {
  const amt = formatAmount(amount);
  const raw = extended
    ? `${amt}${merchantId}${orderId}${verifyKey}${currency}`
    : `${amt}${merchantId}${orderId}${verifyKey}`;
  return md5(raw);
}

// Fiuu Payment Response / Notification / Callback verification signature (`skey`).
// Official Razer Merchant Services / Fiuu specification:
//   key0 = md5(tranID + orderid + status + domain + amount + currency)
//   key1 = md5(paydate + domain + key0 + appcode + secret_key)
export function computeSkey({ tranID, orderid, status, domain, amount, currency, appcode, paydate, secretKey }) {
  const key0 = md5(`${tranID}${orderid}${status}${domain}${amount}${currency}`);
  return md5(`${paydate}${domain}${key0}${appcode}${secretKey}`);
}

export function timingSafeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const sA = a.trim().toLowerCase();
  const sB = b.trim().toLowerCase();
  if (!MD5_HEX_RE.test(sA) || !MD5_HEX_RE.test(sB)) return false;
  const bufA = Buffer.from(sA, 'ascii');
  const bufB = Buffer.from(sB, 'ascii');
  if (bufA.length !== bufB.length) return false;
  try {
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

// Strict payload validator for Fiuu server-to-server Notification / Callback events.
// Rejects missing required fields, non-string values, and unknown status codes.
export function validateFiuuWebhookFields(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, missing: ['payload'] };
  }

  const required = ['tranID', 'orderid', 'status', 'domain', 'amount', 'currency', 'paydate', 'skey'];
  const missing = [];
  for (const field of required) {
    if (!isNonEmptyString(payload[field])) {
      missing.push(field);
    }
  }

  // Fiuu may send appcode as empty string "" (or omit it) for pending/failed channels,
  // but if provided it must be a string (never an object/array/number).
  if (payload.appcode !== undefined && payload.appcode !== null && typeof payload.appcode !== 'string') {
    missing.push('appcode');
  }

  if (missing.length > 0) {
    return { ok: false, missing };
  }

  const status = payload.status.trim();
  if (!VALID_FIUU_STATUS_CODES.has(status)) {
    return { ok: false, missing: ['status'] };
  }

  return { ok: true, missing: [] };
}

export function verifySkey(payload, secretKeyRaw) {
  if (typeof secretKeyRaw !== 'string' || secretKeyRaw.trim().length === 0) return false;
  const secretKey = secretKeyRaw.trim();
  const check = validateFiuuWebhookFields(payload);
  if (!check.ok) return false;

  const expected = computeSkey({
    tranID: payload.tranID,
    orderid: payload.orderid,
    status: payload.status,
    domain: payload.domain,
    amount: payload.amount,
    currency: payload.currency,
    appcode: typeof payload.appcode === 'string' ? payload.appcode : '',
    paydate: payload.paydate,
    secretKey,
  });
  return timingSafeHexEqual(payload.skey, expected);
}

// Fiuu 2-digit status codes:
//   '00' = Successful payment
//   '22' = Pending (offline / deferred channel)
//   '11' = Failed / cancelled
// Any other value returns null so callers explicitly reject unknown status codes.
export function mapFiuuStatus(code) {
  if (typeof code !== 'string') return null;
  const s = code.trim();
  if (s === '00') return 'paid';
  if (s === '22') return 'pending';
  if (s === '11') return 'failed';
  return null;
}

export async function parseFiuuPayload(request) {
  const url = new URL(request.url);
  const out = {};
  for (const [k, v] of url.searchParams.entries()) out[k] = v;

  if (request.method === 'GET' || request.method === 'HEAD') return out;

  const ct = (request.headers.get('content-type') || '').toLowerCase();
  try {
    if (ct.includes('application/json')) {
      const json = await request.json();
      if (json && typeof json === 'object' && !Array.isArray(json)) Object.assign(out, json);
    } else if (ct.includes('multipart/form-data')) {
      const fd = await request.formData();
      for (const [k, v] of fd.entries()) {
        if (typeof v === 'string') out[k] = v;
      }
    } else {
      const text = await request.text();
      if (text) {
        const params = new URLSearchParams(text);
        for (const [k, v] of params.entries()) out[k] = v;
      }
    }
  } catch {
    // Return whatever query params were present; caller will reject missing fields/skey.
  }
  return out;
}
