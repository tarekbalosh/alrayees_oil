import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { getPrisma } from '../../../../lib/db/prisma.js';
import { getAllProductsForAdmin, mapProductRow, deriveStockStatus, PRODUCTS_CACHE_TAG } from '../../../../lib/products.js';
import { requireAdmin } from '../../../../lib/adminAuth.js';
import { STORE_CURRENCY } from '../../../../config/currency.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };
const ALLOWED_SORT = new Set(['sort_order', 'name', 'unit_price', 'stock_qty', 'category', 'updated_at']);

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const { searchParams } = new URL(request.url);
    const hasPaginationParams =
      searchParams.has('page') ||
      searchParams.has('pageSize') ||
      searchParams.has('q') ||
      searchParams.has('category') ||
      searchParams.has('status') ||
      searchParams.has('sortBy');

    if (!hasPaginationParams) {
      const products = await getAllProductsForAdmin();
      return NextResponse.json(
        {
          ok: true,
          products,
          total: products.length,
          page: 1,
          pageSize: Math.max(20, products.length),
          totalPages: 1,
        },
        { headers: NO_STORE_HEADERS },
      );
    }

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10) || 20));
    const q = (searchParams.get('q') || '').trim();
    const category = (searchParams.get('category') || 'all').trim();
    const status = (searchParams.get('status') || 'all').trim();
    const sortByRaw = (searchParams.get('sortBy') || 'sort_order').trim();
    const sortBy = ALLOWED_SORT.has(sortByRaw) ? sortByRaw : 'sort_order';
    const sortDir = searchParams.get('sortDir') === 'desc' ? 'desc' : 'asc';

    const where = {};
    if (category && category !== 'all') where.category = category;
    if (status === 'active') {
      where.is_active = true;
      where.stock_status = { not: 'out' };
    } else if (status === 'draft') {
      where.is_active = false;
    } else if (status === 'alerts') {
      where.stock_status = { in: ['low', 'out'] };
    } else if (status === 'low') {
      where.stock_status = 'low';
    } else if (status === 'out') {
      where.stock_status = 'out';
    }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    const prisma = getPrisma();
    const [total, rows] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy: [{ [sortBy]: sortDir }, { name: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return NextResponse.json(
      {
        ok: true,
        products: rows.map(mapProductRow),
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error('[API:admin/products GET] Error:', err?.message || 'Database unavailable');
    return NextResponse.json(
      { ok: false, error: 'Unable to load products from database.' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const body = await request.json();
    const isPack = body.unit === 'L' || body.unitType === 'liter_container';
    const stockQty = isPack ? Math.max(0, Math.round(Number(body.stock || 0))) : Math.max(0, Number(body.stock || 0) / 1000);
    const threshold = isPack
      ? Math.max(0, Math.round(Number(body.lowStockThreshold || 0)))
      : Math.max(0, Number(body.lowStockThreshold || 0) / 1000);
    const isActive = body.status !== 'draft';
    const stockStatus = body.status === 'out_of_stock' ? 'out' : deriveStockStatus(stockQty, threshold);
    const minOrderQty = isPack
      ? Math.max(1, Math.round(Number(body.minQty || 1)))
      : Math.max(0.001, Number(body.minQtyKg || 1000) / 1000);

    const prisma = getPrisma();
    const maxSort = await prisma.product.aggregate({ _max: { sort_order: true } });

    const created = await prisma.product.create({
      data: {
        slug: String(body.slug || '').trim(),
        name: String(body.name || '').trim(),
        category: String(body.category || 'vegetable-oils'),
        description: String(body.description || ''),
        image_path: String(body.image || '/assets/images/palm.jpg'),
        unit_type: isPack ? 'liter_container' : 'mt',
        unit_price: Number(body.price).toFixed(2),
        currency: STORE_CURRENCY,
        container_sizes_l: isPack ? (Array.isArray(body.packSizes) && body.packSizes.length ? body.packSizes : [2, 5, 16, 18, 20]) : [],
        min_order_qty: minOrderQty,
        is_active: isActive,
        stock_status: stockStatus,
        stock_qty: stockQty,
        low_stock_threshold: threshold,
        sort_order: (maxSort._max.sort_order || 0) + 1,
        details: {
          imageAlt: String(body.imageAlt || body.name || ''),
          scientific: String(body.scientific || ''),
          specs: Array.isArray(body.specs) ? body.specs : [],
          applications: Array.isArray(body.applications) ? body.applications : [],
          packaging: Array.isArray(body.packaging) ? body.packaging : [],
          certification: String(body.certification || ''),
        },
      },
    });

    revalidateTag(PRODUCTS_CACHE_TAG, 'max');
    revalidatePath('/products');
    revalidatePath('/ar/products');
    revalidatePath(`/products/${created.slug}`);
    revalidatePath(`/ar/products/${created.slug}`);
    return NextResponse.json({ ok: true, product: mapProductRow(created) }, { status: 201 });
  } catch (err) {
    const code = err?.code;
    if (code === 'P2002') {
      return NextResponse.json({ ok: false, error: 'A product with this slug already exists.' }, { status: 409 });
    }
    console.error('[API:admin/products POST] Error:', err?.message || 'Error');
    return NextResponse.json({ ok: false, error: 'Unable to create product.' }, { status: 400 });
  }
}
