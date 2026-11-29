// Client-safe store formatting, unit conversion, and validation helpers.
// Does NOT read prices from data/pricing.js — prices always come from DB-provided product objects.

import { getCountry } from '../data/countries.js';
import { STORE_CURRENCY } from '../config/currency.js';

export const CART_KEY = 'alrayees_cart_v3';
export const LEGACY_CART_KEYS = ['alrayees_cart_v2', 'alrayees_cart_v1'];
export const COUNTRY_KEY = 'alrayees_country_v1';
export const ORDERS_KEY = 'alrayees_demo_orders_v1';
export const CART_EVENT = 'alrayees:cart-updated';

export const CURRENCY = STORE_CURRENCY;
export const DENSITY_KG_PER_L = 0.92;
export const KG_PER_MT = 1000;
export const MAX_CONTAINERS = 9999;
export const MAX_WEIGHT_KG = 9999 * KG_PER_MT;

export const CATEGORIES = [
  { id: 'vegetable-oils', label: 'Vegetable Oils' },
  { id: 'grains-foodstuffs', label: 'Grains & Foodstuffs' },
  { id: 'agricultural-inputs', label: 'Agricultural Inputs' },
  { id: 'scrap', label: 'Scrap' },
];

export function getCategoryLabel(id) {
  return (CATEGORIES.find((c) => c.id === id) || {}).label || id || '';
}

const formatter = new Intl.NumberFormat('en-MY', { style: 'currency', currency: CURRENCY });
export const formatMoney = (n) => formatter.format(Number(n || 0));
export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const formatNumber = (n, maxFrac = 3) => Number(n).toLocaleString('en-US', { maximumFractionDigits: maxFrac });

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

export const lineKey = (slug, size = null) => `${slug}|${size == null ? '' : size}`;

export function isPackFromProduct(product) {
  return Boolean(product && (product.unitType === 'liter_container' || product.unit === 'L'));
}

export function validatePurchaseForProduct(product, { size, qtyText, unit = 'MT' }) {
  if (!product || !Number.isFinite(Number(product.price)) || Number(product.price) <= 0) {
    return { ok: false, error: 'Product is not available.' };
  }
  const raw = String(qtyText ?? '').trim();

  if (isPackFromProduct(product)) {
    const sizes = Array.isArray(product.packSizes) ? product.packSizes : [];
    const normSize = size != null && size !== '' && sizes.includes(Number(size)) ? Number(size) : null;
    if (normSize == null) return { ok: false, error: 'Please select a container size.' };
    if (!raw) return { ok: false, error: 'Please enter the number of containers.' };
    const n = Number(raw);
    const min = Math.max(1, Number(product.minQty || product.minOrderQty || 1));
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < min) {
      return { ok: false, error: `Please enter a whole number of at least ${min} container${min === 1 ? '' : 's'}.` };
    }
    if (n > MAX_CONTAINERS) {
      return { ok: false, error: `Maximum order is ${formatNumber(MAX_CONTAINERS, 0)} containers.` };
    }
    return { ok: true, error: '', size: normSize, qty: n, qtyKg: null };
  }

  if (!raw) return { ok: false, error: `Please enter a quantity in ${unit}.` };
  const n = Number(raw);
  const minKg = Math.max(1, Number(product.minQtyKg || Math.round(Number(product.minOrderQty || 1) * KG_PER_MT)));
  if (!Number.isFinite(n) || n <= 0) return { ok: false, error: 'Please enter a valid positive quantity.' };
  const qtyKg = unit === 'kg' ? Math.round(n) : mtToKg(n);
  if (!Number.isFinite(qtyKg) || qtyKg < minKg) {
    return { ok: false, error: `Minimum order is ${formatWeight(minKg)}.` };
  }
  if (qtyKg > MAX_WEIGHT_KG) {
    return { ok: false, error: `Maximum order is ${formatWeight(MAX_WEIGHT_KG)}.` };
  }
  return { ok: true, error: '', size: null, qty: null, qtyKg };
}

export function resolveItemsWithCatalog(lines, productMap) {
  const out = [];
  for (const line of lines) {
    const product = productMap[line.slug];
    if (!product || !product.isActive) continue;
    const price = Number(product.price);
    if (!Number.isFinite(price) || price <= 0) continue;

    if (isPackFromProduct(product)) {
      const size = Number(line.size);
      const qty = Math.floor(Number(line.qty));
      if (!product.packSizes.includes(size) || !Number.isFinite(qty) || qty < 1) continue;
      const totalLiters = size * qty;
      const lineTotal = round2(price * totalLiters);
      out.push({
        key: lineKey(line.slug, size),
        slug: line.slug,
        kind: 'pack',
        size,
        qty,
        qtyKg: null,
        totalLiters,
        unitLabel: 'L',
        product,
        price,
        lineTotal,
      });
    } else {
      const qtyKg = Math.round(Number(line.qtyKg));
      if (!Number.isFinite(qtyKg) || qtyKg < 1) continue;
      const qtyMt = kgToMt(qtyKg);
      const lineTotal = round2(price * qtyMt);
      out.push({
        key: lineKey(line.slug, null),
        slug: line.slug,
        kind: 'weight',
        size: null,
        qty: qtyMt,
        qtyKg,
        totalLiters: null,
        unitLabel: 'MT',
        product,
        price,
        lineTotal,
      });
    }
  }
  return out;
}

export function lineTonnage(item) {
  if (item.kind === 'pack') return (item.totalLiters * DENSITY_KG_PER_L) / KG_PER_MT;
  return kgToMt(item.qtyKg);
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

  const unit = item.unitLabel || legacyUnit;
  const qty = Number(item.qty || 0);
  const weightText = unit === 'MT' ? formatWeight(mtToKg(qty)) : `${formatNumber(qty, 2)} ${unit}`;
  return {
    qtyHeadline: weightText,
    shortQty: weightText,
    unitPriceText: `${formatMoney(unitPrice)} / ${unit}`,
  };
}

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

// Structural sanitization of raw localStorage lines (no static catalog lookup).
export function sanitizeRawCartLines(raw) {
  const list = raw && Array.isArray(raw.items) ? raw.items : [];
  const merged = new Map();
  for (const entry of list) {
    if (!entry || typeof entry.slug !== 'string' || !entry.slug.trim()) continue;
    const slug = entry.slug.trim();
    if (entry.size != null && entry.size !== '') {
      const size = Number(entry.size);
      const qty = Math.floor(Number(entry.qty));
      if (!Number.isFinite(size) || size <= 0 || !Number.isFinite(qty) || qty < 1) continue;
      const key = lineKey(slug, size);
      const prev = merged.get(key);
      merged.set(key, { slug, size, qty: Math.min(MAX_CONTAINERS, (prev ? prev.qty : 0) + qty) });
    } else {
      let rawKg = null;
      if (entry.qtyKg != null) rawKg = Math.round(Number(entry.qtyKg));
      else if (entry.qty != null) rawKg = mtToKg(entry.qty);
      if (!Number.isFinite(rawKg) || rawKg < 1) continue;
      const key = lineKey(slug, null);
      const prev = merged.get(key);
      merged.set(key, { slug, size: null, qtyKg: Math.min(MAX_WEIGHT_KG, (prev ? prev.qtyKg : 0) + rawKg) });
    }
  }
  return [...merged.values()];
}
