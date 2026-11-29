import { NextResponse } from 'next/server';
import { createFiuuCheckout } from '../../../../lib/fiuu/checkout.js';

export const runtime = 'nodejs';

function resolveOrigin(request) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  const url = new URL(request.url);
  return url.origin;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await createFiuuCheckout(body, { baseUrl: resolveOrigin(request) });
    if (!result.ok) {
      const firstError = result.error || Object.values(result.errors || {})[0];
      return NextResponse.json(
        { ok: false, error: firstError, errors: result.errors },
        { status: result.httpStatus },
      );
    }
    return NextResponse.json({
      ok: true,
      orderId: result.orderId,
      sandbox: result.sandbox,
      paymentUrl: result.paymentUrl,
      fields: result.fields,
    });
  } catch (err) {
    console.error('[Fiuu:checkout] Error:', err?.message || 'Unknown error');
    return NextResponse.json(
      { ok: false, error: 'Payment gateway could not be initialized. Please try again later.' },
      { status: 500 },
    );
  }
}
