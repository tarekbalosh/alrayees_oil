import { NextResponse } from 'next/server';
import { getPrisma } from '../../../../../lib/db/prisma.js';
import { requireAdmin } from '../../../../../lib/adminAuth.js';
import {
  isTestOrDemoOrder,
  getPaymentStatusMeta,
  redactSensitivePayload,
} from '../../../../../lib/adminAnalytics.js';
import { normalizeCurrency } from '../../../../../config/currency.js';
import { getCountry } from '../../../../../data/countries.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function orderWhereByIdOrNumber(rawId) {
  const id = String(rawId || '').trim();
  return UUID_RE.test(id) ? { id } : { order_number: id };
}

export async function GET(request, { params }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await params;
    const prisma = getPrisma();
    const row = await prisma.order.findUnique({
      where: orderWhereByIdOrNumber(id),
      include: {
        customer: true,
        items: true,
        payments: { orderBy: { created_at: 'desc' } },
        payment_events: { orderBy: { received_at: 'asc' } },
      },
    });

    if (!row) {
      return NextResponse.json({ ok: false, error: 'Order not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json(
      {
        ok: true,
        order: {
          id: row.id,
          orderNumber: row.order_number,
          env: row.env,
          isTest: isTestOrDemoOrder(row),
          currency: normalizeCurrency(row.currency),
          subtotal: Number(row.subtotal),
          totalAmount: Number(row.total_amount),
          status: row.status,
          adminNotes: row.admin_notes || '',
          termsAcceptedAt: row.terms_accepted_at ? row.terms_accepted_at.toISOString() : null,
          termsVersion: row.terms_version || null,
          createdAt: row.created_at.toISOString(),
          updatedAt: row.updated_at.toISOString(),
          paidAt: row.paid_at ? row.paid_at.toISOString() : null,
          customer: {
            fullName: row.customer.full_name,
            company: row.customer.company || '',
            email: row.customer.email,
            phone: row.customer.phone,
            address: row.ship_address,
            city: row.ship_city,
            postalCode: row.ship_postal_code || '',
            notes: row.notes || '',
          },
          country: {
            code: row.ship_country,
            name: getCountry(row.ship_country)?.name || row.ship_country,
          },
          items: row.items.map((it) => {
            const isPack = it.unit_type === 'liter_container';
            return {
              id: it.id,
              slug: it.product_slug,
              name: it.product_name,
              image: it.product_image || '',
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
          payments: row.payments.map((p) => {
            const meta = getPaymentStatusMeta(p.status);
            return {
              id: p.id,
              provider: p.provider,
              tranId: p.tran_id,
              amount: Number(p.amount),
              currency: normalizeCurrency(p.currency),
              status: meta.code,
              dbStatus: p.status,
              tone: meta.tone,
              channel: p.channel,
              appcode: p.appcode,
              paydate: p.paydate,
              errorCode: p.error_code,
              errorDesc: p.error_desc,
              createdAt: p.created_at.toISOString(),
              updatedAt: p.updated_at.toISOString(),
            };
          }),
          events: row.payment_events.map((ev) => ({
            id: ev.id,
            eventKey: ev.event_key,
            source: ev.source,
            receivedAt: ev.received_at.toISOString(),
            payload: redactSensitivePayload(ev.payload),
          })),
        },
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error('[API:admin/orders/[id] GET] Error:', err?.message || 'Error');
    return NextResponse.json(
      { ok: false, error: 'Unable to load order details.' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}

export async function PATCH(request, { params }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await params;
    const body = await request.json();

    // Payment & order payment status MUST ONLY be updated by signed Fiuu notifications.
    if (body.status !== undefined || body.paymentStatus !== undefined) {
      return NextResponse.json(
        { ok: false, error: 'Payment and order payment statuses cannot be modified manually.' },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const adminNotes = typeof body.adminNotes === 'string' ? body.adminNotes.trim().slice(0, 2000) : '';
    const prisma = getPrisma();
    const updated = await prisma.order.update({
      where: orderWhereByIdOrNumber(id),
      data: { admin_notes: adminNotes || null },
      select: { id: true, order_number: true, admin_notes: true, updated_at: true },
    });

    return NextResponse.json(
      {
        ok: true,
        order: {
          id: updated.id,
          orderNumber: updated.order_number,
          adminNotes: updated.admin_notes || '',
          updatedAt: updated.updated_at.toISOString(),
        },
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    if (err?.code === 'P2025') {
      return NextResponse.json({ ok: false, error: 'Order not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }
    console.error('[API:admin/orders/[id] PATCH] Error:', err?.message || 'Error');
    return NextResponse.json(
      { ok: false, error: 'Unable to update order notes.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
}
