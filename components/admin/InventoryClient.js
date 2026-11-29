'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AdminShell from './AdminShell';
import DataTable from './ui/DataTable';
import StatusBadge from './ui/StatusBadge';
import Toast from './ui/Toast';
import { IconInventory } from './ui/AdminIcons';
import { categories, stockState, formatStock, kgToMt, mtToKg } from '../../lib/admin';

const CAT_LABELS = Object.fromEntries(categories.map((c) => [c.id, c.label]));

export default function InventoryClient() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [healthFilter, setHealthFilter] = useState('all');
  const [sortBy, setSortBy] = useState('stock_qty');
  const [sortDir, setSortDir] = useState('asc');
  const [savingSlug, setSavingSlug] = useState('');

  const [toast, setToast] = useState({ message: '', tone: 'info' });
  const toastTimer = useRef(null);

  const showToast = useCallback((message, tone = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast({ message: '', tone: 'info' }), 3400);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 260);
    return () => clearTimeout(t);
  }, [query]);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
        status: healthFilter,
        sortBy,
        sortDir,
      });
      if (debouncedQuery.trim()) params.set('q', debouncedQuery.trim());

      const res = await fetch(`/api/admin/products?${params.toString()}`, { cache: 'no-store' });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not load inventory.');
        return;
      }
      setRows(json.products || []);
      setTotal(json.total || 0);
      setTotalPages(json.totalPages || 1);
    } catch {
      setError('Network error while loading inventory.');
    } finally {
      setLoading(false);
    }
  }, [page, healthFilter, sortBy, sortDir, debouncedQuery]);

  useEffect(() => {
    loadInventory();
    return () => clearTimeout(toastTimer.current);
  }, [loadInventory]);

  const handleStockChange = async (product, nextVal) => {
    setSavingSlug(product.slug);
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(product.slug)}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-admin-csrf': '1' },
        body: JSON.stringify({ stock: Math.max(0, nextVal) }),
      });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const data = await res.json();
      if (res.ok && data.ok) {
        setRows((prev) => prev.map((p) => (p.slug === product.slug ? data.product : p)));
        showToast(`Updated stock for ${product.name}`, 'success');
      } else {
        showToast(data.error || 'Could not update stock', 'error');
      }
    } catch {
      showToast('Network error while updating stock', 'error');
    } finally {
      setSavingSlug('');
    }
  };

  const renderControls = (p) => {
    const isPack = p.unit === 'L';
    const displayVal = isPack ? p.stock : kgToMt(p.stock);
    const smallStep = isPack ? 1 : 1000;
    const bigStep = isPack ? 10 : 10000;
    const busy = savingSlug === p.slug;

    return (
      <div className="adm-inv-ctrl">
        <button
          type="button"
          className="adm-btn adm-btn--sm"
          disabled={busy}
          onClick={() => handleStockChange(p, Math.max(0, p.stock - bigStep))}
        >
          −{isPack ? '10' : '10 MT'}
        </button>
        <button
          type="button"
          className="adm-btn adm-btn--sm"
          disabled={busy}
          aria-label={`Decrease ${p.name}`}
          onClick={() => handleStockChange(p, Math.max(0, p.stock - smallStep))}
        >
          −
        </button>
        <input
          type="number"
          min="0"
          step={isPack ? '1' : '0.5'}
          className="adm-input adm-inv-input"
          aria-label={`Stock quantity for ${p.name}`}
          disabled={busy}
          value={displayVal}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v) && v >= 0) {
              handleStockChange(p, isPack ? Math.round(v) : mtToKg(v));
            }
          }}
        />
        <button
          type="button"
          className="adm-btn adm-btn--sm"
          disabled={busy}
          aria-label={`Increase ${p.name}`}
          onClick={() => handleStockChange(p, p.stock + smallStep)}
        >
          +
        </button>
        <button
          type="button"
          className="adm-btn adm-btn--sm adm-btn--gold"
          disabled={busy}
          onClick={() => handleStockChange(p, p.stock + bigStep)}
        >
          +{isPack ? '10' : '10 MT'}
        </button>
      </div>
    );
  };

  const columns = [
    {
      key: 'name',
      label: 'Product',
      sortable: true,
      render: (p) => (
        <div className="adm-prod-cell">
          <img src={p.image || '/assets/images/palm.jpg'} alt="" className="adm-thumb" />
          <div>
            <span className="adm-prod-name">{p.name}</span>
            <span className="adm-muted">{CAT_LABELS[p.category] || p.category}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'stock_qty',
      label: 'Current Stock',
      sortable: true,
      render: (p) => <strong className="adm-num">{formatStock(p)}</strong>,
    },
    {
      key: 'threshold',
      label: 'Alert Threshold',
      render: (p) =>
        p.unit === 'L'
          ? `${p.lowStockThreshold} containers`
          : `${kgToMt(p.lowStockThreshold)} MT`,
    },
    {
      key: 'health',
      label: 'Health',
      render: (p) => {
        const st = stockState(p);
        return (
          <StatusBadge
            label={st === 'out' ? 'Out of Stock' : st === 'low' ? 'Low Stock' : 'In Stock'}
            tone={st === 'out' ? 'red' : st === 'low' ? 'amber' : 'green'}
            dot
          />
        );
      },
    },
    {
      key: 'adjust',
      label: 'Quick Adjust',
      render: (p) => renderControls(p),
    },
  ];

  return (
    <AdminShell
      title="Inventory"
      subtitle="Live container counts (oils) and metric tons (bulk commodities)"
    >
      {error ? (
        <div className="adm-error-box" role="alert">
          <span>{error}</span>
          <button type="button" className="adm-btn adm-btn--sm" onClick={loadInventory}>Retry</button>
        </div>
      ) : null}

      <section className="adm-card">
        <div className="adm-toolbar">
          <input
            type="search"
            className="adm-input adm-search"
            aria-label="Search inventory"
            placeholder="Search products…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="adm-select"
            aria-label="Filter by stock health"
            value={healthFilter}
            onChange={(e) => { setHealthFilter(e.target.value); setPage(1); }}
          >
            <option value="all">All Stock Levels</option>
            <option value="alerts">Low &amp; Out of Stock</option>
            <option value="low">Low Stock Only</option>
            <option value="out">Out of Stock Only</option>
          </select>
        </div>

        <DataTable
          ariaLabel="Inventory control"
          columns={columns}
          rows={rows}
          rowKey="slug"
          loading={loading}
          sortBy={sortBy}
          sortDir={sortDir}
          onSort={(key, dir) => { setSortBy(key); setSortDir(dir); setPage(1); }}
          page={page}
          pageSize={20}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
          emptyIcon={<IconInventory size={20} />}
          emptyTitle="No inventory items found"
          emptyDescription="Adjust your search or stock health filter."
          renderMobileCard={(p) => {
            const st = stockState(p);
            return (
              <>
                <div className="adm-mcard-row">
                  <strong className="adm-prod-name">{p.name}</strong>
                  <StatusBadge
                    label={st === 'out' ? 'Out' : st === 'low' ? 'Low' : 'In Stock'}
                    tone={st === 'out' ? 'red' : st === 'low' ? 'amber' : 'green'}
                  />
                </div>
                <div className="adm-mcard-row">
                  <span className="adm-muted">Stock: <strong>{formatStock(p)}</strong></span>
                </div>
                <div style={{ overflowX: 'auto' }}>{renderControls(p)}</div>
              </>
            );
          }}
        />
      </section>

      <Toast
        message={toast.message}
        tone={toast.tone}
        onDismiss={() => setToast({ message: '', tone: 'info' })}
      />
    </AdminShell>
  );
}
