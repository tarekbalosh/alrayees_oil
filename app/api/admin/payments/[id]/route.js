import { NextResponse } from 'next/server';
import { getPrisma } from '../../../../../lib/db/prisma.js';
import { requireAdmin } from '../../../../../lib/adminAuth.js';
import {
  getPaymentStatusMeta,
  redactSensitivePayload,
  isTestOrDemoOrder,
} from '../../../../../lib/adminAnalytics.js';
import { normalizeCurrency } from '../../../../../config/currency.js';
import { getCountry } from '../../../../../data/countries.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request, { params }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await params;
    const cleanId = String(id || '').trim();
    if (!UUID_RE.test(cleanId)) {
      return NextResponse.json({ ok: false, error: 'Invalid payment ID' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const prisma = getPrisma();
    const payment = await prisma.payment.findUnique({
      where: { id: cleanId },
      include: {
        order: {
          include: {
            customer: true,
            items: true,
            payment_events: { orderBy: { received_at: 'asc' } },
          },
        },
        events: { orderBy: { received_at: 'asc' } },
      },
    });

    if (!payment) {
      return NextResponse.json({ ok: false, error: 'Payment not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    const meta = getPaymentStatusMeta(payment.status);
    // Combine payment-linked events and order-level events without duplicates
    const eventsById = new Map();
    for (const ev of [...(payment.events || []), ...(payment.order?.payment_events || [])]) {
      eventsById.set(ev.id, ev);
    }
    const timeline = [...eventsById.values()]
      .sort((a, b) => new Date(a.received_at).getTime() - new Date(b.received_at).getTime())
      .map((ev) => {
        const cleanPayload = redactSensitivePayload(ev.payload);
        const statusCode = cleanPayload?.status || null;
        const isRejected = String(ev.event_key || '').startsWith('rejected:') || Boolean(cleanPayload?._rejected);
        return {
          id: ev.id,
          eventKey: ev.event_key,
          source: ev.source,
          receivedAt: ev.received_at.toISOString(),
          isRejected,
          rejectionReason: cleanPayload?._reason || null,
          statusCode,
          tranId: cleanPayload?.tranID || null,
          channel: cleanPayload?.channel || null,
          payload: cleanPayload,
        };
      });

    const order = payment.order;

    return NextResponse.json(
      {
        ok: true,
        payment: {
          id: payment.id,
          provider: payment.provider,
          tranId: payment.tran_id || null,
          amount: Number(payment.amount),
          currency: normalizeCurrency(payment.currency),
          status: meta.code,
          statusLabel: meta.label,
          statusTone: meta.tone,
          dbStatus: payment.status,
          appcode: payment.appcode || null,
          channel: payment.channel || null,
          paydate: payment.paydate || null,
          errorCode: payment.error_code || null,
          errorDesc: payment.error_desc || null,
          createdAt: payment.created_at.toISOString(),
          updatedAt: payment.updated_at.toISOString(),
          confirmedAt:
            meta.code === 'PAID'
              ? (order?.paid_at ? order.paid_at.toISOString() : payment.updated_at.toISOString())
              : null,
          rawResponse: redactSensitivePayload(payment.raw_response),
        },
        order: order
          ? {
              id: order.id,
              orderNumber: order.order_number,
              env: order.env,
              isTest: isTestOrDemoOrder(order),
              status: order.status,
              currency: normalizeCurrency(order.currency),
              subtotal: Number(order.subtotal),
              totalAmount: Number(order.total_amount),
              createdAt: order.created_at.toISOString(),
              paidAt: order.paid_at ? order.paid_at.toISOString() : null,
              customer: {
                fullName: order.customer?.full_name || '—',
                company: order.customer?.company || '',
                email: order.customer?.email || '',
                phone: order.customer?.phone || '',
                address: order.ship_address,
                city: order.ship_city,
                postalCode: order.ship_postal_code || '',
              },
              country: {
                code: order.ship_country,
                name: getCountry(order.ship_country)?.name || order.ship_country,
              },
              items: (order.items || []).map((it) => {
                const isPack = it.unit_type === 'liter_container';
                return {
                  id: it.id,
                  slug: it.product_slug,
                  name: it.product_name,
                  kind: isPack ? 'pack' : 'weight',
                  size: it.container_size_l,
                  qty: Number(it.quantity),
                  qtyKg: it.quantity_kg != null ? Number(it.quantity_kg) : null,
                  totalLiters: it.total_liters != null ? Number(it.total_liters) : null,
                  unitLabel: isPack ? 'L' : 'MT',
                  unitPrice: Number(it.unit_price),
                  lineTotal: Number(it.line_total),
                };
              }),
            }
          : null,
        timeline,
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error('[API:admin/payments/[id] GET] Error:', err?.message || 'Error');
    return NextResponse.json(
      { ok: false, error: 'Unable to load payment details.' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
