// Next.js server-only product data layer with ISR/tag caching (`revalidate: 60`, tag: 'products').
import { unstable_cache } from 'next/cache';
import {
  findActiveProducts,
  findActiveProductBySlug,
  getProductsBySlugs,
  getAllProductsForAdmin,
  mapProductRow,
  deriveStockStatus,
} from './productsDb.js';

export const PRODUCTS_CACHE_TAG = 'products';

const fetchActiveProductsCached = unstable_cache(
  () => findActiveProducts(),
  ['storefront-active-products'],
  { revalidate: 60, tags: [PRODUCTS_CACHE_TAG] },
);

const fetchProductBySlugCached = unstable_cache(
  (slug) => findActiveProductBySlug(slug),
  ['storefront-product-by-slug'],
  { revalidate: 60, tags: [PRODUCTS_CACHE_TAG] },
);

export async function getActiveProducts() {
  return fetchActiveProductsCached();
}

export async function getProductBySlug(slug, { fresh = false } = {}) {
  if (!slug) return null;
  if (fresh) return findActiveProductBySlug(String(slug));
  return fetchProductBySlugCached(String(slug));
}

export { getProductsBySlugs, getAllProductsForAdmin, mapProductRow, deriveStockStatus };
