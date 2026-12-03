'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AdminShell from './AdminShell';
import DataTable from './ui/DataTable';
import StatusBadge from './ui/StatusBadge';
import Drawer from './ui/Drawer';
import Toast from './ui/Toast';
import { useAdminI18n } from './AdminI18nProvider';
import { IconDownload, IconExternal, IconOrders } from './ui/AdminIcons';
import { formatCurrency } from '../../config/currency.js';
import { describeLine } from '../../lib/storeClient.js';

const ORDER_STATUS_TONES = {
  pending: 'amber',
  paid: 'green',
  failed: 'red',
  cancelled: 'gray',
  refunded: 'purple',
};

function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function OrdersClient() {
  const { L } = useAdminI18n();
  const searchParams = useSearchParams();
  const initialOrderParam = searchParams.get('order') || '';

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [currencies, setCurrencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState(initialOrderParam);
  const [debouncedQuery, setDebouncedQuery] = useState(initialOrderParam);
  const [status, setStatus] = useState('all');
  const [env, setEnv] = useState('all');
  const [currency, setCurrency] = useState('all');
  const [range, setRange] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');

  // Drawer state
  const [activeOrderId, setActiveOrderId] = useState(initialOrderParam || null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [toast, setToast] = useState({ message: '', tone: 'info' });
  const toastTimer = useRef(null);

  const showToast = useCallback((message, tone = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast({ message: '', tone: 'info' }), 3600);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [query]);

  const buildParams = useCallback(
    (extra = {}) => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
        status,
        env,
        currency,
        range,
        sortBy,
        sortDir,
        ...extra,
      });
      if (debouncedQuery.trim()) params.set('q', debouncedQuery.trim());
      return params;
    },
    [page, status, env, currency, range, sortBy, sortDir, debouncedQuery],
  );

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/orders?${buildParams().toString()}`, { cache: 'no-store' });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not load orders.');
        return;
      }
      setRows(json.items || []);
      setTotal(json.total || 0);
      setTotalPages(json.totalPages || 1);
      setCurrencies(json.currencies || []);
    } catch {
      setError('Network error while loading orders.');
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    loadOrders();
    return () => clearTimeout(toastTimer.current);
  }, [loadOrders]);

  useEffect(() => {
    if (!activeOrderId) {
      setDetail(null);
      return;
    }
    let active = true;
    setDetailLoading(true);
    fetch(`/api/admin/orders/${encodeURIComponent(activeOrderId)}`, { cache: 'no-store' })
      .then(async (res) => {
        if (res.status === 401) {
          window.location.href = '/admin/login';
          return null;
        }
        return res.json();
      })
      .then((json) => {
        if (!active || !json) return;
        if (json.ok && json.order) {
          setDetail(json.order);
          setAdminNotes(json.order.adminNotes || '');
        } else {
          showToast(json.error || 'Order not found', 'error');
          setActiveOrderId(null);
        }
      })
      .catch(() => {
        if (active) showToast('Could not load order details', 'error');
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => { active = false; };
  }, [activeOrderId, showToast]);

  const handleSaveNotes = async () => {
    if (!detail) return;
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(detail.id)}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-admin-csrf': '1' },
        body: JSON.stringify({ adminNotes }),
      });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        setDetail((d) => (d ? { ...d, adminNotes: json.order.adminNotes } : d));
        showToast('Internal order notes saved', 'success');
      } else {
        showToast(json.error || 'Could not save notes', 'error');
      }
    } catch {
      showToast('Network error while saving notes', 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleExportCsv = () => {
    const url = `/api/admin/orders?${buildParams({ format: 'csv' }).toString()}`;
    window.location.href = url;
  };

  const columns = [
    {
      key: 'order_number',
      label: L('Order #', 'رقم الطلب'),
      sortable: true,
      render: (o) => (
        <div>
          <span className="adm-mono"><strong>{o.orderNumber}</strong></span>
          <div style={{ marginTop: '0.2rem', display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
            {o.isTest ? <StatusBadge label={L('Sandbox', 'تجريبي')} tone="gold" /> : null}
          </div>
        </div>
      ),
    },
    {
      key: 'created_at',
      label: L('Created', 'التاريخ'),
      sortable: true,
      render: (o) => <span className="adm-muted" style={{ color: '#243b31' }}>{fmtDateTime(o.createdAt)}</span>,
    },
    {
      key: 'customer',
      label: L('Customer', 'العميل'),
      render: (o) => (
        <div>
          <strong>{o.customerName}</strong>
          <span className="adm-muted">{o.customerCompany || o.customerEmail}</span>
        </div>
      ),
    },
    {
      key: 'destination',
      label: L('Destination', 'الوجهة'),
      render: (o) => (
        <div>
          <span>{o.countryName}</span>
          <span className="adm-muted">{o.city}</span>
        </div>
      ),
    },
    {
      key: 'status',
      label: L('Order / Payment', 'الطلب / الدفع'),
      sortable: true,
      render: (o) => (
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          <StatusBadge label={o.status.toUpperCase()} tone={ORDER_STATUS_TONES[o.status] || 'gray'} />
          <StatusBadge label={`${L('Pay:', 'الدفع:')} ${o.paymentStatus}`} tone={o.paymentTone} />
        </div>
      ),
    },
    {
      key: 'total_amount',
      label: L('Total', 'الإجمالي'),
      sortable: true,
      align: 'right',
      render: (o) => (
        <div className="adm-num">
          <strong>{formatCurrency(o.totalAmount, o.currency)}</strong>
          <span className="adm-muted">{o.currency} · {o.itemsCount} {L(o.itemsCount === 1 ? 'item' : 'items', 'عنصر')}</span>
        </div>
      ),
    },
  ];

  return (
    <AdminShell
      title={L('Orders', 'الطلبات')}
      subtitle={L('Live PostgreSQL orders synced with Fiuu payment confirmations', 'الطلبات المباشرة المتزامنة مع تأكيدات الدفع عبر Fiuu')}
      topbarActions={
        <button
          type="button"
          className="adm-btn"
          disabled={total === 0}
          onClick={handleExportCsv}
        >
          <IconDownload size={15} />
          <span>{L('Export CSV', 'تصدير CSV')}</span>
        </button>
      }
    >
      {error ? (
        <div className="adm-error-box" role="alert">
          <span>{error}</span>
          <button type="button" className="adm-btn adm-btn--sm" onClick={loadOrders}>{L('Retry', 'إعادة المحاولة')}</button>
        </div>
      ) : null}

      <section className="adm-card">
        <div className="adm-toolbar">
          <input
            type="search"
            className="adm-input adm-search"
            aria-label="Search orders"
            placeholder="Search by order #, customer, email, or country…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="adm-select"
            aria-label="Filter by order status"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
            <option value="refunded">Refunded</option>
          </select>
          <select
            className="adm-select"
            aria-label="Filter by environment"
            value={env}
            onChange={(e) => { setEnv(e.target.value); setPage(1); }}
          >
            <option value="all">All Environments</option>
            <option value="production">Production</option>
            <option value="sandbox">Sandbox</option>
          </select>
          <select
            className="adm-select"
            aria-label="Filter by date range"
            value={range}
            onChange={(e) => { setRange(e.target.value); setPage(1); }}
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="this_month">This month</option>
          </select>
          {currencies.length > 1 ? (
            <select
              className="adm-select"
              aria-label="Filter by currency"
              value={currency}
              onChange={(e) => { setCurrency(e.target.value); setPage(1); }}
            >
              <option value="all">All Currencies</option>
              {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          ) : null}
        </div>

        <DataTable
          ariaLabel="Orders table"
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={loading}
          sortBy={sortBy}
          sortDir={sortDir}
          onSort={(key, dir) => { setSortBy(key); setSortDir(dir); setPage(1); }}
          onRowClick={(o) => setActiveOrderId(o.id)}
          page={page}
          pageSize={20}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
          emptyIcon={<IconOrders size={20} />}
          emptyTitle="No orders found"
          emptyDescription="No database orders match your current search and filter criteria."
          renderMobileCard={(o) => (
            <>
              <div className="adm-mcard-row">
                <span className="adm-mono"><strong>{o.orderNumber}</strong></span>
                <StatusBadge label={o.status.toUpperCase()} tone={ORDER_STATUS_TONES[o.status] || 'gray'} />
              </div>
              <div className="adm-mcard-row">
                <span><strong>{o.customerName}</strong> · {o.countryName}</span>
                <strong className="adm-num">{formatCurrency(o.totalAmount, o.currency)}</strong>
              </div>
              <div className="adm-mcard-row">
                <span className="adm-muted">{fmtDateTime(o.createdAt)}</span>
                <div style={{ display: 'flex', gap: '0.3rem' }}>
                  {o.isTest ? <StatusBadge label="Sandbox" tone="gold" /> : null}
                  <StatusBadge label={`Pay: ${o.paymentStatus}`} tone={o.paymentTone} />
                </div>
              </div>
            </>
          )}
        />
      </section>

      <Drawer
        open={Boolean(activeOrderId)}
        title={detail ? detail.orderNumber : 'Order Details'}
        subtitle={detail ? `Created ${fmtDateTime(detail.createdAt)}` : 'Loading…'}
        headerExtra={
          detail ? (
            <StatusBadge label={detail.status.toUpperCase()} tone={ORDER_STATUS_TONES[detail.status] || 'gray'} />
          ) : null
        }
        onClose={() => setActiveOrderId(null)}
      >
        {detailLoading || !detail ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <span className="adm-skel adm-skel--val" style={{ width: '60%' }} />
            <span className="adm-skel adm-skel--cell" />
            <span className="adm-skel adm-skel--cell" />
          </div>
        ) : (
          <>
            <div className="adm-order-box">
              <h3>Order &amp; Payment Integrity</h3>
              <dl className="adm-kv-grid">
                <div className="adm-kv">
                  <dt>Environment</dt>
                  <dd><StatusBadge label={detail.env === 'production' ? 'Production' : 'Sandbox'} tone={detail.env === 'production' ? 'green' : 'amber'} /></dd>
                </div>
                <div className="adm-kv">
                  <dt>Confirmed At</dt>
                  <dd>{fmtDateTime(detail.paidAt)}</dd>
                </div>
                <div className="adm-kv">
                  <dt>Stored Currency</dt>
                  <dd>{detail.currency}</dd>
                </div>
                <div className="adm-kv">
                  <dt>Total Amount</dt>
                  <dd className="adm-num">{formatCurrency(detail.totalAmount, detail.currency)}</dd>
                </div>
              </dl>
              <p className="adm-hint" style={{ marginTop: '0.6rem' }}>
                Order payment status is read-only and controlled strictly by signed Fiuu server webhooks.
              </p>
            </div>

            <div className="adm-order-box">
              <h3>Customer &amp; Shipping Destination</h3>
              <div><strong>{detail.customer.fullName}</strong>{detail.customer.company ? ` — ${detail.customer.company}` : ''}</div>
              <div className="adm-muted" style={{ color: '#243b31', marginTop: '0.15rem' }}>
                {detail.customer.email} · {detail.customer.phone}
              </div>
              <div style={{ marginTop: '0.4rem' }}>
                {detail.customer.address}, {detail.customer.city}
                {detail.customer.postalCode ? `, ${detail.customer.postalCode}` : ''}
              </div>
              <div><strong>Destination: {detail.country.name}</strong></div>
              {detail.customer.notes ? (
                <div style={{ marginTop: '0.45rem', color: '#475569' }}>
                  <em>Customer note:</em> {detail.customer.notes}
                </div>
              ) : null}
            </div>

            <div className="adm-order-box">
              <h3>Line Items ({detail.items.length})</h3>
              <ul className="adm-order-lines">
                {detail.items.map((it) => {
                  const d = describeLine(it, 'MT');
                  return (
                    <li key={it.id}>
                      <div>
                        <strong>{it.name}</strong>
                        <span className="adm-muted" style={{ color: '#0a2419', fontWeight: 600 }}>{d.qtyHeadline}</span>
                        <span className="adm-muted">
                          {formatCurrency(it.unitPrice, detail.currency)} / {it.unitLabel}
                        </span>
                      </div>
                      <strong className="adm-num">{formatCurrency(it.lineTotal, detail.currency)}</strong>
                    </li>
                  );
                })}
              </ul>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem', fontSize: '0.96rem' }}>
                <strong>Order Total ({detail.currency})</strong>
                <strong className="adm-num">{formatCurrency(detail.totalAmount, detail.currency)}</strong>
              </div>
            </div>

            <div className="adm-order-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                <h3 style={{ margin: 0 }}>Payment Attempts ({detail.payments.length})</h3>
                <Link
                  href={`/admin/payments?q=${encodeURIComponent(detail.orderNumber)}`}
                  className="adm-btn adm-btn--sm"
                >
                  <span>View in Payments</span>
                  <IconExternal size={13} />
                </Link>
              </div>
              {detail.payments.length > 0 ? (
                <div className="adm-alert-list">
                  {detail.payments.map((p) => (
                    <div key={p.id} className="adm-alert-item">
                      <div>
                        <StatusBadge label={p.status} tone={p.tone} />
                        <span className="adm-muted adm-mono" style={{ marginTop: '0.25rem' }}>
                          {p.tranId || 'No tran_id yet'} {p.channel ? `· ${p.channel}` : ''}
                        </span>
                      </div>
                      <strong className="adm-num">{formatCurrency(p.amount, p.currency)}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="adm-muted">No payment rows recorded for this order.</p>
              )}
            </div>

            <div className="adm-field">
              <label htmlFor="adm-order-notes">Internal Admin Notes</label>
              <textarea
                id="adm-order-notes"
                rows="3"
                className="adm-textarea"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Export invoice number, vessel schedule, internal remarks…"
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.4rem' }}>
                <button
                  type="button"
                  className="adm-btn adm-btn--primary adm-btn--sm"
                  disabled={savingNotes}
                  onClick={handleSaveNotes}
                >
                  {savingNotes ? 'Saving…' : 'Save Internal Notes'}
                </button>
              </div>
            </div>
          </>
        )}
      </Drawer>

      <Toast
        message={toast.message}
        tone={toast.tone}
        onDismiss={() => setToast({ message: '', tone: 'info' })}
      />
    </AdminShell>
  );
}
