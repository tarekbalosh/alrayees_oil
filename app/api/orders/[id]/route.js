import { NextResponse } from 'next/server';
import { orderRepository } from '../../../../lib/orders/repository.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const orderId = String(id || '').trim();
    if (!orderId) {
      return NextResponse.json({ ok: false, error: 'Missing order ID' }, { status: 400 });
    }
    const order = await orderRepository.findByOrderNumber(orderId);
    if (!order) {
      return NextResponse.json({ ok: false, error: 'Order not found' }, { status: 404 });
    }
    // Return only safe order details (never internal secrets)
    return NextResponse.json({
      ok: true,
      order: {
        id: order.id,
        env: order.env,
        currency: order.currency,
        paymentStatus: order.paymentStatus,
        tranId: order.tranId,
        paydate: order.paydate,
        channel: order.channel,
        errorDesc: order.errorDesc,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        customer: order.customer,
        country: order.country,
        items: order.items,
        totals: order.totals,
      },
    });
  } catch (err) {
    console.error('[Orders:GET] Error:', err?.message || 'Unknown error');
    return NextResponse.json({ ok: false, error: 'Unable to load order' }, { status: 500 });
  }
}
