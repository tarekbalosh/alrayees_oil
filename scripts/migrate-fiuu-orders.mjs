#!/usr/bin/env node
// One-time, transactional, idempotent migration script:
// Reads rows from legacy `fiuu_orders` (read-only) and decomposes `data` (jsonb)
// into `customers`, `orders`, `order_items`, `payments`, and `payment_events`.
//
// Usage:
//   node --env-file=.env.local scripts/migrate-fiuu-orders.mjs --dry-run
//   node --env-file=.env.local scripts/migrate-fiuu-orders.mjs

import { PrismaClient } from '@prisma/client';

const DRY_RUN = process.argv.includes('--dry-run');

function mapOrderStatus(s) {
  const v = String(s || '').toLowerCase();
  if (['pending', 'paid', 'failed', 'cancelled', 'refunded'].includes(v)) return v;
  return 'pending';
}

function mapPaymentStatus(s) {
  const v = String(s || '').toLowerCase();
  if (v === 'paid' || v === 'success') return 'success';
  if (v === 'failed') return 'failed';
  if (v === 'cancelled') return 'cancelled';
  return 'pending';
}

export async function runMigration(prisma, { dryRun = false } = {}) {
  const rows = await prisma.$queryRaw`
    SELECT id, payment_status, currency, total_amount, tran_id, data, created_at, updated_at
    FROM public.fiuu_orders
    ORDER BY created_at ASC
  `;

  const report = {
    dryRun,
    totalInLegacy: rows.length,
    migrated: 0,
    skippedExisting: 0,
    failed: [],
  };

  if (rows.length === 0) {
    return report;
  }

  const execute = async (tx) => {
    for (const row of rows) {
      try {
        const orderNumber = String(row.id || '').trim();
        const d = row.data && typeof row.data === 'object' ? row.data : null;
        if (!orderNumber || !d) {
          report.failed.push({ id: row.id, reason: 'Missing order id or data jsonb' });
          continue;
        }

        const existing = await tx.order.findUnique({ where: { order_number: orderNumber }, select: { id: true } });
        if (existing) {
          report.skippedExisting += 1;
          continue;
        }

        const c = d.customer || {};
        const totalAmt = Number(row.total_amount ?? d.totals?.total ?? 0);
        const subtotalAmt = Number(d.totals?.subtotal ?? totalAmt);
        if (!Number.isFinite(totalAmt) || totalAmt <= 0 || !Number.isFinite(subtotalAmt) || subtotalAmt <= 0) {
          report.failed.push({ id: orderNumber, reason: 'Invalid non-positive amount' });
          continue;
        }

        const items = Array.isArray(d.items) ? d.items : [];
        const parsedItems = [];
        let itemError = null;
        for (const it of items) {
          const isPack = it.kind === 'pack' || (it.size != null && Number(it.size) > 0);
          const qty = Number(it.qty || 0);
          const unitPrice = Number(it.unitPrice ?? it.price ?? 0);
          const lineTotal = Number(it.lineTotal ?? 0);
          if (qty <= 0 || unitPrice <= 0 || lineTotal <= 0) {
            itemError = `Invalid item amounts for slug=${it.slug || 'unknown'}`;
            break;
          }
          parsedItems.push({
            product_slug: String(it.slug || 'unknown'),
            product_name: String(it.name || it.slug || 'Product'),
            product_image: it.image ? String(it.image) : null,
            unit_type: isPack ? 'liter_container' : 'mt',
            container_size_l: isPack ? Number(it.size) : null,
            quantity: qty,
            quantity_kg: !isPack ? (it.qtyKg != null ? Number(it.qtyKg) : Math.round(qty * 1000)) : null,
            total_liters: isPack ? (it.totalLiters != null ? Number(it.totalLiters) : Number(it.size) * qty) : null,
            unit_price: unitPrice,
            line_total: lineTotal,
          });
        }
        if (itemError) {
          report.failed.push({ id: orderNumber, reason: itemError });
          continue;
        }

        if (dryRun) {
          report.migrated += 1;
          continue;
        }

        const orderStatus = mapOrderStatus(row.payment_status);
        const createdAt = row.created_at ? new Date(row.created_at) : new Date();
        const updatedAt = row.updated_at ? new Date(row.updated_at) : createdAt;

        const customer = await tx.customer.create({
          data: {
            full_name: String(c.fullName || 'Unknown Customer'),
            company: c.company ? String(c.company) : null,
            email: String(c.email || 'unknown@example.com'),
            phone: String(c.phone || 'N/A'),
            created_at: createdAt,
          },
        });

        const order = await tx.order.create({
          data: {
            order_number: orderNumber,
            customer_id: customer.id,
            ship_country: String(d.country?.code || d.country?.name || 'MY'),
            ship_address: String(c.address || 'N/A'),
            ship_city: String(c.city || 'N/A'),
            ship_postal_code: c.postalCode ? String(c.postalCode) : null,
            notes: c.notes ? String(c.notes) : null,
            env: String(d.env || 'sandbox'),
            currency: String(row.currency || d.currency || 'MYR').toUpperCase(),
            subtotal: subtotalAmt.toFixed(2),
            total_amount: totalAmt.toFixed(2),
            status: orderStatus,
            created_at: createdAt,
            updated_at: updatedAt,
            paid_at: orderStatus === 'paid' ? updatedAt : null,
            items: { create: parsedItems },
          },
        });

        const payment = await tx.payment.create({
          data: {
            order_id: order.id,
            provider: 'fiuu',
            tran_id: row.tran_id ? String(row.tran_id) : null,
            amount: totalAmt.toFixed(2),
            currency: String(row.currency || d.currency || 'MYR').toUpperCase(),
            status: mapPaymentStatus(row.payment_status),
            appcode: d.appcode ? String(d.appcode) : null,
            channel: d.channel ? String(d.channel) : null,
            paydate: d.paydate ? String(d.paydate) : null,
            error_code: d.errorCode ? String(d.errorCode) : null,
            error_desc: d.errorDesc ? String(d.errorDesc) : null,
            raw_response: null,
            created_at: createdAt,
            updated_at: updatedAt,
          },
        });

        const seenEvents = Array.isArray(d.processedEvents) ? d.processedEvents : [];
        for (const evKey of seenEvents) {
          if (!evKey) continue;
          await tx.paymentEvent.upsert({
            where: { event_key: String(evKey) },
            update: {},
            create: {
              order_id: order.id,
              payment_id: payment.id,
              event_key: String(evKey),
              source: 'migrated_legacy',
              payload: { migratedFrom: 'fiuu_orders', eventKey: String(evKey) },
              received_at: updatedAt,
            },
          });
        }

        report.migrated += 1;
      } catch (err) {
        report.failed.push({ id: row.id, reason: err?.message || 'Unknown error' });
      }
    }
  };

  if (dryRun) {
    await execute(prisma);
  } else {
    await prisma.$transaction(execute, { timeout: 30000 });
  }

  return report;
}

const isCli = process.argv[1] && process.argv[1].endsWith('migrate-fiuu-orders.mjs');
if (isCli) {
  const prisma = new PrismaClient();
  runMigration(prisma, { dryRun: DRY_RUN })
    .then((report) => {
      console.log(JSON.stringify(report, null, 2));
      return prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('Migration failed:', err?.message || err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
