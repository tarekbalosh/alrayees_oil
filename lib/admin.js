import { products as defaultProducts, categories } from '../data/products.js';
import {
  pricing as defaultPricing,
  PACK_SIZES_LITERS,
  DEFAULT_MIN_CONTAINERS,
  DEFAULT_MIN_WEIGHT_KG,
  DENSITY_KG_PER_L,
} from '../data/pricing.js';
import { ORDERS_KEY, readJSON, writeJSON, round2, kgToMt, mtToKg } from './store.js';

export const ADMIN_CATALOG_KEY = 'alrayees_admin_catalog_v1';
export const CATALOG_EVENT = 'alrayees:catalog-updated';

export const ORDER_STATUSES = [
  { id: 'pending', label: 'Pending', tone: 'amber' },
  { id: 'confirmed', label: 'Confirmed', tone: 'blue' },
  { id: 'processing', label: 'Processing', tone: 'indigo' },
  { id: 'shipped', label: 'Shipped', tone: 'teal' },
  { id: 'delivered', label: 'Delivered', tone: 'green' },
  { id: 'cancelled', label: 'Cancelled', tone: 'red' },
];

export const PRODUCT_STATUSES = [
  { id: 'active', label: 'Active' },
  { id: 'draft', label: 'Draft (Hidden)' },
  { id: 'out_of_stock', label: 'Out of Stock' },
];

// Deterministic starter inventory per product so the dashboard has realistic stock out of the box.
function defaultStockFor(slug, isPack, idx) {
  if (isPack) {
    const qty = 80 + ((idx * 37) % 180);
    return { stock: qty, lowStockThreshold: 30 }; // containers
  }
  const tons = 40 + ((idx * 29) % 210);
  return { stock: tons * 1000, lowStockThreshold: 25000 }; // kg
}

export function buildDefaultCatalog() {
  return defaultProducts.map((p, idx) => {
    const pr = defaultPricing[p.slug] || { unit: 'MT', price: 0, minQtyKg: DEFAULT_MIN_WEIGHT_KG };
    const isPack = pr.unit === 'L';
    const inv = defaultStockFor(p.slug, isPack, idx);
    return {
      ...p,
      unit: pr.unit,
      price: isPack ? pr.pricePerLiter : pr.price,
      packSizes: isPack ? (pr.packSizes || PACK_SIZES_LITERS) : [],
      minQty: isPack ? (pr.minQty || DEFAULT_MIN_CONTAINERS) : null,
      minQtyKg: isPack ? null : (pr.minQtyKg || DEFAULT_MIN_WEIGHT_KG),
      stock: inv.stock,
      lowStockThreshold: inv.lowStockThreshold,
      status: 'active',
      isCustom: false,
    };
  });
}

export function emptyCatalogStore() {
  return { v: 1, overrides: {}, added: [], deleted: [] };
}

export function readCatalogStore(storage) {
  if (!storage) return emptyCatalogStore();
  const raw = readJSON(storage, ADMIN_CATALOG_KEY);
  if (!raw || typeof raw !== 'object') return emptyCatalogStore();
  return {
    v: 1,
    overrides: raw.overrides && typeof raw.overrides === 'object' ? raw.overrides : {},
    added: Array.isArray(raw.added) ? raw.added : [],
    deleted: Array.isArray(raw.deleted) ? raw.deleted : [],
  };
}

export function writeCatalogStore(storage, store) {
  if (!storage) return false;
  return writeJSON(storage, ADMIN_CATALOG_KEY, {
    v: 1,
    overrides: store.overrides || {},
    added: store.added || [],
    deleted: store.deleted || [],
  });
}

