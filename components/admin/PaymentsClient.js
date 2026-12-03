'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AdminShell from './AdminShell';
import StatCard, { StatCardsSkeleton } from './ui/StatCard';
import DataTable from './ui/DataTable';
import StatusBadge from './ui/StatusBadge';
import Drawer from './ui/Drawer';
import Toast from './ui/Toast';
import { useAdminI18n } from './AdminI18nProvider';
import {
  IconAlert,
  IconClock,
  IconDownload,
  IconExternal,
  IconPayments,
  IconPercent,
  IconRefresh,
  IconShieldCheck,
  IconXCircle,
} from './ui/AdminIcons';
import { STORE_CURRENCY, formatCurrency, formatInteger } from '../../config/currency.js';
import { describeLine } from '../../lib/storeClient.js';

const PRESETS = [
  { id: 'today', labelEn: 'Today', labelAr: 'اليوم' },
  { id: '7d', labelEn: '7 days', labelAr: '7 أيام' },
  { id: '30d', labelEn: '30 days', labelAr: '30 يوماً' },
  { id: 'this_month', labelEn: 'This month', labelAr: 'هذا الشهر' },
  { id: 'all', labelEn: 'All time', labelAr: 'كل الوقت' },
  { id: 'custom', labelEn: 'Custom', labelAr: 'مخصص' },
];

function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

function renderCurrencyBuckets(buckets, fallbackCurrency = STORE_CURRENCY) {
  if (!buckets || buckets.length === 0) {
    return formatCurrency(0, fallbackCurrency);
  }
  if (buckets.length === 1) {
    return formatCurrency(buckets[0].total, buckets[0].currency);
  }
  return (
    <div className="adm-kpi-multi">
      <span>{formatCurrency(buckets[0].total, buckets[0].currency)}</span>
      {buckets.slice(1).map((b) => (
        <span key={b.currency} className="adm-kpi-multi-sub">
          {formatCurrency(b.total, b.currency)}
        </span>
      ))}
    </div>
  );
}

