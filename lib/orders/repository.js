// Relational Order Repository backed by Prisma + PostgreSQL (Neon).
// Reads and writes ONLY the new relational tables:
//   customers, orders, order_items, payments, payment_events
// Legacy `fiuu_orders` is NEVER written to or modified here.
//
// For offline unit tests without a DB, pass `{ filePath }` to `createOrderRepository`.

import fs from 'node:fs/promises';
import path from 'node:path';
import { getCountry } from '../../data/countries.js';
import { getPrisma } from '../db/prisma.js';

const NON_PAYABLE_ORDER_STATUSES = new Set(['cancelled', 'refunded']);

// Allowed state transitions for orders.status:
// - paid -> paid (terminal for payment events; never downgraded by late failed/pending)
// - failed -> paid (if a later verified '00' completes) or failed (never regresses to pending)
// - pending -> paid | failed | pending
// - cancelled / refunded -> disallowed (must not change)
function resolveNextOrderStatus(currentStatus, incomingStatus) {
  if (NON_PAYABLE_ORDER_STATUSES.has(currentStatus)) {
    return { allowed: false, nextStatus: currentStatus, noOp: true };
  }
  if (currentStatus === 'paid') {
    return { allowed: true, nextStatus: 'paid', noOp: incomingStatus !== 'paid' };
  }
  if (currentStatus === 'failed') {
    if (incomingStatus === 'paid') {
      return { allowed: true, nextStatus: 'paid', noOp: false };
    }
    return { allowed: true, nextStatus: 'failed', noOp: incomingStatus === 'pending' };
  }
  return { allowed: true, nextStatus: incomingStatus, noOp: false };
}

function mapOrderRowToDto(row) {
  if (!row) return null;
  const latestPayment = Array.isArray(row.payments) && row.payments.length > 0 ? row.payments[0] : null;
  const countryObj = getCountry(row.ship_country);
  const subtotal = Number(row.subtotal);
  const total = Number(row.total_amount);

  return {
    uuid: row.id,
    id: row.order_number,
    orderNumber: row.order_number,
    env: row.env,
    currency: row.currency,
    paymentStatus: row.status,
    tranId: latestPayment?.tran_id || null,
    paydate: latestPayment?.paydate || '',
    appcode: latestPayment?.appcode || '',
    channel: latestPayment?.channel || '',
    errorCode: latestPayment?.error_code || '',
    errorDesc: latestPayment?.error_desc || '',
    paidAt: row.paid_at ? row.paid_at.toISOString() : null,
    termsAcceptedAt: row.terms_accepted_at ? row.terms_accepted_at.toISOString() : null,
    termsVersion: row.terms_version || null,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    processedEvents: Array.isArray(row.payment_events) ? row.payment_events.map((e) => e.event_key) : [],
    customer: row.customer
      ? {
          id: row.customer.id,
          fullName: row.customer.full_name,
          company: row.customer.company || '',
          email: row.customer.email,
          phone: row.customer.phone,
          address: row.ship_address,
          city: row.ship_city,
          postalCode: row.ship_postal_code || '',
          notes: row.notes || '',
        }
      : {},
    country: {
      code: row.ship_country,
      name: countryObj ? countryObj.name : row.ship_country,
    },
    items: (row.items || []).map((it) => {
      const isPack = it.unit_type === 'liter_container';
      return {
        slug: it.product_slug,
        name: it.product_name,
        image: it.product_image || '',
        kind: isPack ? 'pack' : 'weight',
        unitType: it.unit_type,
        size: it.container_size_l,
        qty: Number(it.quantity),
        qtyKg: it.quantity_kg != null ? Number(it.quantity_kg) : null,
        totalLiters: it.total_liters != null ? Number(it.total_liters) : null,
        unitLabel: isPack ? 'L' : 'MT',
        unitPrice: Number(it.unit_price),
        lineTotal: Number(it.line_total),
      };
    }),
    totals: {
      subtotal,
      shipping: 0,
      tax: 0,
      total,
      quoted: true,
    },
  };
}

// Local JSON file adapter ONLY for offline unit tests (when filePath is passed explicitly).
async function readLocalMap(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeLocalMap(filePath, map) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(map, null, 2), 'utf8');
  await fs.rename(tmp, filePath);
}