export function getCatalog(storage) {
  const store = readCatalogStore(storage);
  const deletedSet = new Set(store.deleted);
  const base = buildDefaultCatalog()
    .filter((p) => !deletedSet.has(p.slug))
    .map((p) => (store.overrides[p.slug] ? { ...p, ...store.overrides[p.slug], slug: p.slug, isCustom: false } : p));
  const custom = store.added
    .filter((p) => p && typeof p.slug === 'string' && !deletedSet.has(p.slug))
    .map((p) => ({ ...p, isCustom: true }));
  return [...base, ...custom];
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function stockState(product) {
  if (product.stockStatus === 'out' || product.status === 'out_of_stock' || Number(product.stock) <= 0) return 'out';
  if (product.stockStatus === 'low' || Number(product.stock) <= Number(product.lowStockThreshold || 0)) return 'low';
  return 'ok';
}

export function formatStock(product) {
  const s = Math.max(0, Number(product.stock || 0));
  if (product.unit === 'L') return `${s.toLocaleString('en-US')} containers`;
  return `${kgToMt(s).toLocaleString('en-US', { maximumFractionDigits: 2 })} MT (${s.toLocaleString('en-US')} kg)`;
}

export function validateProductForm(form, existingSlugs = [], editingSlug = null) {
  const errors = {};
  const name = String(form.name || '').trim();
  if (name.length < 2) errors.name = 'Product name must be at least 2 characters.';

  const slug = editingSlug || slugify(form.slug || name);
  if (!slug) errors.slug = 'Enter a valid product slug (letters/numbers).';
  else if (!editingSlug && existingSlugs.includes(slug)) errors.slug = 'A product with this slug already exists.';

  if (!categories.some((c) => c.id === form.category)) errors.category = 'Select a valid category.';

  const price = Number(form.price);
  if (!Number.isFinite(price) || price <= 0) errors.price = 'Enter a valid price greater than 0.';

  const stock = Number(form.stock);
  if (!Number.isFinite(stock) || stock < 0) errors.stock = 'Stock cannot be negative.';

  const threshold = Number(form.lowStockThreshold);
  if (!Number.isFinite(threshold) || threshold < 0) errors.lowStockThreshold = 'Threshold cannot be negative.';

  if (form.unit === 'L') {
    const minQty = Number(form.minQty);
    if (!Number.isFinite(minQty) || !Number.isInteger(minQty) || minQty < 1) {
      errors.minQty = 'Minimum containers must be at least 1.';
    }
  } else {
    const minMt = Number(form.minQtyMt);
    if (!Number.isFinite(minMt) || minMt <= 0) {
      errors.minQtyMt = 'Minimum order (MT) must be greater than 0.';
    }
  }

  return { ok: Object.keys(errors).length === 0, errors, slug };
}

export function upsertProduct(store, product, isNew) {
  const next = {
    v: 1,
    overrides: { ...store.overrides },
    added: [...store.added],
    deleted: store.deleted.filter((s) => s !== product.slug),
  };

  if (isNew) {
    next.added.push({ ...product, isCustom: true });
    return next;
  }

  const customIdx = next.added.findIndex((p) => p.slug === product.slug);
  if (customIdx >= 0) {
    next.added[customIdx] = { ...next.added[customIdx], ...product, isCustom: true };
  } else {
    next.overrides[product.slug] = { ...next.overrides[product.slug], ...product, isCustom: false };
  }
  return next;
}

export function deleteProduct(store, slug) {
  const next = {
    v: 1,
    overrides: { ...store.overrides },
    added: store.added.filter((p) => p.slug !== slug),
    deleted: store.deleted.includes(slug) ? [...store.deleted] : [...store.deleted, slug],
  };
  delete next.overrides[slug];
  return next;
}

export function updateStock(store, slug, newStock, currentStatus = 'active') {
  const safeStock = Math.max(0, Math.round(Number(newStock) || 0));
  const patch = { stock: safeStock };
  if (safeStock === 0 && currentStatus !== 'draft') {
    patch.status = 'out_of_stock';
  } else if (safeStock > 0 && currentStatus === 'out_of_stock') {
    patch.status = 'active';
  }
  return upsertProduct(store, { slug, ...patch }, false);
}

// Orders helpers (reads/writes the same ORDERS_KEY used by /checkout and /order-confirmation)
export function readOrders(storage) {
  if (!storage) return [];
  const list = readJSON(storage, ORDERS_KEY);
  if (!Array.isArray(list)) return [];
  return list
    .filter((o) => o && typeof o.id === 'string')
    .map((o) => ({
      ...o,
      status: ORDER_STATUSES.some((s) => s.id === o.status) ? o.status : 'pending',
      adminNote: typeof o.adminNote === 'string' ? o.adminNote : '',
    }));
}

export function saveOrdersList(storage, orders) {
  if (!storage) return false;
  return writeJSON(storage, ORDERS_KEY, orders);
}

export function updateOrderInList(orders, id, patch) {
  return orders.map((o) => (o.id === id ? { ...o, ...patch, updatedAt: new Date().toISOString() } : o));
}

export function buildSampleOrders() {
  const now = Date.now();
  const day = 86400000;
  return [
    {
      id: 'DEMO-20261124-A8K2P1',
      demo: true,
      status: 'confirmed',
      adminNote: 'Export documentation prepared.',
      createdAt: new Date(now - day * 1).toISOString(),
      customer: {
        fullName: 'Tariq Al-Mansoor',
        company: 'Gulf Food Trading LLC',
        email: 'tariq@gulffood.example',
        phone: '+971 50 412 8890',
        address: 'Jebel Ali Free Zone, Plot S204',
        city: 'Dubai',
        postalCode: '17000',
        notes: 'Require halal & phytosanitary certificates.',
      },
      country: { code: 'AE', name: 'United Arab Emirates' },
      items: [
        { slug: 'palm-oil', name: 'Palm Oil', image: '/assets/images/palm.jpg', kind: 'pack', size: 20, qty: 250, qtyKg: null, totalLiters: 5000, unitLabel: 'L', unitPrice: 0.9, lineTotal: 4500 },
        { slug: 'soybean-oil', name: 'Soybean Oil', image: '/assets/images/soya_2.jpg', kind: 'pack', size: 18, qty: 100, qtyKg: null, totalLiters: 1800, unitLabel: 'L', unitPrice: 1.06, lineTotal: 1908 },
      ],
      totals: { quantity: 6.256, subtotal: 6408, shipping: 0, tax: 0, total: 6408, quoted: true },
    },
    {
      id: 'DEMO-20261122-M4R9Q3',
      demo: true,
      status: 'shipped',
      adminNote: 'Vessel departed Port Klang.',
      createdAt: new Date(now - day * 3).toISOString(),
      customer: {
        fullName: 'Heba El-Sayed',
        company: 'Nile Delta Steel & Metals',
        email: 'procurement@niledelta.example',
        phone: '+20 10 9234 5511',
        address: '10th of Ramadan Industrial Zone B4',
        city: 'Cairo',
        postalCode: '44629',
        notes: 'Bulk container shipment preferred.',
      },
      country: { code: 'EG', name: 'Egypt' },
      items: [
        { slug: 'metal-scrap', name: 'Metal Scrap', image: '/assets/images/metal_scrap_placeholder.svg', kind: 'weight', size: null, qty: 15, qtyKg: 15000, totalLiters: null, unitLabel: 'MT', unitPrice: 730, lineTotal: 10950 },
      ],
      totals: { quantity: 15, subtotal: 10950, shipping: 0, tax: 0, total: 10950, quoted: true },
    },
    {
      id: 'DEMO-20261120-Z7V1N8',
      demo: true,
      status: 'delivered',
      adminNote: 'Delivered and signed off.',
      createdAt: new Date(now - day * 5).toISOString(),
      customer: {
        fullName: 'Kenji Takahashi',
        company: 'Kansai Agri Imports Co.',
        email: 'k.takahashi@kansaiagri.example',
        phone: '+81 6 6231 4402',
        address: 'Nanko-Kita 2-1-10, Suminoe-ku',
        city: 'Osaka',
        postalCode: '559-0034',
        notes: '',
      },
      country: { code: 'JP', name: 'Japan' },
      items: [
        { slug: 'rice', name: 'Rice', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80', kind: 'weight', size: null, qty: 8, qtyKg: 8000, totalLiters: null, unitLabel: 'MT', unitPrice: 560, lineTotal: 4480 },
        { slug: 'salt', name: 'Salt', image: '/assets/images/salt.jpg', kind: 'weight', size: null, qty: 5, qtyKg: 5000, totalLiters: null, unitLabel: 'MT', unitPrice: 95, lineTotal: 475 },
      ],
      totals: { quantity: 13, subtotal: 4955, shipping: 0, tax: 0, total: 4955, quoted: true },
    },
    {
      id: 'DEMO-20261125-P3W5L2',
      demo: true,
      status: 'pending',
      adminNote: '',
      createdAt: new Date(now - 3600000 * 4).toISOString(),
      customer: {
        fullName: 'Faisal Al-Harbi',
        company: 'Riyadh Green Farms',
        email: 'faisal@greenfarms.example',
        phone: '+966 55 881 2040',
        address: 'Al-Kharj Agricultural Road, Gate 7',
        city: 'Riyadh',
        postalCode: '11564',
        notes: 'Need quotation for CIF Dammam.',
      },
      country: { code: 'SA', name: 'Saudi Arabia' },
      items: [
        { slug: 'chemical-fertilizers', name: 'Chemical Fertilizers', image: '/assets/images/chemical_fertilizers_2.jpg', kind: 'weight', size: null, qty: 12, qtyKg: 12000, totalLiters: null, unitLabel: 'MT', unitPrice: 410, lineTotal: 4920 },
        { slug: 'olive-oil', name: 'Olive Oil', image: '/assets/images/olives.jpg', kind: 'pack', size: 5, qty: 40, qtyKg: null, totalLiters: 200, unitLabel: 'L', unitPrice: 4.42, lineTotal: 884 },
      ],
      totals: { quantity: 12.184, subtotal: 5804, shipping: 0, tax: 0, total: 5804, quoted: true },
    },
  ];
}

export function computeAnalytics(catalog, orders) {
  const nonCancelled = orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = round2(nonCancelled.reduce((s, o) => s + Number(o.totals?.total || 0), 0));
  const avgOrderValue = nonCancelled.length ? round2(totalRevenue / nonCancelled.length) : 0;
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const activeProducts = catalog.filter((p) => p.status === 'active').length;
  const lowStockProducts = catalog.filter((p) => stockState(p) === 'low');
  const outOfStockProducts = catalog.filter((p) => stockState(p) === 'out');

  // Revenue by category
  const catMap = new Map(categories.map((c) => [c.id, { id: c.id, label: c.label, revenue: 0, count: 0 }]));
  const slugToCat = new Map(catalog.map((p) => [p.slug, p.category]));
  for (const order of nonCancelled) {
    for (const item of order.items || []) {
      const catId = slugToCat.get(item.slug) || 'vegetable-oils';
      const bucket = catMap.get(catId);
      if (bucket) {
        bucket.revenue = round2(bucket.revenue + Number(item.lineTotal || 0));
        bucket.count += 1;
      }
    }
  }
  const revenueByCategory = [...catMap.values()].sort((a, b) => b.revenue - a.revenue);

  // Orders by status
  const statusCounts = ORDER_STATUSES.map((st) => ({
    ...st,
    count: orders.filter((o) => o.status === st.id).length,
  }));

  // Top countries
  const countryMap = new Map();
  for (const o of nonCancelled) {
    const code = o.country?.code || 'N/A';
    const name = o.country?.name || 'Unknown';
    const prev = countryMap.get(code) || { code, name, orders: 0, revenue: 0 };
    prev.orders += 1;
    prev.revenue = round2(prev.revenue + Number(o.totals?.total || 0));
    countryMap.set(code, prev);
  }
  const topCountries = [...countryMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 6);

  return {
    totalRevenue,
    avgOrderValue,
    totalOrders: orders.length,
    pendingOrders,
    totalProducts: catalog.length,
    activeProducts,
    lowStockProducts,
    outOfStockProducts,
    revenueByCategory,
    statusCounts,
    topCountries,
  };
}

function csvCell(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function ordersToCsv(orders) {
  const header = ['Order ID', 'Date', 'Status', 'Customer', 'Company', 'Email', 'Country', 'Items', 'Total (MYR)'];
  const rows = orders.map((o) => [
    o.id,
    o.createdAt,
    o.status,
    o.customer?.fullName || '',
    o.customer?.company || '',
    o.customer?.email || '',
    o.country?.name || '',
    (o.items || []).map((i) => `${i.name} (${i.kind === 'pack' ? `${i.qty}x${i.size}L` : `${i.qty}MT`})`).join('; '),
    Number(o.totals?.total || 0).toFixed(2),
  ]);
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}

export { categories, DENSITY_KG_PER_L, mtToKg, kgToMt };
