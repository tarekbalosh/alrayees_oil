// Product localisation overlay: overlays Arabic fields from DB (`product.i18n.ar`)
// and falls back to static `data/productsAr.js` by slug, then to the English value.
// For non-Arabic locales (e.g. 'en'), returns the product unchanged.
import { productsAr } from '../data/productsAr.js';

function pickString(dbVal, staticVal, fallback) {
  if (typeof dbVal === 'string' && dbVal.trim()) return dbVal;
  if (typeof staticVal === 'string' && staticVal.trim()) return staticVal;
  return fallback;
}

function pickStringArray(dbVal, staticVal, fallback) {
  if (Array.isArray(dbVal) && dbVal.length > 0) return dbVal;
  if (Array.isArray(staticVal) && staticVal.length > 0) return staticVal;
  return fallback;
}

function pickSpecs(dbVal, staticVal, fallback) {
  const valid = (arr) =>
    Array.isArray(arr) &&
    arr.length > 0 &&
    arr.every((item) => item && typeof item.label === 'string' && item.label.trim());
  if (valid(dbVal)) return dbVal;
  if (valid(staticVal)) return staticVal;
  return fallback;
}

export function localizeProduct(product, locale) {
  if (!product || locale !== 'ar') return product;

  const dbAr = product.i18n && typeof product.i18n === 'object' && product.i18n.ar && typeof product.i18n.ar === 'object'
    ? product.i18n.ar
    : {};
  const staticAr = (product.slug && productsAr[product.slug]) || {};

  return {
    ...product,
    name: pickString(dbAr.name, staticAr.name, product.name),
    description: pickString(dbAr.description, staticAr.description, product.description),
    scientific: pickString(dbAr.scientific, staticAr.scientific, product.scientific),
    specs: pickSpecs(dbAr.specs, staticAr.specs, product.specs),
    applications: pickStringArray(dbAr.applications, staticAr.applications, product.applications),
    packaging: pickStringArray(dbAr.packaging, staticAr.packaging, product.packaging),
    certification: pickString(dbAr.certification, staticAr.certification, product.certification),
    imageAlt: pickString(dbAr.imageAlt, staticAr.imageAlt, product.imageAlt),
  };
}

export function localizeProducts(list, locale) {
  if (!Array.isArray(list)) return [];
  if (locale !== 'ar') return list;
  return list.map((p) => localizeProduct(p, locale));
}
