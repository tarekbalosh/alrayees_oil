#!/usr/bin/env node
// Idempotent product seed script.
// Reads existing products from data/products.js + data/pricing.js and upserts them into PostgreSQL `products` by slug.
//
// Usage:
//   node --env-file=.env.local prisma/seed.mjs --dry-run
//   npm run db:seed

import { PrismaClient } from '@prisma/client';
import { products as sourceProducts } from '../data/products.js';
import { pricing as sourcePricing, CURRENCY, PACK_SIZES_LITERS } from '../data/pricing.js';

const DRY_RUN = process.argv.includes('--dry-run');

function defaultStockFor(isPack, idx) {
  if (isPack) return { stock: 80 + ((idx * 37) % 180), threshold: 30 };
  return { stock: 40 + ((idx * 29) % 210), threshold: 25 }; // MT
}

export function prepareSeedRecords() {
  const ready = [];
  const skipped = [];

  sourceProducts.forEach((p, idx) => {
    const pr = sourcePricing[p.slug];
    const missing = [];
    if (!p.slug) missing.push('slug');
    if (!p.name) missing.push('name');
    if (!p.category) missing.push('category');
    if (!p.image) missing.push('image');
    if (!pr) missing.push('pricing entry');

    const isPack = pr?.unit === 'L';
    const unitPrice = isPack ? pr?.pricePerLiter : pr?.price;
    if (!Number.isFinite(Number(unitPrice)) || Number(unitPrice) <= 0) {
      missing.push('unit_price');
    }

    if (missing.length > 0) {
      skipped.push({ slug: p.slug || `index:${idx}`, missing });
      return;
    }

    const minOrderQty = isPack
      ? Number(pr.minQty || 1)
      : Number((pr.minQtyKg || 1000) / 1000); // stored in MT for unit_type='mt'
    const inv = defaultStockFor(isPack, idx);

    ready.push({
      slug: p.slug,
      name: p.name,
      category: p.category,
      description: p.description || '',
      image_path: p.image,
      unit_type: isPack ? 'liter_container' : 'mt',
      unit_price: Number(unitPrice).toFixed(2),
      currency: CURRENCY,
      container_sizes_l: isPack ? (pr.packSizes || PACK_SIZES_LITERS) : [],
      min_order_qty: minOrderQty,
      is_active: true,
      stock_status: 'in_stock',
      stock_qty: inv.stock,
      low_stock_threshold: inv.threshold,
      sort_order: idx + 1,
      details: {
        imageAlt: p.imageAlt || p.name,
        scientific: p.scientific || '',
        specs: Array.isArray(p.specs) ? p.specs : [],
        applications: Array.isArray(p.applications) ? p.applications : [],
        packaging: Array.isArray(p.packaging) ? p.packaging : [],
        certification: p.certification || '',
      },
    });
  });

  return { ready, skipped };
}

export async function runSeed(prisma, { dryRun = false } = {}) {
  const { ready, skipped } = prepareSeedRecords();

  if (dryRun) {
    return {
      dryRun: true,
      totalSource: sourceProducts.length,
      wouldUpsert: ready.length,
      skipped,
      preview: ready.map((r) => ({
        slug: r.slug,
        name: r.name,
        category: r.category,
        unit_type: r.unit_type,
        unit_price: `${r.unit_price} ${r.currency}`,
        container_sizes_l: r.container_sizes_l,
        min_order_qty: r.min_order_qty,
      })),
    };
  }

  let upserted = 0;
  for (const rec of ready) {
    await prisma.product.upsert({
      where: { slug: rec.slug },
      update: {
        name: rec.name,
        category: rec.category,
        description: rec.description,
        image_path: rec.image_path,
        unit_type: rec.unit_type,
        unit_price: rec.unit_price,
        currency: rec.currency,
        container_sizes_l: rec.container_sizes_l,
        min_order_qty: rec.min_order_qty,
        sort_order: rec.sort_order,
        details: rec.details,
      },
      create: rec,
    });
    upserted += 1;
  }

  const totalInDb = await prisma.product.count();
  return { dryRun: false, totalSource: sourceProducts.length, upserted, skipped, totalInDb };
}

const isCli = process.argv[1] && process.argv[1].endsWith('seed.mjs');
if (isCli) {
  const prisma = new PrismaClient();
  runSeed(prisma, { dryRun: DRY_RUN })
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      return prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('Seed failed:', err?.message || err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
