'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  categories,
  ORDER_STATUSES,
  CATALOG_EVENT,
  readCatalogStore,
  writeCatalogStore,
  emptyCatalogStore,
  getCatalog,
  upsertProduct,
  deleteProduct,
  updateStock,
  stockState,
  formatStock,
  readOrders,
  saveOrdersList,
  updateOrderInList,
  buildSampleOrders,
  computeAnalytics,
  ordersToCsv,
  kgToMt,
  mtToKg,
} from '../../lib/admin';
import { formatMoney, describeLine } from '../../lib/store';
import ProductModal from './ProductModal';
import OrderDrawer from './OrderDrawer';
import KpiCards, { KpiCardsSkeleton } from './KpiCards';

const TABS = [
  { id: 'overview', label: 'Overview', icon: '📊', sub: 'Storefront performance, revenue & alerts' },
  { id: 'products', label: 'Products', icon: '📦', sub: 'Add, edit, price and organize your export catalogue' },
  { id: 'inventory', label: 'Inventory', icon: '🏭', sub: 'Live stock quantities & low-stock thresholds' },
  { id: 'orders', label: 'Orders', icon: '🧾', sub: 'Track demo orders, update statuses & export CSV' },
];

const STATUS_META = Object.fromEntries(ORDER_STATUSES.map((s) => [s.id, s]));
const CAT_LABELS = Object.fromEntries(categories.map((c) => [c.id, c.label]));

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);

  const [catalogStore, setCatalogStore] = useState(emptyCatalogStore);
  const [catalog, setCatalog] = useState([]);
  const [orders, setOrders] = useState([]);

  // Filters
  const [prodQuery, setProdQuery] = useState('');
  const [prodCat, setProdCat] = useState('all');
  const [prodFilter, setProdFilter] = useState('all');
  const [orderQuery, setOrderQuery] = useState('');
  const [orderStatus, setOrderStatus] = useState('all');

  // Modals / Drawers / Toast
  const [modalProduct, setModalProduct] = useState(undefined); // undefined=closed, null=new, object=edit
  const [activeOrderId, setActiveOrderId] = useState(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const showToast = useCallback((msg) => {
    clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(''), 3500);
  }, []);

  const reloadFromStorage = useCallback(async () => {
    setOrders(readOrders(localStorage));
    try {
      const res = await fetch('/api/admin/products', { cache: 'no-store' });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const data = await res.json();
      if (res.ok && data.ok && Array.isArray(data.products)) {
        setCatalog(data.products);
        return;
      }
    } catch {}
    // Fallback to local store only if DB API is unreachable
    const store = readCatalogStore(localStorage);
    setCatalogStore(store);
    setCatalog(getCatalog(localStorage));
  }, []);

  useEffect(() => {
    let active = true;
    reloadFromStorage().finally(() => { if (active) setReady(true); });
    const onStorage = () => { setOrders(readOrders(localStorage)); };
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      window.removeEventListener('storage', onStorage);
      clearTimeout(toastTimer.current);
    };
  }, [reloadFromStorage]);

  const handleSaveProduct = async (payload, isNew) => {
    try {
      const url = isNew ? '/api/admin/products' : `/api/admin/products/${encodeURIComponent(payload.slug)}`;
      const res = await fetch(url, {
        method: isNew ? 'POST' : 'PATCH',
        headers: { 'content-type': 'application/json', 'x-admin-csrf': '1' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) { window.location.href = '/admin/login'; return; }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Could not save product');
        return;
      }
      await reloadFromStorage();
      showToast(isNew ? `Product "${payload.name}" created in database` : `Product "${payload.name}" updated in database`);
      setModalProduct(undefined);
    } catch {
      showToast('Network error while saving product');
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}" from the database catalogue?`)) return;
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(product.slug)}`, {
        method: 'DELETE',
        headers: { 'x-admin-csrf': '1' },
      });
      if (res.status === 401) { window.location.href = '/admin/login'; return; }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Could not delete product');
        return;
      }
      await reloadFromStorage();
      showToast(`Product "${product.name}" deleted`);
    } catch {
      showToast('Network error while deleting product');
    }
  };

  const handleResetCatalog = () => {
    showToast('Products are managed in PostgreSQL. Run `npm run db:seed` to restore defaults.');
  };

  const handleStockChange = async (product, nextVal) => {
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(product.slug)}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-admin-csrf': '1' },
        body: JSON.stringify({ stock: nextVal }),
      });
      if (res.status === 401) { window.location.href = '/admin/login'; return; }
      const data = await res.json();
      if (res.ok && data.ok) {
        setCatalog((prev) => prev.map((p) => (p.slug === product.slug ? data.product : p)));
        showToast(`Updated stock for ${product.name}`);
      }
    } catch {
      showToast('Could not update stock');
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST', headers: { 'x-admin-csrf': '1' } });
    } catch {}
    window.location.href = '/admin/login';
  };

  const handleUpdateOrder = (id, patch) => {
    const next = updateOrderInList(orders, id, patch);
    saveOrdersList(localStorage, next);
    setOrders(next);
    showToast(`Order ${id} updated`);
  };

  const handleLoadSampleOrders = () => {
    const existingIds = new Set(orders.map((o) => o.id));
    const samples = buildSampleOrders().filter((s) => !existingIds.has(s.id));
    const merged = [...samples, ...orders];
    saveOrdersList(localStorage, merged);
    setOrders(merged);
    showToast(`Loaded ${samples.length} sample demo orders`);
  };

  const handleExportCsv = () => {
    const csv = ordersToCsv(filteredOrders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alrayees-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Orders exported to CSV');
  };

  const analytics = useMemo(() => computeAnalytics(catalog, orders), [catalog, orders]);

  const filteredProducts = useMemo(() => {
    const q = prodQuery.trim().toLowerCase();
    return catalog.filter((p) => {
      if (prodCat !== 'all' && p.category !== prodCat) return false;
      const st = stockState(p);
      if (prodFilter === 'active' && p.status !== 'active') return false;
      if (prodFilter === 'draft' && p.status !== 'draft') return false;
      if (prodFilter === 'alerts' && st !== 'low' && st !== 'out') return false;
      if (prodFilter === 'low' && st !== 'low') return false;
      if (prodFilter === 'out' && st !== 'out') return false;
      if (q && !`${p.name} ${p.slug} ${p.scientific || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catalog, prodQuery, prodCat, prodFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatus !== 'all' && o.status !== orderStatus) return false;
      if (q) {
        const hay = `${o.id} ${o.customer?.fullName || ''} ${o.customer?.company || ''} ${o.customer?.email || ''} ${o.country?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderQuery, orderStatus]);

  const activeOrder = useMemo(() => orders.find((o) => o.id === activeOrderId) || null, [orders, activeOrderId]);
  const currentTab = TABS.find((t) => t.id === tab) || TABS[0];
  const alertCount = analytics.lowStockProducts.length + analytics.outOfStockProducts.length;
  const maxCatRev = Math.max(1, ...analytics.revenueByCategory.map((c) => c.revenue));

  if (!ready) {
    return (
      <div className="adm-shell">
        <aside className="adm-sidebar" aria-hidden="true">
          <div className="adm-brand">
            <img src="/assets/images/al_rayees_sdn_bhd_logo.png" alt="" className="adm-brand-logo" />
            <div><strong>Al Rayees</strong><small>Admin Console</small></div>
          </div>
        </aside>
        <div className="adm-main">
          <header className="adm-topbar">
            <div className="adm-topbar-left">
              <div><h1>Overview</h1><p>Loading storefront metrics…</p></div>
            </div>
          </header>
          <main className="adm-content">
            <KpiCardsSkeleton />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="adm-shell">
      {menuOpen ? <div className="adm-scrim" onClick={() => setMenuOpen(false)} /> : null}

      <aside className={`adm-sidebar${menuOpen ? ' is-open' : ''}`} aria-label="Admin navigation">
        <div className="adm-brand">
          <img src="/assets/images/al_rayees_sdn_bhd_logo.png" alt="Al Rayees" className="adm-brand-logo" />
          <div>
            <strong>Al Rayees</strong>
            <small>Admin Console</small>
          </div>
        </div>

        <nav className="adm-nav">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`adm-nav-btn${tab === t.id ? ' is-active' : ''}`}
              onClick={() => { setTab(t.id); setMenuOpen(false); }}
            >
              <span aria-hidden="true">{t.icon}</span>
              <span>{t.label}</span>
              {t.id === 'orders' && analytics.pendingOrders > 0 ? (
                <span className="adm-nav-badge">{analytics.pendingOrders}</span>
              ) : null}
              {t.id === 'inventory' && alertCount > 0 ? (
                <span className="adm-nav-badge adm-nav-badge--warn">{alertCount}</span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="adm-sidebar-foot">
          <Link href="/products" className="adm-side-link"><span>Open Storefront</span><span>↗</span></Link>
          <Link href="/" className="adm-side-link"><span>Main Website</span><span>↗</span></Link>
          <button type="button" className="adm-side-link" style={{ background: 'none', border: 0, width: '100%', cursor: 'pointer', font: 'inherit' }} onClick={handleSignOut}>
            <span>Sign Out</span><span>⎋</span>
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button type="button" className="adm-menu-btn" aria-label="Toggle menu" onClick={() => setMenuOpen((o) => !o)}>☰</button>
            <div>
              <h1>{currentTab.label}</h1>
              <p>{currentTab.sub}</p>
            </div>
          </div>
          <div className="adm-topbar-actions">
            {tab === 'orders' ? (
              <>
                {orders.length === 0 ? (
                  <button type="button" className="adm-btn" onClick={handleLoadSampleOrders}>Load Sample Orders</button>
                ) : null}
                <button type="button" className="adm-btn" onClick={handleExportCsv} disabled={!filteredOrders.length}>Export CSV</button>
              </>
            ) : null}
            {tab === 'products' ? (
              <button type="button" className="adm-btn" onClick={handleResetCatalog}>Reset Defaults</button>
            ) : null}
            <button type="button" className="adm-btn adm-btn--gold" onClick={() => setModalProduct(null)}>+ Add Product</button>
          </div>
        </header>

        <main className="adm-content">
          {tab === 'overview' ? (
            <>
              <KpiCards
                analytics={analytics}
                categoryCount={categories.length}
                onOpenOrders={() => setTab('orders')}
                onOpenProducts={() => { setProdFilter('all'); setTab('products'); }}
                onOpenStockAlerts={() => {
                  if (alertCount > 0) {
                    setProdFilter('alerts');
                    setProdCat('all');
                    setProdQuery('');
                    setTab('products');
                  } else {
                    setTab('inventory');
                  }
                }}
              />

              <div className="adm-grid-2">
                <section className="adm-card">
                  <div className="adm-card-head">
                    <div>
                      <h2>Revenue by Category</h2>
                      <p>Non-cancelled orders grouped by commodity line</p>
                    </div>
                  </div>
                  <div className="adm-bars">
                    {analytics.revenueByCategory.map((c) => (
                      <div key={c.id} className="adm-bar-row">
                        <div className="adm-bar-meta">
                          <span>{c.label}</span>
                          <strong>{formatMoney(c.revenue)}</strong>
                        </div>
                        <div className="adm-bar-track">
                          <div className="adm-bar-fill" style={{ width: `${Math.max(c.revenue > 0 ? 4 : 0, (c.revenue / maxCatRev) * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="adm-card">
                  <div className="adm-card-head">
                    <div>
                      <h2>Orders by Status</h2>
                      <p>Current fulfillment pipeline</p>
                    </div>
                  </div>
                  <div className="adm-status-strip">
                    {analytics.statusCounts.map((s) => (
                      s.count > 0 ? (
                        <div
                          key={s.id}
                          className={`adm-tone-${s.tone}`}
                          style={{ width: `${(s.count / Math.max(1, analytics.totalOrders)) * 100}%` }}
                          title={`${s.label}: ${s.count}`}
                        />
                      ) : null
                    ))}
                  </div>
                  <div className="adm-status-legend">
                    {analytics.statusCounts.map((s) => (
                      <div key={s.id} className="adm-legend-item">
                        <span><span className={`adm-dot adm-tone-${s.tone}`} />{s.label}</span>
                        <strong>{s.count}</strong>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="adm-grid-2">
                <section className="adm-card">
                  <div className="adm-card-head">
                    <div>
                      <h2>Recent Orders</h2>
                      <p>Latest orders placed through the storefront</p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {orders.length === 0 ? (
                        <button type="button" className="adm-btn adm-btn--sm" onClick={handleLoadSampleOrders}>Load Samples</button>
                      ) : null}
                      <button type="button" className="adm-btn adm-btn--sm" onClick={() => setTab('orders')}>View All</button>
                    </div>
                  </div>
                  {orders.length ? (
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead>
                          <tr><th>Order</th><th>Customer</th><th>Country</th><th>Status</th><th>Total</th></tr>
                        </thead>
                        <tbody>
                          {orders.slice(0, 5).map((o) => {
                            const sm = STATUS_META[o.status] || STATUS_META.pending;
                            return (
                              <tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => setActiveOrderId(o.id)}>
                                <td className="adm-mono">{o.id}</td>
                                <td><strong>{o.customer?.fullName}</strong></td>
                                <td>{o.country?.name || '—'}</td>
                                <td><span className={`adm-pill adm-pill--${sm.tone}`}>{sm.label}</span></td>
                                <td><strong>{formatMoney(o.totals?.total || 0)}</strong></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="adm-empty">
                      <p>No orders yet. Place a demo order in the storefront or load sample orders to preview analytics.</p>
                      <button type="button" className="adm-btn adm-btn--primary adm-btn--sm" onClick={handleLoadSampleOrders}>Load Sample Orders</button>
                    </div>
                  )}
                </section>

                <section className="adm-card">
                  <div className="adm-card-head">
                    <div>
                      <h2>Top Export Destinations &amp; Alerts</h2>
                      <p>Leading countries &amp; items needing restock</p>
                    </div>
                  </div>
                  {analytics.topCountries.length ? (
                    <div className="adm-alert-list" style={{ marginBottom: '1rem' }}>
                      {analytics.topCountries.map((c) => (
                        <div key={c.code} className="adm-alert-item">
                          <div><strong>{c.name}</strong><span className="adm-muted">{c.orders} order{c.orders === 1 ? '' : 's'}</span></div>
                          <strong>{formatMoney(c.revenue)}</strong>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="adm-muted" style={{ marginBottom: '1rem' }}>Destination breakdown appears once orders exist.</p>
                  )}

                  {alertCount > 0 ? (
                    <div className="adm-alert-list">
                      {[...analytics.outOfStockProducts, ...analytics.lowStockProducts].slice(0, 4).map((p) => (
                        <div key={p.slug} className="adm-alert-item">
                          <div>
                            <strong>{p.name}</strong>
                            <span className="adm-muted">{formatStock(p)}</span>
                          </div>
                          <button
                            type="button"
                            className="adm-btn adm-btn--sm adm-btn--gold"
                            onClick={() => handleStockChange(p, p.unit === 'L' ? p.stock + 50 : p.stock + 50000)}
                          >
                            +{p.unit === 'L' ? '50' : '50 MT'}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="adm-pill adm-pill--green">✓ All inventory levels healthy</span>
                  )}
                </section>
              </div>
            </>
          ) : null}

          {tab === 'products' ? (
            <section className="adm-card">
              <div className="adm-toolbar">
                <input
                  type="search"
                  className="adm-input adm-search"
                  placeholder="Search products by name or slug…"
                  value={prodQuery}
                  onChange={(e) => setProdQuery(e.target.value)}
                />
                <select className="adm-select" value={prodCat} onChange={(e) => setProdCat(e.target.value)}>
                  <option value="all">All Categories</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
                <select className="adm-select" value={prodFilter} onChange={(e) => setProdFilter(e.target.value)}>
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="draft">Draft (Hidden)</option>
                  <option value="alerts">Low &amp; Out of Stock</option>
                  <option value="low">Low Stock Only</option>
                  <option value="out">Out of Stock Only</option>
                </select>
              </div>

              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Unit Price</th>
                      <th>Stock</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => {
                      const st = stockState(p);
                      return (
                        <tr key={p.slug}>
                          <td>
                            <div className="adm-prod-cell">
                              <img src={p.image} alt="" className="adm-thumb" />
                              <div>
                                <span className="adm-prod-name">{p.name}</span>
                                <span className="adm-muted adm-mono">{p.slug}</span>
                              </div>
                            </div>
                          </td>
                          <td><span className="adm-pill adm-pill--gray">{CAT_LABELS[p.category] || p.category}</span></td>
                          <td><strong>{formatMoney(p.price)}</strong> <span className="adm-muted" style={{ display: 'inline' }}>/ {p.unit}</span></td>
                          <td>
                            <span className={`adm-pill adm-pill--${st === 'out' ? 'red' : st === 'low' ? 'amber' : 'green'}`}>
                              {formatStock(p)}
                            </span>
                          </td>
                          <td>
                            <span className={`adm-pill adm-pill--${p.status === 'active' ? 'green' : p.status === 'draft' ? 'gray' : 'red'}`}>
                              {p.status === 'active' ? 'Active' : p.status === 'draft' ? 'Draft' : 'Out of Stock'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              <button type="button" className="adm-btn adm-btn--sm" onClick={() => setModalProduct(p)}>Edit</button>
                              <button type="button" className="adm-btn adm-btn--sm adm-btn--danger" onClick={() => handleDeleteProduct(p)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!filteredProducts.length ? (
                  <div className="adm-empty"><p>No products match the current filters.</p></div>
                ) : null}
              </div>
            </section>
          ) : null}

          {tab === 'inventory' ? (
            <section className="adm-card">
              <div className="adm-card-head">
                <div>
                  <h2>Stock &amp; Inventory Control</h2>
                  <p>Adjust container counts (oils) or metric tons (solid commodities) in real time</p>
                </div>
              </div>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Current Stock</th>
                      <th>Alert Threshold</th>
                      <th>Health</th>
                      <th>Quick Adjust</th>
                    </tr>
                  </thead>
                  <tbody>
                    {catalog.map((p) => {
                      const isPack = p.unit === 'L';
                      const st = stockState(p);
                      const displayVal = isPack ? p.stock : kgToMt(p.stock);
                      const smallStep = isPack ? 1 : 1000;
                      const bigStep = isPack ? 10 : 10000;
                      return (
                        <tr key={p.slug}>
                          <td>
                            <div className="adm-prod-cell">
                              <img src={p.image} alt="" className="adm-thumb" />
                              <div>
                                <span className="adm-prod-name">{p.name}</span>
                                <span className="adm-muted">{CAT_LABELS[p.category]}</span>
                              </div>
                            </div>
                          </td>
                          <td><strong>{formatStock(p)}</strong></td>
                          <td>{isPack ? `${p.lowStockThreshold} containers` : `${kgToMt(p.lowStockThreshold)} MT`}</td>
                          <td>
                            <span className={`adm-pill adm-pill--${st === 'out' ? 'red' : st === 'low' ? 'amber' : 'green'}`}>
                              {st === 'out' ? 'Out of Stock' : st === 'low' ? 'Low Stock' : 'In Stock'}
                            </span>
                          </td>
                          <td>
                            <div className="adm-inv-ctrl">
                              <button type="button" className="adm-btn adm-btn--sm" onClick={() => handleStockChange(p, Math.max(0, p.stock - bigStep))}>
                                −{isPack ? '10' : '10 MT'}
                              </button>
                              <button type="button" className="adm-btn adm-btn--sm" onClick={() => handleStockChange(p, Math.max(0, p.stock - smallStep))}>−</button>
                              <input
                                type="number"
                                min="0"
                                step={isPack ? '1' : '0.5'}
                                className="adm-input adm-inv-input"
                                aria-label={`Stock for ${p.name}`}
                                value={displayVal}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  if (Number.isFinite(v) && v >= 0) {
                                    handleStockChange(p, isPack ? Math.round(v) : mtToKg(v));
                                  }
                                }}
                              />
                              <button type="button" className="adm-btn adm-btn--sm" onClick={() => handleStockChange(p, p.stock + smallStep)}>+</button>
                              <button type="button" className="adm-btn adm-btn--sm adm-btn--gold" onClick={() => handleStockChange(p, p.stock + bigStep)}>
                                +{isPack ? '10' : '10 MT'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {tab === 'orders' ? (
            <section className="adm-card">
              <div className="adm-toolbar">
                <input
                  type="search"
                  className="adm-input adm-search"
                  placeholder="Search by order ID, customer, email or country…"
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                />
                <select className="adm-select" value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)}>
                  <option value="all">All Statuses</option>
                  {ORDER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>

              {filteredOrders.length ? (
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Destination</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="adm-mono"><strong>{o.id}</strong></td>
                          <td><span className="adm-muted">{new Date(o.createdAt).toLocaleDateString('en-GB')}</span></td>
                          <td>
                            <strong>{o.customer?.fullName}</strong>
                            <span className="adm-muted">{o.customer?.company || o.customer?.email}</span>
                          </td>
                          <td>{o.country?.name || '—'}</td>
                          <td>
                            {(o.items || []).slice(0, 2).map((it, i) => (
                              <span key={i} className="adm-muted" style={{ color: '#0a2419' }}>
                                {it.name}: {describeLine(it, o.unit || 'MT').shortQty}
                              </span>
                            ))}
                            {(o.items || []).length > 2 ? <span className="adm-muted">+{o.items.length - 2} more</span> : null}
                          </td>
                          <td><strong>{formatMoney(o.totals?.total || 0)}</strong></td>
                          <td>
                            <select
                              aria-label={`Status for ${o.id}`}
                              className="adm-select"
                              style={{ padding: '0.32rem 0.5rem', fontSize: '0.8rem' }}
                              value={o.status}
                              onChange={(e) => handleUpdateOrder(o.id, { status: e.target.value })}
                            >
                              {ORDER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                            </select>
                          </td>
                          <td>
                            <button type="button" className="adm-btn adm-btn--sm" onClick={() => setActiveOrderId(o.id)}>Inspect</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="adm-empty">
                  <p>{orders.length ? 'No orders match your filter.' : 'No orders recorded yet in this browser.'}</p>
                  {!orders.length ? (
                    <button type="button" className="adm-btn adm-btn--primary" onClick={handleLoadSampleOrders}>Load Sample Demo Orders</button>
                  ) : null}
                </div>
              )}
            </section>
          ) : null}
        </main>
      </div>

      {modalProduct !== undefined ? (
        <ProductModal
          product={modalProduct}
          existingSlugs={catalog.map((p) => p.slug)}
          onSave={handleSaveProduct}
          onClose={() => setModalProduct(undefined)}
        />
      ) : null}

      {activeOrder ? (
        <OrderDrawer
          order={activeOrder}
          onUpdate={handleUpdateOrder}
          onClose={() => setActiveOrderId(null)}
        />
      ) : null}

      {toast ? <div className="adm-toast" role="status" aria-live="polite">{toast}</div> : null}
    </div>
  );
}
