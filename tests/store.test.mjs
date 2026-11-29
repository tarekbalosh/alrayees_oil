import test from 'node:test';
import assert from 'node:assert/strict';
import { pricing, getPrice, getMinQty, getMinQtyKg, PACK_SIZES_LITERS } from '../data/pricing.js';
import { products, categories } from '../data/products.js';
import {
  mtToKg, kgToMt, formatWeight, validatePurchaseInput,
  sanitizeCart, addToLines, resolveItems, calcTotals, describeLine,
  toOrderItem, generateOrderId, pricePerMTEquivalent, lineKey,
} from '../lib/store.js';

test('per-liter price = MT × 0.92 / 1000 rounded to 2 decimals', () => {
  assert.equal(getPrice('soybean-oil'), 1.06);
  assert.equal(getPrice('palm-oil'), 0.9);
  assert.equal(getPrice('sunflower-oil'), 1.21);
  assert.equal(getPrice('corn-oil'), 1.15);
  assert.equal(getPrice('canola-oil'), 1.18);
  assert.equal(getPrice('olive-oil'), 4.42);
});

test('pack sizes and minimums come from data/pricing.js', () => {
  assert.deepEqual(PACK_SIZES_LITERS, [2, 5, 16, 18, 20]);
  assert.deepEqual(pricing['palm-oil'].packSizes, PACK_SIZES_LITERS);
  assert.equal(getMinQty('palm-oil'), 1);
  assert.equal(getMinQtyKg('metal-scrap'), 1000);
  assert.equal(getMinQtyKg('salt'), 1000);
});

test('kg <-> MT conversion and formatting', () => {
  assert.equal(mtToKg(1), 1000);
  assert.equal(mtToKg(2.5), 2500);
  assert.equal(mtToKg(1.456), 1456);
  assert.equal(kgToMt(2000), 2);
  assert.equal(kgToMt(2500), 2.5);
  assert.equal(formatWeight(2000), '2 MT (2,000 kg)');
  assert.equal(formatWeight(5000), '5 MT (5,000 kg)');
});

test('total liters and oil line total (10 × 18 L = 180 L)', () => {
  const [it] = resolveItems([{ slug: 'soybean-oil', size: 18, qty: 10 }]);
  assert.equal(it.totalLiters, 180);
  assert.equal(it.lineTotal, 190.8); // 180 L × 1.06
  assert.equal(it.kind, 'pack');
  assert.equal(describeLine(it).qtyHeadline, '18 L container — 10 containers = 180 L');
});

test('weight products: Metal Scrap & Salt totals from kg', () => {
  assert.equal(getPrice('metal-scrap'), 730);
  const [scrap3] = resolveItems([{ slug: 'metal-scrap', size: null, qtyKg: 3000 }]);
  assert.equal(scrap3.lineTotal, 2190);
  assert.equal(describeLine(scrap3).qtyHeadline, '3 MT (3,000 kg)');

  const [scrap25] = resolveItems([{ slug: 'metal-scrap', size: null, qtyKg: 2500 }]);
  assert.equal(scrap25.lineTotal, 1825);

  const [salt5] = resolveItems([{ slug: 'salt', size: null, qtyKg: 5000 }]);
  assert.equal(salt5.lineTotal, 475);
  assert.equal(describeLine(salt5).qtyHeadline, '5 MT (5,000 kg)');

  assert.ok(categories.some((c) => c.id === 'scrap'));
  assert.ok(products.some((p) => p.slug === 'metal-scrap' && p.category === 'scrap'));
});

test('validatePurchaseInput rejects empty, zero, negative, below-min, missing oil size', () => {
  // Oils
  assert.equal(validatePurchaseInput('soybean-oil', { size: null, qtyText: '10' }).ok, false);
  assert.equal(validatePurchaseInput('soybean-oil', { size: 18, qtyText: '' }).ok, false);
  assert.equal(validatePurchaseInput('soybean-oil', { size: 18, qtyText: '0' }).ok, false);
  assert.equal(validatePurchaseInput('soybean-oil', { size: 18, qtyText: '-3' }).ok, false);
  assert.equal(validatePurchaseInput('soybean-oil', { size: 18, qtyText: '1.5' }).ok, false);
  assert.equal(validatePurchaseInput('soybean-oil', { size: 7, qtyText: '2' }).ok, false);
  const okOil = validatePurchaseInput('soybean-oil', { size: 18, qtyText: '10' });
  assert.equal(okOil.ok, true);
  assert.equal(okOil.size, 18);
  assert.equal(okOil.qty, 10);

  // Weight (MT & kg)
  assert.equal(validatePurchaseInput('metal-scrap', { qtyText: '', unit: 'MT' }).ok, false);
  assert.equal(validatePurchaseInput('metal-scrap', { qtyText: '0', unit: 'MT' }).ok, false);
  assert.equal(validatePurchaseInput('metal-scrap', { qtyText: '-2', unit: 'MT' }).ok, false);
  assert.equal(validatePurchaseInput('metal-scrap', { qtyText: '0.5', unit: 'MT' }).ok, false);
  assert.equal(validatePurchaseInput('metal-scrap', { qtyText: '500', unit: 'kg' }).ok, false);
  assert.equal(validatePurchaseInput('metal-scrap', { qtyText: 'abc', unit: 'kg' }).ok, false);
  const okMt = validatePurchaseInput('metal-scrap', { qtyText: '2.5', unit: 'MT' });
  assert.equal(okMt.ok, true);
  assert.equal(okMt.qtyKg, 2500);
  const okKg = validatePurchaseInput('salt', { qtyText: '5000', unit: 'kg' });
  assert.equal(okKg.ok, true);
  assert.equal(okKg.qtyKg, 5000);
});

