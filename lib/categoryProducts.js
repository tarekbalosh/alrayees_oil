import { getActiveProducts } from './products.js';

// Fetches active DB products for a category showcase page keyed by slug,
// sharing the storefront 'products' cache tag.
// Never invents prices: returns an empty map if DB is temporarily unreachable.
export async function getCategoryProductMap(slugs) {
  try {
    const allowed = new Set(slugs);
    const list = await getActiveProducts();
    const map = {};
    for (const p of list) {
      if (p && p.slug && allowed.has(p.slug)) {
        map[p.slug] = p;
      }
    }
    return map;
  } catch {
    return {};
  }
}
