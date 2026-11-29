import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDefaultCatalog,
  emptyCatalogStore,
  upsertProduct,
  deleteProduct,
  updateStock,
  stockState,
  validateProductForm,
  buildSampleOrders,
  updateOrderInList,
  computeAnalytics,
  ordersToCsv,
} from '../lib/admin.js';

test('default catalog includes all 21 products with stock and pricing', () => {
  const cat = buildDefaultCatalog();
  assert.equal(cat.length, 21);
  const palm = cat.find((p) => p.slug === 'palm-oil');
  assert.equal(palm.unit, 'L');
  assert.equal(palm.price, 0.9);
  assert.ok(palm.stock > 0);
  const scrap = cat.find((p) => p.slug === 'metal-scrap');
  assert.equal(scrap.unit, 'MT');
  assert.equal(scrap.price, 730);
});

test('validateProductForm enforces required fields and unique slugs', () => {
  const bad = validateProductForm({ name: 'A', slug: '', category: 'bad', unit: 'MT', price: -5, stock: -1, lowStockThreshold: -1, minQtyMt: 0 }, ['palm-oil']);
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.name && bad.errors.category && bad.errors.price && bad.errors.stock && bad.errors.minQtyMt);

  const dup = validateProductForm({ name: 'Palm Oil', slug: 'palm-oil', category: 'vegetable-oils', unit: 'L', price: 1.2, stock: 50, lowStockThreshold: 10, minQty: 1 }, ['palm-oil']);
  assert.equal(dup.ok, false);
  assert.ok(dup.errors.slug);

  const ok = validateProductForm({ name: 'Coconut Oil', slug: 'coconut-oil', category: 'vegetable-oils', unit: 'L', price: 2.1, stock: 50, lowStockThreshold: 10, minQty: 2 }, ['palm-oil']);
  assert.equal(ok.ok, true);
  assert.equal(ok.slug, 'coconut-oil');
});

test('product CRUD: create, edit, stock update, and delete', () => {
  let store = emptyCatalogStore();
  store = upsertProduct(store, { slug: 'coconut-oil', name: 'Coconut Oil', category: 'vegetable-oils', unit: 'L', price: 2.1, stock: 40, lowStockThreshold: 10, status: 'active' }, true);
  assert.equal(store.added.length, 1);

  store = upsertProduct(store, { slug: 'palm-oil', price: 0.99 }, false);
  assert.equal(store.overrides['palm-oil'].price, 0.99);

  store = updateStock(store, 'coconut-oil', 0, 'active');
  assert.equal(store.added[0].stock, 0);
  assert.equal(store.added[0].status, 'out_of_stock');

  // Restocking from 0 back to 80 automatically restores active status
  store = updateStock(store, 'coconut-oil', 80, 'out_of_stock');
  assert.equal(store.added[0].stock, 80);
  assert.equal(store.added[0].status, 'active');

  // Draft products stay hidden when restocked
  store = upsertProduct(store, { slug: 'palm-oil', status: 'draft', stock: 0 }, false);
  store = updateStock(store, 'palm-oil', 50, 'draft');
  assert.equal(store.overrides['palm-oil'].status, 'draft');

  store = deleteProduct(store, 'coconut-oil');
  assert.equal(store.added.length, 0);
  assert.ok(store.deleted.includes('coconut-oil'));
});

test('stockState classifies ok, low, and out', () => {
  assert.equal(stockState({ stock: 100, lowStockThreshold: 20, status: 'active' }), 'ok');
  assert.equal(stockState({ stock: 20, lowStockThreshold: 20, status: 'active' }), 'low');
  assert.equal(stockState({ stock: 0, lowStockThreshold: 20, status: 'active' }), 'out');
  assert.equal(stockState({ stock: 50, lowStockThreshold: 20, status: 'out_of_stock' }), 'out');
});

test('analytics & order status updates exclude cancelled orders from revenue', () => {
  const cat = buildDefaultCatalog();
  let orders = buildSampleOrders();
  const before = computeAnalytics(cat, orders);
  assert.equal(before.totalOrders, 4);
  assert.equal(before.totalRevenue, 28117);
  assert.equal(before.pendingOrders, 1);
  assert.ok(before.topCountries.length >= 4);

  orders = updateOrderInList(orders, orders[0].id, { status: 'cancelled' });
  const after = computeAnalytics(cat, orders);
  assert.equal(after.totalRevenue, 21709); // 28117 - 6408
});

test('ordersToCsv produces valid CSV with header and escaped rows', () => {
  const csv = ordersToCsv(buildSampleOrders());
  const lines = csv.split('\n');
  assert.equal(lines.length, 5);
  assert.ok(lines[0].startsWith('Order ID,Date,Status,'));
  assert.ok(lines[1].includes('DEMO-20261124-A8K2P1'));
});