test('addToLines merges duplicates, separates oil sizes, rejects invalid/zero/negative', () => {
  let lines = [];
  lines = addToLines(lines, 'palm-oil', { size: 20, qty: 2 });
  lines = addToLines(lines, 'palm-oil', { size: 20, qty: 3 });
  lines = addToLines(lines, 'palm-oil', { size: 5, qty: 1 });
  lines = addToLines(lines, 'metal-scrap', { qtyKg: 2000 });
  lines = addToLines(lines, 'metal-scrap', { qtyKg: 1500 });
  assert.equal(lines.length, 3);
  assert.equal(lines.find((l) => l.slug === 'palm-oil' && l.size === 20).qty, 5);
  assert.equal(lines.find((l) => l.slug === 'palm-oil' && l.size === 5).qty, 1);
  assert.equal(lines.find((l) => l.slug === 'metal-scrap').qtyKg, 3500);
  assert.notEqual(lineKey('palm-oil', 20), lineKey('palm-oil', 5));

  // Invalid attempts must not modify lines
  assert.equal(addToLines(lines, 'palm-oil', { size: 20, qty: 0 }).length, 3);
  assert.equal(addToLines(lines, 'palm-oil', { size: 20, qty: -1 }).length, 3);
  assert.equal(addToLines(lines, 'palm-oil', { size: null, qty: 2 }).length, 3);
  assert.equal(addToLines(lines, 'metal-scrap', { qtyKg: 0 }).length, 3);
  assert.equal(addToLines(lines, 'metal-scrap', { qtyKg: -1000 }).length, 3);
  assert.equal(addToLines(lines, 'metal-scrap', { qtyKg: 500 }).length, 3);
});

test('sanitizeCart migrates legacy v1/v2 carts and rejects corrupt/zero/negative entries', () => {
  assert.deepEqual(sanitizeCart('garbage'), []);
  assert.deepEqual(sanitizeCart(null), []);
  const out = sanitizeCart({
    items: [
      { slug: 'palm-oil', qty: 2 },              // legacy v1 oil without size -> dropped
      { slug: 'palm-oil', size: 18, qty: 2 },
      { slug: 'palm-oil', size: 18, qty: 1 },    // merged -> 3
      { slug: 'palm-oil', size: 18, qty: 0 },    // zero -> dropped
      { slug: 'palm-oil', size: 18, qty: -5 },   // negative -> dropped
      { slug: 'palm-oil', size: 99, qty: 1 },    // invalid size -> dropped
      { slug: 'rice', qty: 4 },                  // legacy v1/v2 MT -> migrated to 4000 kg
      { slug: 'metal-scrap', qtyKg: 2500 },      // v3 kg
      { slug: 'metal-scrap', qtyKg: -1000 },     // negative -> dropped
      { slug: 'salt', qty: 0 },                  // zero -> dropped
      { slug: 'bogus', qtyKg: 2000 },
      null,
    ],
  });
  assert.deepEqual(out, [
    { slug: 'palm-oil', size: 18, qty: 3 },
    { slug: 'rice', size: null, qtyKg: 4000 },
    { slug: 'metal-scrap', size: null, qtyKg: 2500 },
  ]);
});

test('totals, order snapshot and legacy order compatibility', () => {
  const items = resolveItems([
    { slug: 'palm-oil', size: 20, qty: 10 },
    { slug: 'metal-scrap', size: null, qtyKg: 3000 },
  ]);
  const t = calcTotals(items, 'EG');
  assert.equal(t.subtotal, 2370);
  assert.equal(t.total, 2370);
  const snapOil = toOrderItem(items[0]);
  const snapScrap = toOrderItem(items[1]);
  assert.equal(describeLine(snapOil).qtyHeadline, '20 L container — 10 containers = 200 L');
  assert.equal(describeLine(snapScrap).qtyHeadline, '3 MT (3,000 kg)');
  // Legacy v1/v2 saved order item (no qtyKg)
  assert.equal(describeLine({ qty: 2, unitPrice: 560, lineTotal: 1120 }, 'MT').qtyHeadline, '2 MT (2,000 kg)');
});

test('sorting price is comparable across units; order id format', () => {
  assert.ok(Math.abs(pricePerMTEquivalent('palm-oil') - 978.26) < 0.5);
  assert.match(generateOrderId(), /^DEMO-\d{8}-[0-9A-Z]{6}$/);
});
