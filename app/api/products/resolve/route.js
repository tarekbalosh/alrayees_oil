import { NextResponse } from 'next/server';
import { getProductsBySlugs } from '../../../../lib/products.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Resolves fresh product metadata and prices from PostgreSQL by slug list.
// Browser cart stores only { slug, size, qty / qtyKg } — never prices.
export async function POST(request) {
  try {
    const body = await request.json();
    const slugs = Array.isArray(body?.slugs) ? body.slugs.slice(0, 100) : [];
    const products = await getProductsBySlugs(slugs, { activeOnly: true });
    return NextResponse.json({ ok: true, products });
  } catch (err) {
    console.error('[API:products/resolve] Error:', err?.message || 'Database unavailable');
    return NextResponse.json({ ok: false, error: 'Unable to load product prices.' }, { status: 503 });
  }
}
