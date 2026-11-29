import { parseFiuuPayload } from '../../../../lib/fiuu/crypto.js';

export const runtime = 'nodejs';

const ORDER_ID_RE = /^[A-Za-z0-9_-]{4,64}$/;

// Fiuu Return URL — customer browser redirect ONLY.
// Security invariant: Return URL NEVER mutates orders, payments, or payment_events,
// and NEVER trusts payment status/fields from browser query or form data.
// Only signed server-to-server Notification (nurl) / Callback (curl) endpoints confirm payment.
async function handleReturn(request) {
  const url = new URL(request.url);
  const origin = process.env.APP_URL ? process.env.APP_URL.replace(/\/+$/, '') : url.origin;
  const payload = await parseFiuuPayload(request);

  const rawOrderId =
    typeof payload.orderid === 'string' && payload.orderid.trim()
      ? payload.orderid.trim()
      : typeof payload.order === 'string'
        ? payload.order.trim()
        : '';

  const safeOrderId = ORDER_ID_RE.test(rawOrderId) ? rawOrderId : '';
  const dest = safeOrderId
    ? `${origin}/order-confirmation?order=${encodeURIComponent(safeOrderId)}`
    : `${origin}/order-confirmation`;

  return Response.redirect(dest, 303);
}

export async function POST(request) {
  return handleReturn(request);
}

export async function GET(request) {
  return handleReturn(request);
}
