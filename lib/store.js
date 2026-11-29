import { products, getProductBySlug } from '../data/products.js';
import {
  getPrice, getMinQty, getMinQtyKg, getEntry, isPackProduct, getPackSizes,
  DENSITY_KG_PER_L, CURRENCY,
} from '../data/pricing.js';
import { getCountry } from '../data/countries.js';

export const CART_KEY = 'alrayees_cart_v3';
export const LEGACY_CART_KEYS = ['alrayees_cart_v2', 'alrayees_cart_v1'];
export const COUNTRY_KEY = 'alrayees_country_v1';
export const ORDERS_KEY = 'alrayees_demo_orders_v1';
export const CART_EVENT = 'alrayees:cart-updated';

export const KG_PER_MT = 1000;
export const MAX_CONTAINERS = 9999;
export const MAX_WEIGHT_KG = 9999 * KG_PER_MT;

const formatter = new Intl.NumberFormat('en-MY', { style: 'currency', currency: CURRENCY });
export const formatMoney = (n) => formatter.format(n);
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const formatNumber = (n, maxFrac = 3) => Number(n).toLocaleString('en-US', { maximumFractionDigits: maxFrac });

// Exact conversions between MT and integer kg (stored internally in kg to avoid float drift).
export function mtToKg(mt) {
  const n = Number(mt);
  if (!Number.isFinite(n)) return NaN;
  return Math.round(n * KG_PER_MT);
}

export function kgToMt(kg) {
  const n = Number(kg);
  if (!Number.isFinite(n)) return NaN;
  return Math.round(n) / KG_PER_MT;
}

export function formatWeight(qtyKg) {
  const mt = kgToMt(qtyKg);
  return `${formatNumber(mt, 3)} MT (${formatNumber(qtyKg, 0)} kg)`;
}

// A cart line is identified by product + pack size (size is null for weight products).
export const lineKey = (slug, size = null) => `${slug}|${size == null ? '' : size}`;

export function normalizeSize(slug, size) {
  if (!isPackProduct(slug)) return null;
  if (size == null || size === '') return null;
  const n = Number(size);
  return Number.isFinite(n) && getPackSizes(slug).includes(n) ? n : null;
}

// Strict validation for pack quantities (returns integer containers or null if invalid).
export function parsePackQty(slug, value) {
  if (value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n)) return null;
  const min = getMinQty(slug);
  if (n < min || n > MAX_CONTAINERS) return null;
  return n;
}

// Strict validation for weight quantities in kg (returns integer kg or null if invalid).
export function parseWeightKg(slug, valueKg) {
  if (valueKg == null || valueKg === '') return null;
  const n = Number(valueKg);
  if (!Number.isFinite(n) || n <= 0) return null;
  const kg = Math.round(n);
  const min = getMinQtyKg(slug);
  if (kg < min || kg > MAX_WEIGHT_KG) return null;
  return kg;
}

// Clamp helpers for +/- steppers.
export function clampPackQty(slug, value) {
  const min = getMinQty(slug);
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.min(MAX_CONTAINERS, Math.max(min, n));
}

export function clampWeightKg(slug, valueKg) {
  const min = getMinQtyKg(slug);
  const n = Math.round(Number(valueKg));
  if (!Number.isFinite(n)) return min;
  return Math.min(MAX_WEIGHT_KG, Math.max(min, n));
}

// Validate user input before adding to cart; returns { ok, error, size, qty, qtyKg }.
export function validatePurchaseInput(slug, { size, qtyText, unit = 'MT' }) {
  if (!getProductBySlug(slug) || getPrice(slug) == null) {
    return { ok: false, error: 'Product is not available.' };
  }
  const raw = String(qtyText ?? '').trim();

  if (isPackProduct(slug)) {
    const normSize = normalizeSize(slug, size);
    if (normSize == null) {
      return { ok: false, error: 'Please select a container size.' };
    }
    if (!raw) {
      return { ok: false, error: 'Please enter the number of containers.' };
    }
    const n = Number(raw);
    const min = getMinQty(slug);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < min) {
      return { ok: false, error: `Please enter a whole number of at least ${min} container${min === 1 ? '' : 's'}.` };
    }
    if (n > MAX_CONTAINERS) {
      return { ok: false, error: `Maximum order is ${formatNumber(MAX_CONTAINERS, 0)} containers.` };
    }
    return { ok: true, error: '', size: normSize, qty: n, qtyKg: null };
  }

  // Weight product (MT / kg)
  if (!raw) {
    return { ok: false, error: `Please enter a quantity in ${unit}.` };
  }
  const n = Number(raw);
  const minKg = getMinQtyKg(slug);
  if (!Number.isFinite(n) || n <= 0) {
    return { ok: false, error: 'Please enter a valid positive quantity.' };
  }
  const qtyKg = unit === 'kg' ? Math.round(n) : mtToKg(n);
  if (!Number.isFinite(qtyKg) || qtyKg < minKg) {
    return { ok: false, error: `Minimum order is ${formatWeight(minKg)}.` };
  }
  if (qtyKg > MAX_WEIGHT_KG) {
    return { ok: false, error: `Maximum order is ${formatWeight(MAX_WEIGHT_KG)}.` };
  }
  return { ok: true, error: '', size: null, qty: null, qtyKg };
}

