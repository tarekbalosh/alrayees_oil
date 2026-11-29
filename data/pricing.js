// SAMPLE (demo) prices, units and minimum order quantities — edit this single file.
// Nothing else in the app hardcodes prices, pack sizes, or minimums.
import { STORE_CURRENCY } from '../config/currency.js';

export const CURRENCY = STORE_CURRENCY;

// Approximate oil density, used ONLY to derive default per-liter prices below
// and to compute MT-equivalent weight for sorting / future per-MT shipping rules.
export const DENSITY_KG_PER_L = 0.92;

// Pack (container) sizes in liters offered for liquid (vegetable oil) products.
export const PACK_SIZES_LITERS = [2, 5, 16, 18, 20];

// Default minimum order quantities (override per product below if needed).
export const DEFAULT_MIN_CONTAINERS = 1;
export const DEFAULT_MIN_WEIGHT_KG = 1000; // 1 MT = 1,000 kg

// Default per-liter price derived from a per-MT price: MT price × 0.92 / 1000, 2 decimals.
// To override an oil price manually, replace the call with a literal, e.g.:
//   'palm-oil': { unit: 'L', pricePerLiter: 0.95, packSizes: PACK_SIZES_LITERS, minQty: 1 },
const perLiter = (pricePerMT) => Math.round(((pricePerMT * DENSITY_KG_PER_L) / 1000) * 100) / 100;

const oil = (pricePerMT, extra = {}) => ({
  unit: 'L',
  pricePerLiter: perLiter(pricePerMT),
  packSizes: PACK_SIZES_LITERS,
  minQty: DEFAULT_MIN_CONTAINERS,
  ...extra,
});

// Weight-based products (grains, foodstuffs, agricultural inputs, scrap):
// priced per MT, entered in MT or kg, stored internally in kg.
const perMT = (price, extra = {}) => ({
  unit: 'MT',
  price,
  minQtyKg: DEFAULT_MIN_WEIGHT_KG,
  ...extra,
});

export const pricing = {
  // Vegetable oils (sold in containers, priced per liter)
  'soybean-oil': oil(1150),
  'palm-oil': oil(980),
  'sunflower-oil': oil(1320),
  'corn-oil': oil(1250),
  'canola-oil': oil(1280),
  'olive-oil': oil(4800),

  // Grains & foodstuffs (sold by weight: MT / kg, stored in kg)
  rice: perMT(560),
  wheat: perMT(340),
  beans: perMT(780),
  lentils: perMT(820),
  tea: perMT(3200),
  coffee: perMT(4100),
  sugar: perMT(520),
  salt: perMT(95),

  // Agricultural inputs (sold by weight: MT / kg, stored in kg)
  'chemical-fertilizers': perMT(410),
  'organic-fertilizers': perMT(280),
  'liming-agents': perMT(60),
  herbicides: perMT(5200),
  insecticides: perMT(5600),
  fungicides: perMT(6100),

  // Scrap (sold by weight: MT / kg, stored in kg)
  'metal-scrap': perMT(730),
};

export function getEntry(slug) {
  return pricing[slug] || null;
}

// Unit price: USD per liter for packed products, USD per MT for weight products.
export function getPrice(slug) {
  const e = getEntry(slug);
  if (!e) return null;
  return e.unit === 'L' ? e.pricePerLiter : e.price;
}

export function isPackProduct(slug) {
  const e = getEntry(slug);
  return !!e && e.unit === 'L';
}

export function getPackSizes(slug) {
  const e = getEntry(slug);
  return e && e.unit === 'L' ? e.packSizes : [];
}

// Minimum containers for pack products.
export function getMinQty(slug) {
  const e = getEntry(slug);
  return e && e.minQty ? e.minQty : DEFAULT_MIN_CONTAINERS;
}

// Minimum weight in kg for weight-based products.
export function getMinQtyKg(slug) {
  const e = getEntry(slug);
  return e && e.minQtyKg ? e.minQtyKg : DEFAULT_MIN_WEIGHT_KG;
}
