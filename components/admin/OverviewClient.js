'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AdminShell from './AdminShell';
import StatCard, { StatCardsSkeleton } from './ui/StatCard';
import StatusBadge from './ui/StatusBadge';
import EmptyState from './ui/EmptyState';
import Toast from './ui/Toast';
import ProductModal from './ProductModal';
import { useAdminI18n } from './AdminI18nProvider';
import {
  IconRevenue,
  IconOrders,
  IconProducts,
  IconAlert,
  IconShieldCheck,
  IconPlus,
  IconRefresh,
} from './ui/AdminIcons';
import { STORE_CURRENCY, formatCurrency, formatInteger } from '../../config/currency.js';
import { CATEGORIES } from '../../lib/storeClient.js';

const PRESETS = [
  { id: 'today', labelEn: 'Today', labelAr: 'اليوم' },
  { id: '7d', labelEn: '7 days', labelAr: '7 أيام' },
  { id: '30d', labelEn: '30 days', labelAr: '30 يوماً' },
  { id: 'this_month', labelEn: 'This month', labelAr: 'هذا الشهر' },
  { id: 'all', labelEn: 'All time', labelAr: 'كل الوقت' },
  { id: 'custom', labelEn: 'Custom', labelAr: 'مخصص' },
];

function renderMultiCurrency(entries, fallbackCurrency = STORE_CURRENCY) {
  if (!entries || entries.length === 0) {
    return formatCurrency(0, fallbackCurrency);
  }
  if (entries.length === 1) {
    return formatCurrency(entries[0].total, entries[0].currency);
  }
  return (
    <div className="adm-kpi-multi">
      <span>{formatCurrency(entries[0].total, entries[0].currency)}</span>
      {entries.slice(1).map((e) => (
        <span key={e.currency} className="adm-kpi-multi-sub">
          {formatCurrency(e.total, e.currency)}
        </span>
      ))}
    </div>
  );
}