export function readJSON(storage, key) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeJSON(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Stored cart (v3):
//   pack   -> { slug, size, qty }
//   weight -> { slug, size: null, qtyKg }
// Also migrates v1/v2 lines: legacy weight lines with `qty` (in MT) become `qtyKg = Math.round(qty * 1000)`;
// legacy v1 oil lines without a valid `size` are dropped safely.
export function sanitizeCart(raw) {
  const list = raw && Array.isArray(raw.items) ? raw.items : [];
  const merged = new Map();

  for (const entry of list) {
    if (!entry || typeof entry.slug !== 'string' || !getProductBySlug(entry.slug)) continue;
    if (getPrice(entry.slug) == null) continue;

    if (isPackProduct(entry.slug)) {
      const size = normalizeSize(entry.slug, entry.size);
      const qty = parsePackQty(entry.slug, entry.qty);
      if (size == null || qty == null) continue;
      const key = lineKey(entry.slug, size);
      const prev = merged.get(key);
      merged.set(key, {
        slug: entry.slug,
        size,
        qty: clampPackQty(entry.slug, (prev ? prev.qty : 0) + qty),
      });
    } else {
      // v3 uses qtyKg; v1/v2 used qty in MT
      let rawKg = null;
      if (entry.qtyKg != null) rawKg = Number(entry.qtyKg);
      else if (entry.qty != null) rawKg = mtToKg(entry.qty);
      const qtyKg = parseWeightKg(entry.slug, rawKg);
      if (qtyKg == null) continue;
      const key = lineKey(entry.slug, null);
      const prev = merged.get(key);
      merged.set(key, {
        slug: entry.slug,
        size: null,
        qtyKg: clampWeightKg(entry.slug, (prev ? prev.qtyKg : 0) + qtyKg),
      });
    }
  }
  return [...merged.values()];
}

// Add (or merge) a validated line. Rejects invalid/zero/negative quantities (returns lines unchanged).
export function addToLines(lines, slug, payload) {
  if (!getProductBySlug(slug) || getPrice(slug) == null) return lines;

  if (isPackProduct(slug)) {
    const size = normalizeSize(slug, payload?.size);
    const qty = parsePackQty(slug, payload?.qty);
    if (size == null || qty == null) return lines;
    const key = lineKey(slug, size);
    const found = lines.find((l) => lineKey(l.slug, l.size) === key);
    if (found) {
      return lines.map((l) => (l === found ? { ...l, qty: clampPackQty(slug, l.qty + qty) } : l));
    }
    return [...lines, { slug, size, qty }];
  }

  const qtyKg = parseWeightKg(slug, payload?.qtyKg);
  if (qtyKg == null) return lines;
  const key = lineKey(slug, null);
  const found = lines.find((l) => lineKey(l.slug, l.size) === key);
  if (found) {
    return lines.map((l) => (l === found ? { ...l, qtyKg: clampWeightKg(slug, l.qtyKg + qtyKg) } : l));
  }
  return [...lines, { slug, size: null, qtyKg }];
}

export function resolveItems(lines) {
  return lines.map((line) => {
    const { slug } = line;
    const product = getProductBySlug(slug);
    const price = getPrice(slug);
    if (isPackProduct(slug)) {
      const { size, qty } = line;
      const totalLiters = size * qty;
      const lineTotal = round2(price * totalLiters);
      return {
        key: lineKey(slug, size),
        slug,
        kind: 'pack',
        size,
        qty,
        qtyKg: null,
        totalLiters,
        unitLabel: 'L',
        product,
        price,
        lineTotal,
      };
    }
    const qtyKg = line.qtyKg;
    const qtyMt = kgToMt(qtyKg);
    const lineTotal = round2(price * qtyMt);
    return {
      key: lineKey(slug, null),
      slug,
      kind: 'weight',
      size: null,
      qty: qtyMt,
      qtyKg,
      totalLiters: null,
      unitLabel: 'MT',
      product,
      price,
      lineTotal,
    };
  });
}

// Weight in metric tons — basis for per-MT shipping calculations.
export function lineTonnage(item) {
  if (item.kind === 'pack') return (item.totalLiters * DENSITY_KG_PER_L) / KG_PER_MT;
  return kgToMt(item.qtyKg);
}

// Comparable "USD per MT" price, used for sorting a mixed catalogue.
export function pricePerMTEquivalent(slug) {
  const price = getPrice(slug);
  return isPackProduct(slug) ? (price * KG_PER_MT) / DENSITY_KG_PER_L : price;
}

export function calcTotals(items, countryCode) {
  const country = getCountry(countryCode);
  const quantity = items.reduce((s, i) => s + lineTonnage(i), 0);
  const subtotal = round2(items.reduce((s, i) => s + i.lineTotal, 0));
  const shipping = country ? round2(country.shippingPerUnit * quantity) : 0;
  const tax = country ? round2(subtotal * country.taxRate) : 0;
  return {
    quantity,
    subtotal,
    shipping,
    tax,
    total: round2(subtotal + shipping + tax),
    quoted: !country || (shipping === 0 && tax === 0),
  };
}

// Clear, prominent quantity & unit description for Cart, Checkout, Review, Order Confirmation,
// and legacy saved orders.
export function describeLine(item, legacyUnit = 'MT') {
  const unitPrice = item.unitPrice != null ? item.unitPrice : item.price;

  if (item.kind === 'pack' && item.size) {
    const liters = item.totalLiters != null ? item.totalLiters : item.size * item.qty;
    const containers = `${formatNumber(item.qty, 0)} container${item.qty === 1 ? '' : 's'}`;
    return {
      qtyHeadline: `${item.size} L container — ${containers} = ${formatNumber(liters, 0)} L`,
      shortQty: `${formatNumber(item.qty, 0)} × ${item.size} L (${formatNumber(liters, 0)} L)`,
      unitPriceText: `${formatMoney(unitPrice)} / L`,
    };
  }

  if (item.qtyKg != null) {
    const weightText = formatWeight(item.qtyKg);
    return {
      qtyHeadline: weightText,
      shortQty: weightText,
      unitPriceText: `${formatMoney(unitPrice)} / MT`,
    };
  }

  // Legacy v1/v2 saved orders where only `qty` (in MT) was saved
  const unit = item.unitLabel || legacyUnit;
  const qty = Number(item.qty || 0);
  const weightText = unit === 'MT' ? formatWeight(mtToKg(qty)) : `${formatNumber(qty, 2)} ${unit}`;
  return {
    qtyHeadline: weightText,
    shortQty: weightText,
    unitPriceText: `${formatMoney(unitPrice)} / ${unit}`,
  };
}

// Snapshot stored inside a demo order.
export function toOrderItem(it) {
  return {
    slug: it.slug,
    name: it.product.name,
    image: it.product.image,
    kind: it.kind,
    size: it.size,
    qty: it.qty,
    qtyKg: it.qtyKg,
    totalLiters: it.totalLiters,
    unitLabel: it.unitLabel,
    unitPrice: it.price,
    lineTotal: it.lineTotal,
  };
}

export function generateOrderId() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  let rand;
  try {
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    rand = bytes[0].toString(36).toUpperCase().padStart(6, '0').slice(-6);
  } catch {
    rand = Math.random().toString(36).slice(2, 8).toUpperCase().padStart(6, '0');
  }
  return `DEMO-${stamp}-${rand}`;
}

export function saveOrder(order) {
  const existing = readJSON(localStorage, ORDERS_KEY);
  const list = Array.isArray(existing) ? existing : [];
  return writeJSON(localStorage, ORDERS_KEY, [order, ...list].slice(0, 20));
}

export function findOrder(id) {
  const list = readJSON(localStorage, ORDERS_KEY);
  return Array.isArray(list) ? list.find((o) => o && o.id === id) || null : null;
}

export { products, getEntry };
