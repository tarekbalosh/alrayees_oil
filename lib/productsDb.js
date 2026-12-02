// Pure Prisma product queries (server-only, works in Next.js and Node CLI/tests).
import { getPrisma } from './db/prisma.js';

export function mapProductRow(row) {
  if (!row) return null;
  const details = row.details && typeof row.details === 'object' ? row.details : {};
  const isPack = row.unit_type === 'liter_container';
  const minOrderQty = Number(row.min_order_qty || 1);
  const stockQty = Number(row.stock_qty ?? 0);
  const lowThreshold = Number(row.low_stock_threshold ?? 0);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description || '',
    image: row.image_path || '',
    imageAlt: details.imageAlt || row.name,
    scientific: details.scientific || '',
    specs: Array.isArray(details.specs) ? details.specs : [],
    applications: Array.isArray(details.applications) ? details.applications : [],
    packaging: Array.isArray(details.packaging) ? details.packaging : [],
    certification: details.certification || '',
    i18n: details.i18n && typeof details.i18n === 'object' ? details.i18n : {},
    unitType: row.unit_type,
    unit: isPack ? 'L' : 'MT',
    price: Number(row.unit_price),
    currency: row.currency || 'MYR',
    packSizes: Array.isArray(row.container_sizes_l) ? row.container_sizes_l.map(Number) : [],
    minOrderQty,
    minQty: isPack ? Math.max(1, Math.round(minOrderQty)) : null,
    minQtyKg: isPack ? null : Math.max(1, Math.round(minOrderQty * 1000)),
    isActive: Boolean(row.is_active),
    stockStatus: row.stock_status || 'in_stock',
    status: !row.is_active ? 'draft' : row.stock_status === 'out' ? 'out_of_stock' : 'active',
    stock: isPack ? Math.round(stockQty) : Math.round(stockQty * 1000),
    stockQty,
    lowStockThreshold: isPack ? Math.round(lowThreshold) : Math.round(lowThreshold * 1000),
    lowStockThresholdRaw: lowThreshold,
    sortOrder: Number(row.sort_order || 0),
  };
}

export function deriveStockStatus(stockQty, threshold) {
  const s = Number(stockQty || 0);
  const t = Number(threshold || 0);
  if (s <= 0) return 'out';
  if (s <= t) return 'low';
  return 'in_stock';
}

export async function findActiveProducts() {
  const prisma = getPrisma();
  const rows = await prisma.product.findMany({
    where: { is_active: true },
    orderBy: [{ sort_order: 'asc' }, { name: 'asc' }],
  });
  return rows.map(mapProductRow);
}

export async function findActiveProductBySlug(slug) {
  if (!slug) return null;
  const prisma = getPrisma();
  const row = await prisma.product.findFirst({
    where: { slug: String(slug), is_active: true },
  });
  return mapProductRow(row);
}

export async function getProductsBySlugs(slugs, { activeOnly = false } = {}) {
  const unique = [...new Set((Array.isArray(slugs) ? slugs : []).filter((s) => typeof s === 'string' && s.trim()))];
  if (!unique.length) return [];
  const prisma = getPrisma();
  const rows = await prisma.product.findMany({
    where: {
      slug: { in: unique },
      ...(activeOnly ? { is_active: true } : {}),
    },
    orderBy: [{ sort_order: 'asc' }, { name: 'asc' }],
  });
  return rows.map(mapProductRow);
}

export async function getAllProductsForAdmin() {
  const prisma = getPrisma();
  const rows = await prisma.product.findMany({
    orderBy: [{ sort_order: 'asc' }, { name: 'asc' }],
  });
  return rows.map(mapProductRow);
}