export default function OverviewClient() {
  const router = useRouter();
  const { lang, L } = useAdminI18n();
  const [range, setRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [includeTest, setIncludeTest] = useState(false);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [existingSlugs, setExistingSlugs] = useState([]);
  const [toast, setToast] = useState({ message: '', tone: 'info' });
  const toastTimer = useRef(null);

  const showToast = useCallback((message, tone = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast({ message: '', tone: 'info' }), 3800);
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ range });
      if (range === 'custom') {
        if (customFrom) params.set('from', customFrom);
        if (customTo) params.set('to', customTo);
      }
      if (includeTest) params.set('includeTest', '1');

      const res = await fetch(`/api/admin/overview?${params.toString()}`, { cache: 'no-store' });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not load overview metrics.');
        return;
      }
      setData(json);
    } catch {
      setError('Network error while loading dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, [range, customFrom, customTo, includeTest]);

  useEffect(() => {
    loadOverview();
    return () => clearTimeout(toastTimer.current);
  }, [loadOverview]);

  const openAddProduct = async () => {
    try {
      const res = await fetch('/api/admin/products', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.ok && Array.isArray(json.products)) {
        setExistingSlugs(json.products.map((p) => p.slug));
      }
    } catch {}
    setModalOpen(true);
  };

  const handleSaveNewProduct = async (payload) => {
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-admin-csrf': '1' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || 'Could not create product', 'error');
        return;
      }
      setModalOpen(false);
      showToast(`Product "${payload.name}" created`, 'success');
      loadOverview();
    } catch {
      showToast('Network error while saving product', 'error');
    }
  };

  const handleQuickRestock = async (product) => {
    const isPack = product.unit === 'L';
    const currentUnits = isPack ? Math.round(product.stockQty) : Math.round(product.stockQty * 1000);
    const delta = isPack ? 50 : 50000;
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(product.slug)}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-admin-csrf': '1' },
        body: JSON.stringify({ stock: currentUnits + delta }),
      });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(`Restocked ${product.name} (+${isPack ? '50 containers' : '50 MT'})`, 'success');
        loadOverview();
      } else {
        showToast(json.error || 'Restock failed', 'error');
      }
    } catch {
      showToast('Network error while updating stock', 'error');
    }
  };

  const metrics = data?.metrics;
  const periodLabel = data?.dateRange?.label || 'Last 30 days';
  const alertCount = metrics ? metrics.outOfStockCount + metrics.lowStockCount : 0;
  const alertTone = metrics?.outOfStockCount > 0 ? 'danger' : metrics?.lowStockCount > 0 ? 'warn' : 'healthy';
  const activePct = metrics && metrics.totalProducts > 0
    ? Math.round((metrics.activeProducts / metrics.totalProducts) * 100)
    : 0;

  const avgOrderLine = (() => {
    if (!metrics || metrics.revenueByCurrency.length === 0) {
      return 'No paid orders in this period';
    }
    return `Avg paid order: ${metrics.revenueByCurrency
      .map((e) => formatCurrency(e.avg, e.currency))
      .join(' · ')}`;
  })();

  const maxCatTotal = metrics
    ? Math.max(1, ...metrics.revenueByCategory.map((c) => c.primaryTotal))
    : 1;

  return (
    <AdminShell
      title={L('Overview', 'نظرة عامة')}
      subtitle={L('Paid revenue, order pipeline, and live inventory health', 'الإيرادات المدفوعة، حالة الطلبات، وصحة المخزون المباشرة')}
      badges={{
        '/admin/orders': metrics?.pendingOrders || 0,
        '/admin/inventory': alertCount,
      }}
      topbarActions={
        <>
          {data?.fiuuEnv ? (
            <StatusBadge
              label={data.fiuuEnv === 'production' ? L('Fiuu Production', 'Fiuu إنتاج') : L('Fiuu Sandbox', 'Fiuu تجريبي')}
              tone={data.fiuuEnv === 'production' ? 'green' : 'amber'}
              dot
              title="Active Fiuu gateway environment (FIUU_ENV)"
            />
          ) : null}
          <button
            type="button"
            className="adm-btn adm-btn--gold"
            onClick={openAddProduct}
          >
            <IconPlus size={16} />
            <span>{L('Add Product', 'إضافة منتج')}</span>
          </button>
        </>
      }
    >
      {/* Period & Test Data Filter Bar */}
      <section className="adm-filter-bar" aria-label={L('Overview filters', 'فلاتر النظرة العامة')}>
        <div className="adm-filter-group">
          <div className="adm-seg-group" role="group" aria-label={L('Date range preset', 'الفترة الزمنية')}>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`adm-seg-btn${range === p.id ? ' is-active' : ''}`}
                aria-pressed={range === p.id}
                onClick={() => setRange(p.id)}
              >
                {lang === 'ar' ? p.labelAr : p.labelEn}
              </button>
            ))}
          </div>

          {range === 'custom' ? (
            <div className="adm-filter-group">
              <input
                type="date"
                className="adm-input"
                aria-label="Start date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
              <span className="adm-muted" style={{ display: 'inline' }}>to</span>
              <input
                type="date"
                className="adm-input"
                aria-label="End date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>
          ) : null}
        </div>

        <div className="adm-filter-group">
          <label className="adm-toggle-label">
            <input
              type="checkbox"
              checked={includeTest}
              onChange={(e) => setIncludeTest(e.target.checked)}
            />
            <span>Include test/demo orders</span>
          </label>
          {includeTest ? (
            <StatusBadge
              label="Test data"
              tone="gold"
              dot
              title="Sandbox and demo orders are included in metrics"
            />
          ) : null}
          <button
            type="button"
            className="adm-btn adm-btn--sm"
            onClick={loadOverview}
            disabled={loading}
            aria-label="Refresh overview"
          >
            <IconRefresh size={14} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {error ? (
        <div className="adm-error-box" role="alert">
          <span>{error}</span>
          <button type="button" className="adm-btn adm-btn--sm" onClick={loadOverview}>Retry</button>
        </div>
      ) : null}

      {/* 4 Uniform Stat Cards */}
      {loading && !data ? (
        <StatCardsSkeleton count={4} heroFirst />
      ) : metrics ? (
        <section className="adm-kpis" aria-label="Key store metrics">
          <StatCard
            hero
            label="Paid Revenue"
            period={periodLabel}
            icon={<IconRevenue size={20} />}
            value={renderMultiCurrency(metrics.revenueByCurrency, data?.storeCurrency)}
            sub={avgOrderLine}
            tooltip="Summed strictly from orders with PAID (success) payments in their stored currency"
            onClick={() => router.push('/admin/payments')}
          />

          <StatCard
            label="Orders"
            period={periodLabel}
            tone="amber"
            icon={<IconOrders size={20} />}
            value={formatInteger(metrics.totalOrders)}
            badge={
              metrics.pendingOrders > 0 ? (
                <StatusBadge label={`${metrics.pendingOrders} pending`} tone="amber" />
              ) : null
            }
            sub={`${formatInteger(metrics.paidOrdersCount)} paid${
              !includeTest && metrics.excludedTestCount > 0
                ? ` · ${metrics.excludedTestCount} test hidden`
                : ''
            }`}
            onClick={() => router.push('/admin/orders')}
          />

          <StatCard
            label="Active Products"
            period="Live catalogue"
            tone="green"
            icon={<IconProducts size={20} />}
            value={
              <>
                <span>{formatInteger(metrics.activeProducts)}</span>
                <span className="adm-kpi-denom"> / {formatInteger(metrics.totalProducts)}</span>
              </>
            }
            progress={activePct}
            sub={`${activePct}% active · ${CATEGORIES.length} export categories`}
            onClick={() => router.push('/admin/products')}
          />

          <StatCard
            label="Stock Alerts"
            period="Current inventory"
            tone={alertTone}
            icon={alertCount === 0 ? <IconShieldCheck size={20} /> : <IconAlert size={20} />}
            value={formatInteger(alertCount)}
            badge={
              alertCount === 0 ? (
                <StatusBadge label="All stock healthy" tone="green" />
              ) : (
                <StatusBadge
                  label={`${metrics.outOfStockCount} out · ${metrics.lowStockCount} low`}
                  tone={alertTone}
                />
              )
            }
            onClick={() => router.push('/admin/inventory')}
          />
        </section>
      ) : null}

      {/* Charts Row: Revenue by Category + Orders by Status */}
      {metrics ? (
        <div className="adm-grid-2">
          <section className="adm-card">
            <div className="adm-card-head">
              <div>
                <h2>Revenue by Category</h2>
                <p>PAID orders only · {periodLabel}</p>
              </div>
              {includeTest ? <StatusBadge label="Test data" tone="gold" /> : null}
            </div>

            {metrics.paidOrdersCount === 0 ? (
              <EmptyState
                icon={<IconRevenue size={20} />}
                title="No paid revenue in this period"
                description={
                  !includeTest && metrics.excludedTestCount > 0
                    ? `There are ${metrics.excludedTestCount} sandbox/test order(s) excluded by default. Enable "Include test/demo orders" to inspect them.`
                    : 'Category revenue appears once Fiuu confirms a paid order.'
                }
              />
            ) : (
              <div className="adm-bars">
                {metrics.revenueByCategory.map((c) => (
                  <div key={c.id} className="adm-bar-row">
                    <div className="adm-bar-meta">
                      <span>{c.label}</span>
                      <strong>
                        {c.currencies.length > 0
                          ? c.currencies.map((cur) => formatCurrency(cur.total, cur.currency)).join(' · ')
                          : formatCurrency(0, data?.storeCurrency)}
                      </strong>
                    </div>
                    <div className="adm-bar-track">
                      <div
                        className="adm-bar-fill"
                        style={{
                          width: `${c.primaryTotal > 0 ? Math.max(4, (c.primaryTotal / maxCatTotal) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="adm-card">
            <div className="adm-card-head">
              <div>
                <h2>Orders by Status</h2>
                <p>Exact breakdown of {formatInteger(metrics.totalOrders)} order(s) · {periodLabel}</p>
              </div>
            </div>

            {metrics.totalOrders === 0 ? (
              <EmptyState
                icon={<IconOrders size={20} />}
                title="No orders in this period"
                description="Order status distribution appears once orders exist in the selected range."
              />
            ) : (
              <>
                <div
                  className="adm-status-strip"
                  role="img"
                  aria-label={metrics.statusBreakdown
                    .filter((s) => s.count > 0)
                    .map((s) => `${s.label}: ${s.count} (${s.pct}%)`)
                    .join(', ')}
                >
                  {metrics.statusBreakdown
                    .filter((s) => s.count > 0)
                    .map((s) => (
                      <div
                        key={s.id}
                        className={`adm-status-seg adm-tone-${s.tone}`}
                        style={{ flexGrow: s.count, flexBasis: 0 }}
                        title={`${s.label}: ${s.count} (${s.pct}%)`}
                      />
                    ))}
                </div>

                <div className="adm-status-legend">
                  {metrics.statusBreakdown.map((s) => (
                    <div key={s.id} className="adm-legend-item">
                      <span className="adm-legend-label">
                        <span className={`adm-dot adm-tone-${s.tone}`} aria-hidden="true" />
                        <span>{s.label}</span>
                      </span>
                      <span className="adm-legend-vals">
                        <strong>{formatInteger(s.count)}</strong>
                        <span className="adm-muted" style={{ display: 'inline' }}>({s.pct}%)</span>
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      ) : null}

      {/* Bottom Row: Recent Orders + Top Destinations & Stock Alerts */}
      {metrics ? (
        <div className="adm-grid-2">
          <section className="adm-card">
            <div className="adm-card-head">
              <div>
                <h2>Recent Orders</h2>
                <p>Latest orders recorded in PostgreSQL · {periodLabel}</p>
              </div>
              <Link href="/admin/orders" className="adm-btn adm-btn--sm">View All</Link>
            </div>

            {data.recentOrders && data.recentOrders.length > 0 ? (
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Payment</th>
                      <th style={{ textAlign: 'right' }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentOrders.map((o) => (
                      <tr
                        key={o.id}
                        className="adm-row-clickable"
                        tabIndex={0}
                        onClick={() => router.push(`/admin/orders?order=${encodeURIComponent(o.orderNumber)}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            router.push(`/admin/orders?order=${encodeURIComponent(o.orderNumber)}`);
                          }
                        }}
                      >
                        <td>
                          <span className="adm-mono"><strong>{o.orderNumber}</strong></span>
                          {o.isTest ? (
                            <span style={{ marginLeft: '0.4rem' }}>
                              <StatusBadge label="Sandbox" tone="gold" />
                            </span>
                          ) : null}
                        </td>
                        <td>
                          <strong>{o.customerName}</strong>
                          <span className="adm-muted">{o.countryName}</span>
                        </td>
                        <td>
                          <StatusBadge label={o.paymentStatus} tone={o.paymentTone} />
                        </td>
                        <td style={{ textAlign: 'right' }} className="adm-num">
                          <strong>{formatCurrency(o.totalAmount, o.currency)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={<IconOrders size={20} />}
                title="No orders to display"
                description={
                  !includeTest && metrics.excludedTestCount > 0
                    ? `${metrics.excludedTestCount} sandbox/test order(s) exist in this range. Toggle "Include test/demo orders" above to view them.`
                    : 'Orders placed through checkout will appear here automatically.'
                }
              />
            )}
          </section>

          <section className="adm-card">
            <div className="adm-card-head">
              <div>
                <h2>Top Paid Destinations &amp; Stock Alerts</h2>
                <p>Export countries (PAID only) &amp; items needing restock</p>
              </div>
            </div>

            {metrics.topCountries.length > 0 ? (
              <div className="adm-alert-list" style={{ marginBottom: '1rem' }}>
                {metrics.topCountries.map((c) => (
                  <div key={c.code} className="adm-alert-item">
                    <div>
                      <strong>{c.name}</strong>
                      <span className="adm-muted">{c.orders} paid order{c.orders === 1 ? '' : 's'}</span>
                    </div>
                    <strong className="adm-num">
                      {c.currencies.map((cur) => formatCurrency(cur.total, cur.currency)).join(' · ')}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="adm-muted" style={{ marginBottom: '1rem' }}>
                Destination revenue breakdown appears once paid orders exist in this period.
              </p>
            )}

            {alertCount > 0 ? (
              <div className="adm-alert-list">
                {[...metrics.outOfStockProducts, ...metrics.lowStockProducts].slice(0, 4).map((p) => (
                  <div key={p.slug} className="adm-alert-item">
                    <div>
                      <strong>{p.name}</strong>
                      <span className="adm-muted">
                        {p.unit === 'L'
                          ? `${formatInteger(p.stockQty)} containers`
                          : `${Number(p.stockQty).toLocaleString('en-US', { maximumFractionDigits: 2 })} MT`}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="adm-btn adm-btn--sm adm-btn--gold"
                      onClick={() => handleQuickRestock(p)}
                    >
                      +{p.unit === 'L' ? '50' : '50 MT'}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <StatusBadge label="All inventory levels healthy" tone="green" dot />
            )}
          </section>
        </div>
      ) : null}

      {modalOpen ? (
        <ProductModal
          product={null}
          existingSlugs={existingSlugs}
          onSave={handleSaveNewProduct}
          onClose={() => setModalOpen(false)}
        />
      ) : null}

      <Toast
        message={toast.message}
        tone={toast.tone}
        onDismiss={() => setToast({ message: '', tone: 'info' })}
      />
    </AdminShell>
  );
}