export default function PaymentsClient() {
  const { lang, L } = useAdminI18n();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [page, setPage] = useState(1);
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [status, setStatus] = useState('all');
  const [range, setRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [currency, setCurrency] = useState('all');
  const [env, setEnv] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');

  // Payment detail drawer (strictly read-only)
  const [activePaymentId, setActivePaymentId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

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
        range,
        currency,
        env,
        sortBy,
        sortDir,
        ...extra,
      });
      if (range === 'custom') {
        if (customFrom) params.set('from', customFrom);
        if (customTo) params.set('to', customTo);
      }
      if (debouncedQuery.trim()) params.set('q', debouncedQuery.trim());
      return params;
    },
    [page, status, range, customFrom, customTo, currency, env, sortBy, sortDir, debouncedQuery],
  );

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/payments?${buildParams().toString()}`, { cache: 'no-store' });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not load payments.');
        return;
      }
      setData(json);
    } catch {
      setError('Network error while loading payments.');
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    loadPayments();
    return () => clearTimeout(toastTimer.current);
  }, [loadPayments]);

  useEffect(() => {
    if (!activePaymentId) {
      setDetail(null);
      return;
    }
    let active = true;
    setDetailLoading(true);
    fetch(`/api/admin/payments/${encodeURIComponent(activePaymentId)}`, { cache: 'no-store' })
      .then(async (res) => {
        if (res.status === 401) {
          window.location.href = '/admin/login';
          return null;
        }
        return res.json();
      })
      .then((json) => {
        if (!active || !json) return;
        if (json.ok) setDetail(json);
        else {
          showToast(json.error || 'Payment not found', 'error');
          setActivePaymentId(null);
        }
      })
      .catch(() => {
        if (active) showToast('Could not load payment details', 'error');
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => { active = false; };
  }, [activePaymentId, showToast]);

  const handleExportCsv = () => {
    window.location.href = `/api/admin/payments?${buildParams({ format: 'csv' }).toString()}`;
  };

  const summary = data?.summary;
  const reconciliation = data?.reconciliation;
  const periodLabel = data?.dateRange?.label || 'Last 30 days';
  const fiuuEnv = data?.fiuuEnv || 'sandbox';

  const columns = [
    {
      key: 'orderNumber',
      label: 'Order #',
      render: (p) => (
        <div>
          <span className="adm-mono"><strong>{p.orderNumber}</strong></span>
          <div style={{ marginTop: '0.2rem' }}>
            <StatusBadge
              label={p.env === 'production' ? 'Prod' : 'Sandbox'}
              tone={p.env === 'production' ? 'green' : 'gold'}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (p) => (
        <div>
          <strong>{p.customerName}</strong>
          <span className="adm-muted">{p.customerCompany || p.customerEmail}</span>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      align: 'right',
      render: (p) => (
        <div className="adm-num">
          <strong>{formatCurrency(p.amount, p.currency)}</strong>
          <span className="adm-muted">{p.currency}</span>
        </div>
      ),
    },
    {
      key: 'tranId',
      label: 'Fiuu Tran ID',
      render: (p) => (
        <span className="adm-mono">{p.tranId || <span className="adm-muted">Pending</span>}</span>
      ),
    },
    {
      key: 'channel',
      label: 'Method / Channel',
      render: (p) => p.channel || <span className="adm-muted">—</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (p) => <StatusBadge label={p.statusLabel} tone={p.statusTone} dot />,
    },
    {
      key: 'created_at',
      label: 'Created',
      sortable: true,
      render: (p) => <span className="adm-muted" style={{ color: '#243b31' }}>{fmtDateTime(p.createdAt)}</span>,
    },
    {
      key: 'confirmedAt',
      label: 'Confirmed',
      render: (p) => <span className="adm-muted">{fmtDateTime(p.confirmedAt)}</span>,
    },
  ];

  return (
    <AdminShell
      title={L('Payments', 'المدفوعات')}
      subtitle={L('Read-only Fiuu payment ledger, webhook event timeline & reconciliation alerts', 'سجل مدفوعات Fiuu للقراءة فقط، أحداث Webhook، وتنبيهات المطابقة')}
      topbarActions={
        <>
          <StatusBadge
            label={fiuuEnv === 'production' ? L('Fiuu Production', 'Fiuu إنتاج') : L('Fiuu Sandbox', 'Fiuu تجريبي')}
            tone={fiuuEnv === 'production' ? 'green' : 'amber'}
            dot
            title="Current FIUU_ENV gateway mode"
          />
          <StatusBadge label={L('Read-only', 'للقراءة فقط')} tone="gray" title="Statuses are updated strictly by signed Fiuu webhooks" />
          <button
            type="button"
            className="adm-btn"
            disabled={!data || data.total === 0}
            onClick={handleExportCsv}
          >
            <IconDownload size={15} />
            <span>{L('Export CSV', 'تصدير CSV')}</span>
          </button>
        </>
      }
    >
      {/* Period Selector Bar */}
      <section className="adm-filter-bar" aria-label={L('Payment period selector', 'تحديد فترة المدفوعات')}>
        <div className="adm-filter-group">
          <div className="adm-seg-group" role="group" aria-label={L('Date range preset', 'الفترة الزمنية')}>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`adm-seg-btn${range === p.id ? ' is-active' : ''}`}
                aria-pressed={range === p.id}
                onClick={() => { setRange(p.id); setPage(1); }}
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
                aria-label={L('Start date', 'تاريخ البداية')}
                value={customFrom}
                onChange={(e) => { setCustomFrom(e.target.value); setPage(1); }}
              />
              <span className="adm-muted" style={{ display: 'inline' }}>{L('to', 'إلى')}</span>
              <input
                type="date"
                className="adm-input"
                aria-label={L('End date', 'تاريخ النهاية')}
                value={customTo}
                onChange={(e) => { setCustomTo(e.target.value); setPage(1); }}
              />
            </div>
          ) : null}
        </div>
        <button
          type="button"
          className="adm-btn adm-btn--sm"
          onClick={loadPayments}
          disabled={loading}
        >
          <IconRefresh size={14} />
          <span>{L('Refresh', 'تحديث')}</span>
        </button>
      </section>

      {error ? (
        <div className="adm-error-box" role="alert">
          <span>{error}</span>
          <button type="button" className="adm-btn adm-btn--sm" onClick={loadPayments}>{L('Retry', 'إعادة المحاولة')}</button>
        </div>
      ) : null}

      {/* Top Summary Cards */}
      {loading && !data ? (
        <StatCardsSkeleton count={4} heroFirst />
      ) : summary ? (
        <section
          className={`adm-kpis${summary.refundedCount > 0 ? ' adm-kpis--5' : ''}`}
          aria-label="Payment summary metrics"
        >
          <StatCard
            hero
            label="Paid (PAID)"
            period={periodLabel}
            icon={<IconShieldCheck size={20} />}
            value={renderCurrencyBuckets(summary.paidByCurrency)}
            sub={`${formatInteger(summary.paidCount)} confirmed payment${summary.paidCount === 1 ? '' : 's'}`}
          />

          <StatCard
            label="Pending"
            period={periodLabel}
            tone="amber"
            icon={<IconClock size={20} />}
            value={renderCurrencyBuckets(summary.pendingByCurrency)}
            sub={`${formatInteger(summary.pendingCount)} awaiting Fiuu confirmation`}
          />

          <StatCard
            label="Failed / Cancelled"
            period={periodLabel}
            tone="red"
            icon={<IconXCircle size={20} />}
            value={renderCurrencyBuckets(summary.failedCancelledByCurrency)}
            sub={`${formatInteger(summary.failedCancelledCount)} unsuccessful attempt${summary.failedCancelledCount === 1 ? '' : 's'}`}
          />

          {summary.refundedCount > 0 ? (
            <StatCard
              label="Refunded"
              period={periodLabel}
              tone="purple"
              icon={<IconPayments size={20} />}
              value={renderCurrencyBuckets(summary.refundedByCurrency)}
              sub={`${formatInteger(summary.refundedCount)} refunded`}
            />
          ) : null}

          <StatCard
            label="Success Rate"
            period={periodLabel}
            tone="green"
            icon={<IconPercent size={20} />}
            value={summary.successRate != null ? `${summary.successRate.toFixed(2)}%` : '—'}
            sub={
              summary.successRate != null
                ? `${formatInteger(summary.paidCount)} of ${formatInteger(summary.paidCount + summary.failedCancelledCount + summary.refundedCount)} resolved`
                : 'No resolved payment attempts yet'
            }
            tooltip="Paid divided by resolved (paid + failed/cancelled + refunded) attempts in selected period"
          />
        </section>
      ) : null}

      {/* Reconciliation Alerts ("Needs Review") — Read-only, zero auto-correction */}
      {reconciliation ? (
        <section
          className={`adm-card${reconciliation.totalAlerts > 0 ? ' adm-card--warn' : ''}`}
          aria-label="Payment reconciliation alerts"
        >
          <div className="adm-card-head">
            <div>
              <h2>Needs Review — Reconciliation Checks</h2>
              <p>Read-only integrity checks across orders, payments, and Fiuu webhooks (never auto-corrected)</p>
            </div>
            {reconciliation.totalAlerts > 0 ? (
              <StatusBadge
                label={`${reconciliation.totalAlerts} item${reconciliation.totalAlerts === 1 ? '' : 's'} need review`}
                tone="amber"
                dot
              />
            ) : (
              <StatusBadge label="No reconciliation discrepancies" tone="green" dot />
            )}
          </div>

          {reconciliation.totalAlerts > 0 ? (
            <div className="adm-reconcile-grid">
              {reconciliation.statusMismatches.length > 0 ? (
                <div className="adm-reconcile-box">
                  <h3>
                    <span>Order / Payment Status Mismatch</span>
                    <StatusBadge label={String(reconciliation.statusMismatches.length)} tone="red" />
                  </h3>
                  <ul className="adm-reconcile-list">
                    {reconciliation.statusMismatches.slice(0, 5).map((m) => (
                      <li key={`${m.orderId}-${m.kind}`}>
                        <Link href={`/admin/orders?order=${encodeURIComponent(m.orderNumber)}`} className="adm-mono">
                          <strong>{m.orderNumber}</strong>
                        </Link>{' '}
                        — {m.detail}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {reconciliation.amountCurrencyMismatches.length > 0 ? (
                <div className="adm-reconcile-box">
                  <h3>
                    <span>Amount / Currency Mismatch</span>
                    <StatusBadge label={String(reconciliation.amountCurrencyMismatches.length)} tone="red" />
                  </h3>
                  <ul className="adm-reconcile-list">
                    {reconciliation.amountCurrencyMismatches.slice(0, 5).map((m) => (
                      <li key={m.paymentId}>
                        <strong className="adm-mono">{m.orderNumber}</strong>: Payment{' '}
                        {formatCurrency(m.paymentAmount, m.paymentCurrency)} vs Order{' '}
                        {formatCurrency(m.orderAmount, m.orderCurrency)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {reconciliation.stalePendingPayments.length > 0 ? (
                <div className="adm-reconcile-box">
                  <h3>
                    <span>Pending &gt; 24 Hours</span>
                    <StatusBadge label={String(reconciliation.stalePendingPayments.length)} tone="amber" />
                  </h3>
                  <ul className="adm-reconcile-list">
                    {reconciliation.stalePendingPayments.slice(0, 5).map((s) => (
                      <li key={s.paymentId}>
                        <button
                          type="button"
                          className="adm-sort-btn adm-mono"
                          style={{ textDecoration: 'underline', color: '#0a2419' }}
                          onClick={() => setActivePaymentId(s.paymentId)}
                        >
                          {s.orderNumber}
                        </button>{' '}
                        ({formatCurrency(s.amount, s.currency)} · {s.ageHours}h old)
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {reconciliation.rejectedNotifications.count > 0 ? (
                <div className="adm-reconcile-box">
                  <h3>
                    <span>Rejected Webhook Signatures / Events</span>
                    <StatusBadge label={String(reconciliation.rejectedNotifications.count)} tone="red" />
                  </h3>
                  <ul className="adm-reconcile-list">
                    {reconciliation.rejectedNotifications.recentTimestamps.slice(0, 5).map((ev, idx) => (
                      <li key={idx}>
                        <span>{ev.reason}</span> ({ev.source}) · {fmtDateTime(ev.receivedAt)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {reconciliation.ordersWithoutPayments.length > 0 ? (
                <div className="adm-reconcile-box">
                  <h3>
                    <span>Orders Without Payment Record</span>
                    <StatusBadge label={String(reconciliation.ordersWithoutPayments.length)} tone="amber" />
                  </h3>
                  <ul className="adm-reconcile-list">
                    {reconciliation.ordersWithoutPayments.slice(0, 5).map((o) => (
                      <li key={o.orderId}>
                        <Link href={`/admin/orders?order=${encodeURIComponent(o.orderNumber)}`} className="adm-mono">
                          <strong>{o.orderNumber}</strong>
                        </Link>{' '}
                        ({formatCurrency(o.amount, o.currency)})
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Payments Data Table */}
      <section className="adm-card">
        <div className="adm-toolbar">
          <input
            type="search"
            className="adm-input adm-search"
            aria-label="Search payments"
            placeholder="Search by order #, customer, or Fiuu tran_id…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="adm-select"
            aria-label="Filter by payment status"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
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
          {(data?.currencies || []).length > 1 ? (
            <select
              className="adm-select"
              aria-label="Filter by currency"
              value={currency}
              onChange={(e) => { setCurrency(e.target.value); setPage(1); }}
            >
              <option value="all">All Currencies</option>
              {data.currencies.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          ) : null}
        </div>

        <DataTable
          ariaLabel="Payments ledger"
          columns={columns}
          rows={data?.items || []}
          rowKey="id"
          loading={loading}
          sortBy={sortBy}
          sortDir={sortDir}
          onSort={(key, dir) => { setSortBy(key); setSortDir(dir); setPage(1); }}
          onRowClick={(p) => setActivePaymentId(p.id)}
          page={page}
          pageSize={20}
          total={data?.total || 0}
          totalPages={data?.totalPages || 1}
          onPageChange={setPage}
          emptyIcon={<IconPayments size={20} />}
          emptyTitle="No payment records found"
          emptyDescription="Payments created during Fiuu checkout and confirmed by webhooks will appear here."
          renderMobileCard={(p) => (
            <>
              <div className="adm-mcard-row">
                <span className="adm-mono"><strong>{p.orderNumber}</strong></span>
                <StatusBadge label={p.statusLabel} tone={p.statusTone} dot />
              </div>
              <div className="adm-mcard-row">
                <span>{p.customerName}</span>
                <strong className="adm-num">{formatCurrency(p.amount, p.currency)}</strong>
              </div>
              <div className="adm-mcard-row">
                <span className="adm-muted adm-mono">{p.tranId || 'No tran_id'}</span>
                <span className="adm-muted">{fmtDateTime(p.createdAt)}</span>
              </div>
            </>
          )}
        />
      </section>

      {/* Payment Detail Drawer (Strictly Read-Only, Redacted Payloads) */}
      <Drawer
        open={Boolean(activePaymentId)}
        title={detail?.order ? `Payment · ${detail.order.orderNumber}` : 'Payment Details'}
        subtitle={detail?.payment ? `Created ${fmtDateTime(detail.payment.createdAt)}` : 'Loading…'}
        headerExtra={
          detail?.payment ? (
            <StatusBadge label={detail.payment.statusLabel} tone={detail.payment.statusTone} dot />
          ) : null
        }
        onClose={() => setActivePaymentId(null)}
      >
        {detailLoading || !detail ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <span className="adm-skel adm-skel--val" style={{ width: '55%' }} />
            <span className="adm-skel adm-skel--cell" />
            <span className="adm-skel adm-skel--cell" />
          </div>
        ) : (
          <>
            <div className="adm-order-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <h3 style={{ margin: 0 }}>Transaction Summary</h3>
                {detail.order ? (
                  <Link
                    href={`/admin/orders?order=${encodeURIComponent(detail.order.orderNumber)}`}
                    className="adm-btn adm-btn--sm"
                  >
                    <span>Open Order</span>
                    <IconExternal size={13} />
                  </Link>
                ) : null}
              </div>
              <dl className="adm-kv-grid">
                <div className="adm-kv">
                  <dt>Amount &amp; Currency</dt>
                  <dd className="adm-num">{formatCurrency(detail.payment.amount, detail.payment.currency)} ({detail.payment.currency})</dd>
                </div>
                <div className="adm-kv">
                  <dt>Fiuu Tran ID</dt>
                  <dd className="adm-mono">{detail.payment.tranId || '—'}</dd>
                </div>
                <div className="adm-kv">
                  <dt>Channel / Method</dt>
                  <dd>{detail.payment.channel || '—'}</dd>
                </div>
                <div className="adm-kv">
                  <dt>App Code / Paydate</dt>
                  <dd className="adm-mono">{detail.payment.appcode || '—'} {detail.payment.paydate ? `· ${detail.payment.paydate}` : ''}</dd>
                </div>
                <div className="adm-kv">
                  <dt>Environment</dt>
                  <dd>
                    <StatusBadge
                      label={detail.order?.env === 'production' ? 'Production' : 'Sandbox'}
                      tone={detail.order?.env === 'production' ? 'green' : 'amber'}
                    />
                  </dd>
                </div>
                <div className="adm-kv">
                  <dt>Confirmed At</dt>
                  <dd>{fmtDateTime(detail.payment.confirmedAt)}</dd>
                </div>
              </dl>
              {detail.payment.errorCode || detail.payment.errorDesc ? (
                <div className="adm-error-box" style={{ marginTop: '0.7rem', padding: '0.6rem 0.8rem' }}>
                  <span>
                    <IconAlert size={14} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                    Gateway error: {detail.payment.errorCode || ''} {detail.payment.errorDesc || ''}
                  </span>
                </div>
              ) : null}
              <p className="adm-hint" style={{ marginTop: '0.65rem' }}>
                Read-only view: payment statuses are authoritative from signed Fiuu webhooks and cannot be overridden here.
              </p>
            </div>

            {detail.order ? (
              <div className="adm-order-box">
                <h3>Order Summary ({detail.order.items.length} item{detail.order.items.length === 1 ? '' : 's'})</h3>
                <div style={{ marginBottom: '0.5rem' }}>
                  <strong>{detail.order.customer.fullName}</strong>
                  {detail.order.customer.company ? ` — ${detail.order.customer.company}` : ''}
                  <span className="adm-muted">
                    {detail.order.customer.email} · {detail.order.country.name}
                  </span>
                </div>
                <ul className="adm-order-lines">
                  {detail.order.items.map((it) => {
                    const d = describeLine(it, 'MT');
                    return (
                      <li key={it.id}>
                        <div>
                          <strong>{it.name}</strong>
                          <span className="adm-muted">{d.shortQty}</span>
                        </div>
                        <strong className="adm-num">{formatCurrency(it.lineTotal, detail.order.currency)}</strong>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            <div className="adm-order-box">
              <h3>Webhook Event Timeline ({detail.timeline.length})</h3>
              {detail.timeline.length > 0 ? (
                <ol className="adm-timeline">
                  {detail.timeline.map((ev) => (
                    <li key={ev.id} className={ev.isRejected ? 'is-rejected' : undefined}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong>
                          {ev.isRejected ? `Rejected (${ev.rejectionReason || 'invalid'})` : `${ev.source} · status ${ev.statusCode || '—'}`}
                        </strong>
                        <span className="adm-muted">{fmtDateTime(ev.receivedAt)}</span>
                      </div>
                      <span className="adm-muted adm-mono">
                        key: {ev.eventKey} {ev.channel ? `· ${ev.channel}` : ''}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="adm-muted">No webhook events received for this payment yet.</p>
              )}
            </div>

            <div className="adm-order-box">
              <details className="adm-code-details">
                <summary>Sanitized Fiuu Raw Response (secrets removed)</summary>
                <pre className="adm-pre">
                  {detail.payment.rawResponse
                    ? JSON.stringify(detail.payment.rawResponse, null, 2)
                    : '// No raw gateway response stored yet.'}
                </pre>
              </details>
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
