import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { getPrisma } from '../../../../../lib/db/prisma.js';
import { mapProductRow, deriveStockStatus, PRODUCTS_CACHE_TAG } from '../../../../../lib/products.js';
import { requireAdmin } from '../../../../../lib/adminAuth.js';
import { deletePreviousProductImage } from '../../../../../lib/productImageUpload.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function revalidateStorefrontProduct(slug) {
  revalidateTag(PRODUCTS_CACHE_TAG, 'max');
  revalidatePath('/products');
  revalidatePath('/ar/products');
  if (slug) {
    revalidatePath(`/products/${slug}`);
    revalidatePath(`/ar/products/${slug}`);
  }
}

export async function PATCH(request, { params }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const { slug } = await params;
    const body = await request.json();
    const prisma = getPrisma();
    const existing = await prisma.product.findUnique({ where: { slug } });
    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Product not found' }, { status: 404 });
    }

    const isPack = body.unit ? body.unit === 'L' : existing.unit_type === 'liter_container';
    const data = {};

    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.category !== undefined) data.category = String(body.category);
    if (body.description !== undefined) data.description = String(body.description);
    if (body.image !== undefined) data.image_path = String(body.image);
    if (body.unit !== undefined) {
      data.unit_type = isPack ? 'liter_container' : 'mt';
      data.container_sizes_l = isPack ? (body.packSizes?.length ? body.packSizes : [2, 5, 16, 18, 20]) : [];
    }
    if (body.price !== undefined) data.unit_price = Number(body.price).toFixed(2);
    if (body.minQty !== undefined && isPack) data.min_order_qty = Math.max(1, Math.round(Number(body.minQty)));
    if (body.minQtyKg !== undefined && !isPack) data.min_order_qty = Math.max(0.001, Number(body.minQtyKg) / 1000);

    let nextStock = Number(existing.stock_qty);
    let nextThresh = Number(existing.low_stock_threshold);
    if (body.stock !== undefined) {
      nextStock = isPack ? Math.max(0, Math.round(Number(body.stock))) : Math.max(0, Number(body.stock) / 1000);
      data.stock_qty = nextStock;
    }
    if (body.lowStockThreshold !== undefined) {
      nextThresh = isPack
        ? Math.max(0, Math.round(Number(body.lowStockThreshold)))
        : Math.max(0, Number(body.lowStockThreshold) / 1000);
      data.low_stock_threshold = nextThresh;
    }

    if (body.status !== undefined) {
      if (body.status === 'draft') {
        data.is_active = false;
      } else if (body.status === 'out_of_stock') {
        data.is_active = true;
        data.stock_status = 'out';
      } else {
        data.is_active = true;
        data.stock_status = deriveStockStatus(nextStock, nextThresh);
      }
    } else if (body.stock !== undefined || body.lowStockThreshold !== undefined) {
      data.stock_status = deriveStockStatus(nextStock, nextThresh);
    }

    if (body.scientific !== undefined || body.packaging !== undefined || body.certification !== undefined) {
      const prevDetails = existing.details && typeof existing.details === 'object' ? existing.details : {};
      data.details = {
        ...prevDetails,
        ...(body.scientific !== undefined ? { scientific: String(body.scientific) } : {}),
        ...(body.packaging !== undefined ? { packaging: Array.isArray(body.packaging) ? body.packaging : [] } : {}),
        ...(body.certification !== undefined ? { certification: String(body.certification) } : {}),
      };
    }

    const previousImage = existing.image_path;
    const updated = await prisma.product.update({ where: { slug }, data });
    if (body.image !== undefined && previousImage && previousImage !== updated.image_path) {
      await deletePreviousProductImage(previousImage);
    }
    revalidateStorefrontProduct(slug);
    return NextResponse.json({ ok: true, product: mapProductRow(updated) });
  } catch (err) {
    console.error('[API:admin/products PATCH] Error:', err?.message || 'Error');
    return NextResponse.json({ ok: false, error: 'Unable to update product.' }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const { slug } = await params;
    const prisma = getPrisma();
    const existing = await prisma.product.findUnique({
      where: { slug },
      select: { image_path: true },
    });
    await prisma.product.delete({ where: { slug } });
    if (existing?.image_path) {
      await deletePreviousProductImage(existing.image_path);
    }
    revalidateStorefrontProduct(slug);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[API:admin/products DELETE] Error:', err?.message || 'Error');
    return NextResponse.json({ ok: false, error: 'Unable to delete product.' }, { status: 400 });
  }
}