export function createOrderRepository(options = {}) {
  const filePath = options.filePath || null;

  if (filePath) {
    return {
      async createOrderWithPayment(input) {
        const map = await readLocalMap(filePath);
        const now = new Date().toISOString();
        const record = {
          id: input.orderNumber,
          orderNumber: input.orderNumber,
          env: input.env,
          currency: input.currency,
          paymentStatus: 'pending',
          tranId: null,
          paydate: '',
          appcode: '',
          channel: '',
          errorCode: '',
          errorDesc: '',
          paidAt: null,
          termsAcceptedAt: input.termsAcceptedAt ? new Date(input.termsAcceptedAt).toISOString() : null,
          termsVersion: input.termsVersion || null,
          processedEvents: [],
          createdAt: now,
          updatedAt: now,
          customer: input.customer,
          country: input.country,
          items: input.items,
          totals: input.totals,
        };
        map[input.orderNumber] = record;
        await writeLocalMap(filePath, map);
        return record;
      },

      async findByOrderNumber(orderNumber) {
        if (!orderNumber) return null;
        const map = await readLocalMap(filePath);
        return map[orderNumber] || null;
      },

      async recordRejectedEvent({ orderNumber, eventKey, source, reason, rawPayload }) {
        const map = await readLocalMap(filePath);
        const current = map[orderNumber];
        if (!current) return { found: false, recorded: false };
        const seen = Array.isArray(current.processedEvents) ? current.processedEvents : [];
        if (seen.includes(eventKey)) {
          return { found: true, recorded: false };
        }
        const rejectedEvents = Array.isArray(current.rejectedEvents) ? current.rejectedEvents : [];
        map[orderNumber] = {
          ...current,
          processedEvents: [...seen, eventKey],
          rejectedEvents: [...rejectedEvents, { eventKey, source, reason, payload: rawPayload, receivedAt: new Date().toISOString() }],
        };
        await writeLocalMap(filePath, map);
        return { found: true, recorded: true };
      },

      async recordPaymentEvent({
        orderNumber,
        eventKey,
        mappedOrderStatus,
        tranId,
        paydate,
        appcode,
        channel,
        errorCode,
        errorDesc,
      }) {
        const map = await readLocalMap(filePath);
        const current = map[orderNumber];
        if (!current) return { found: false, idempotent: false, order: null };
        const seen = Array.isArray(current.processedEvents) ? current.processedEvents : [];
        if (seen.includes(eventKey)) {
          return { found: true, idempotent: true, order: current };
        }
        const transition = resolveNextOrderStatus(current.paymentStatus, mappedOrderStatus);
        if (!transition.allowed) {
          return { found: true, rejected: true, reason: 'invalid_order_state', order: current };
        }
        const nextStatus = transition.nextStatus;
        const preserveExisting = transition.noOp;
        const now = new Date().toISOString();
        const updated = {
          ...current,
          paymentStatus: nextStatus,
          tranId: preserveExisting ? (current.tranId || tranId || null) : (tranId || current.tranId || null),
          paydate: preserveExisting ? (current.paydate || '') : (paydate || current.paydate || ''),
          appcode: preserveExisting ? (current.appcode || '') : (appcode || current.appcode || ''),
          channel: preserveExisting ? (current.channel || '') : (channel || current.channel || ''),
          errorCode: nextStatus === 'paid' ? '' : (preserveExisting ? (current.errorCode || '') : (errorCode || '')),
          errorDesc: nextStatus === 'paid' ? '' : (preserveExisting ? (current.errorDesc || '') : (errorDesc || '')),
          paidAt: nextStatus === 'paid' ? (current.paidAt || now) : null,
          processedEvents: [...seen, eventKey],
          updatedAt: preserveExisting ? current.updatedAt : now,
        };
        map[orderNumber] = updated;
        await writeLocalMap(filePath, map);
        return { found: true, idempotent: preserveExisting, order: updated };
      },
    };
  }

  // Primary Prisma / PostgreSQL implementation
  return {
    async createOrderWithPayment(input) {
      const prisma = getPrisma();
      // Nested create executes customer + order + order_items + payment(pending) in one atomic transaction.
      const created = await prisma.order.create({
        data: {
          order_number: input.orderNumber,
          ship_country: input.country.code,
          ship_address: input.customer.address,
          ship_city: input.customer.city,
          ship_postal_code: input.customer.postalCode || null,
          notes: input.customer.notes || null,
          env: input.env,
          currency: input.currency,
          subtotal: Number(input.totals.subtotal).toFixed(2),
          total_amount: Number(input.totals.total).toFixed(2),
          status: 'pending',
          terms_accepted_at: input.termsAcceptedAt ? new Date(input.termsAcceptedAt) : null,
          terms_version: input.termsVersion || null,
          customer: {
            create: {
              full_name: input.customer.fullName,
              company: input.customer.company || null,
              email: input.customer.email,
              phone: input.customer.phone,
            },
          },
          items: {
            create: input.items.map((it) => {
              const isPack = it.kind === 'pack';
              return {
                product_slug: it.slug,
                product_name: it.name,
                product_image: it.image || null,
                unit_type: isPack ? 'liter_container' : 'mt',
                container_size_l: isPack ? Number(it.size) : null,
                quantity: Number(it.qty),
                quantity_kg: !isPack ? Number(it.qtyKg) : null,
                total_liters: isPack ? Number(it.totalLiters) : null,
                unit_price: Number(it.unitPrice).toFixed(2),
                line_total: Number(it.lineTotal).toFixed(2),
              };
            }),
          },
          payments: {
            create: {
              provider: 'fiuu',
              amount: Number(input.totals.total).toFixed(2),
              currency: input.currency,
              status: 'pending',
            },
          },
        },
        include: {
          customer: true,
          items: true,
          payments: { orderBy: { created_at: 'desc' } },
          payment_events: true,
        },
      });

      return mapOrderRowToDto(created);
    },

    async findByOrderNumber(orderNumber) {
      if (!orderNumber) return null;
      const prisma = getPrisma();
      const row = await prisma.order.findUnique({
        where: { order_number: orderNumber },
        include: {
          customer: true,
          items: true,
          payments: { orderBy: { created_at: 'desc' } },
          payment_events: { orderBy: { received_at: 'asc' } },
        },
      });
      return mapOrderRowToDto(row);
    },

    async recordSecurityEvent({ source = 'notification', reason = 'invalid_signature', orderNumberHint = null }) {
      if (!process.env.DATABASE_URL) return null;
      const prisma = getPrisma();
      if (!prisma.paymentSecurityEvent) return null;
      return prisma.paymentSecurityEvent.create({
        data: {
          source: String(source || 'notification').slice(0, 32),
          reason: String(reason || 'invalid_signature').slice(0, 64),
          order_number_hint: orderNumberHint ? String(orderNumberHint).slice(0, 64) : null,
        },
      });
    },

    async recordRejectedEvent({ orderNumber, eventKey, source, rawPayload }) {
      const prisma = getPrisma();
      const order = await prisma.order.findUnique({
        where: { order_number: orderNumber },
        select: { id: true },
      });
      if (!order) return { found: false, recorded: false };

      try {
        await prisma.paymentEvent.create({
          data: {
            order_id: order.id,
            payment_id: null,
            event_key: eventKey,
            source: source || 'notification',
            payload: rawPayload,
          },
        });
        return { found: true, recorded: true };
      } catch (err) {
        if (err?.code === 'P2002') {
          return { found: true, recorded: false };
        }
        throw err;
      }
    },

    async recordPaymentEvent({
      orderNumber,
      eventKey,
      source,
      rawPayload,
      mappedOrderStatus,
      mappedPaymentStatus,
      tranId,
      paydate,
      appcode,
      channel,
      errorCode,
      errorDesc,
      amount,
      currency,
    }) {
      const prisma = getPrisma();

      try {
        return await prisma.$transaction(async (tx) => {
          const order = await tx.order.findUnique({
            where: { order_number: orderNumber },
            include: {
              customer: true,
              items: true,
              payments: { orderBy: { created_at: 'desc' } },
              payment_events: true,
            },
          });

          if (!order) {
            return { found: false, idempotent: false, order: null };
          }

          // 1. Idempotency check via UNIQUE payment_events.event_key
          const existingEvent = await tx.paymentEvent.findUnique({
            where: { event_key: eventKey },
          });
          if (existingEvent) {
            return { found: true, idempotent: true, order: mapOrderRowToDto(order) };
          }

          // 2. Enforce legal order state transitions
          const transition = resolveNextOrderStatus(order.status, mappedOrderStatus);
          if (!transition.allowed) {
            return { found: true, rejected: true, reason: 'invalid_order_state', order: mapOrderRowToDto(order) };
          }

          // 3. Find or create the matching payment attempt row (using tran_id uniqueness)
          let targetPayment = null;
          if (tranId) {
            targetPayment = order.payments.find((p) => p.tran_id === tranId) || null;
          }
          if (!targetPayment) {
            targetPayment = order.payments.find((p) => !p.tran_id && p.status === 'pending') || null;
          }

          const preserveExisting = transition.noOp;
          const nextOrderStatus = transition.nextStatus;
          const safePaymentStatus =
            preserveExisting
              ? (targetPayment?.status || (nextOrderStatus === 'paid' ? 'success' : 'failed'))
              : mappedPaymentStatus;

          if (targetPayment) {
            targetPayment = await tx.payment.update({
              where: { id: targetPayment.id },
              data: preserveExisting
                ? {}
                : {
                    tran_id: tranId || targetPayment.tran_id || null,
                    status: safePaymentStatus,
                    appcode: appcode || targetPayment.appcode || null,
                    channel: channel || targetPayment.channel || null,
                    paydate: paydate || targetPayment.paydate || null,
                    error_code: safePaymentStatus === 'success' ? null : (errorCode || null),
                    error_desc: safePaymentStatus === 'success' ? null : (errorDesc || null),
                    raw_response: rawPayload,
                  },
            });
          } else if (!preserveExisting) {
            targetPayment = await tx.payment.create({
              data: {
                order_id: order.id,
                provider: 'fiuu',
                tran_id: tranId || null,
                amount: Number(amount || order.total_amount).toFixed(2),
                currency: currency || order.currency,
                status: mappedPaymentStatus,
                appcode: appcode || null,
                channel: channel || null,
                paydate: paydate || null,
                error_code: mappedPaymentStatus === 'success' ? null : (errorCode || null),
                error_desc: mappedPaymentStatus === 'success' ? null : (errorDesc || null),
                raw_response: rawPayload,
              },
            });
          }

          // 4. Insert immutable audit/idempotency event in payment_events
          await tx.paymentEvent.create({
            data: {
              order_id: order.id,
              payment_id: targetPayment ? targetPayment.id : null,
              event_key: eventKey,
              source: source || 'notification',
              payload: rawPayload,
            },
          });

          // 5. Update orders.status & paid_at (never downgrade an already-paid order or regress failed -> pending)
          const updatedOrder = preserveExisting
            ? await tx.order.findUnique({
                where: { id: order.id },
                include: {
                  customer: true,
                  items: true,
                  payments: { orderBy: { created_at: 'desc' } },
                  payment_events: { orderBy: { received_at: 'asc' } },
                },
              })
            : await tx.order.update({
                where: { id: order.id },
                data: {
                  status: nextOrderStatus,
                  paid_at: nextOrderStatus === 'paid' ? (order.paid_at || new Date()) : order.paid_at,
                },
                include: {
                  customer: true,
                  items: true,
                  payments: { orderBy: { created_at: 'desc' } },
                  payment_events: { orderBy: { received_at: 'asc' } },
                },
              });

          return {
            found: true,
            idempotent: preserveExisting,
            order: mapOrderRowToDto(updatedOrder),
          };
        }, { maxWait: 10000, timeout: 20000 });
      } catch (err) {
        // Concurrent duplicate webhook hit UNIQUE(event_key) race condition: treat safely as idempotent 200.
        if (err?.code === 'P2002') {
          const latest = await this.findByOrderNumber(orderNumber);
          return { found: Boolean(latest), idempotent: true, order: latest };
        }
        throw err;
      }
    },
  };
}

export const orderRepository = createOrderRepository();
