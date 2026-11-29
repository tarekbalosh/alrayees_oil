'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AdminShell from './AdminShell';
import DataTable from './ui/DataTable';
import StatusBadge from './ui/StatusBadge';
import ConfirmDialog from './ui/ConfirmDialog';
import Toast from './ui/Toast';
import ProductModal from './ProductModal';
import { IconPlus, IconProducts } from './ui/AdminIcons';
import { categories, stockState, formatStock } from '../../lib/admin';
import { formatCurrency } from '../../config/currency.js';

const CAT_LABELS = Object.fromEntries(categories.map((c) => [c.id, c.label]));

export default function ProductsClient() {
  const [rows, setRows] = useState([]);
  const [allSlugs, setAllSlugs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [sortBy, setSortBy] = useState('sort_order');
  const [sortDir, setSortDir] = useState('asc');

  const [modalProduct, setModalProduct] = useState(undefined);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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
    }, 260);
    return () => clearTimeout(t);
  }, [query]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
        category,
        status,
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
        setError(json.error || 'Could not load products.');
        return;
      }
      setRows(json.products || []);
      setTotal(json.total || 0);
      setTotalPages(json.totalPages || 1);
      setAllSlugs((prev) => [...new Set([...prev, ...(json.products || []).map((p) => p.slug)])]);
    } catch {
      setError('Network error while loading products.');
    } finally {
      setLoading(false);
    }
  }, [page, category, status, sortBy, sortDir, debouncedQuery]);

  useEffect(() => {
    loadProducts();
    return () => clearTimeout(toastTimer.current);
  }, [loadProducts]);

  const handleSaveProduct = async (payload, isNew) => {
    try {
      const url = isNew ? '/api/admin/products' : `/api/admin/products/${encodeURIComponent(payload.slug)}`;
      const res = await fetch(url, {
        method: isNew ? 'POST' : 'PATCH',
        headers: { 'content-type': 'application/json', 'x-admin-csrf': '1' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Could not save product', 'error');
        return;
      }
      setModalProduct(undefined);
      showToast(isNew ? `Product "${payload.name}" created` : `Product "${payload.name}" updated`, 'success');
      loadProducts();
    } catch {
      showToast('Network error while saving product', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(deleteTarget.slug)}`, {
        method: 'DELETE',
        headers: { 'x-admin-csrf': '1' },
      });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Could not delete product', 'error');
      } else {
        showToast(`Deleted "${deleteTarget.name}"`, 'success');
        setDeleteTarget(null);
        loadProducts();
      }
    } catch {
      showToast('Network error while deleting product', 'error');
    } finally {
      setDeleting(false);
    }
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
            <span className="adm-muted adm-mono">{p.slug}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      sortable: true,
      render: (p) => <StatusBadge label={CAT_LABELS[p.category] || p.category} tone="gray" />,
    },
    {
      key: 'unit_price',
      label: 'Unit Price',
      sortable: true,
      align: 'right',
      render: (p) => (
        <span className="adm-num">
          <strong>{formatCurrency(p.price, p.currency)}</strong>{' '}
          <span className="adm-muted" style={{ display: 'inline' }}>/ {p.unit}</span>
        </span>
      ),
    },
    {
      key: 'stock_qty',
      label: 'Stock',
      sortable: true,
      render: (p) => {
        const st = stockState(p);
        return (
          <StatusBadge
            label={formatStock(p)}
            tone={st === 'out' ? 'red' : st === 'low' ? 'amber' : 'green'}
          />
        );
      },
    },
    {
      key: 'status',
      label: 'Visibility',
      render: (p) => (
        <StatusBadge
          label={p.status === 'active' ? 'Active' : p.status === 'draft' ? 'Draft' : 'Out of Stock'}
          tone={p.status === 'active' ? 'green' : p.status === 'draft' ? 'gray' : 'red'}
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (p) => (
        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
          <button type="button" className="adm-btn adm-btn--sm" onClick={() => setModalProduct(p)}>Edit</button>
          <button type="button" className="adm-btn adm-btn--sm adm-btn--danger" onClick={() => setDeleteTarget(p)}>Delete</button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell
      title="Products"
      subtitle="Add, edit, price, and organize your export catalogue"
      topbarActions={
        <button type="button" className="adm-btn adm-btn--gold" onClick={() => setModalProduct(null)}>
          <IconPlus size={16} />
          <span>Add Product</span>
        </button>
      }
    >
      {error ? (
        <div className="adm-error-box" role="alert">
          <span>{error}</span>
          <button type="button" className="adm-btn adm-btn--sm" onClick={loadProducts}>Retry</button>
        </div>
      ) : null}

      <section className="adm-card">
        <div className="adm-toolbar">
          <input
            type="search"
            className="adm-input adm-search"
            aria-label="Search products"
            placeholder="Search products by name or slug…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="adm-select"
            aria-label="Filter by category"
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          >
            <option value="all">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <select
            className="adm-select"
            aria-label="Filter by status"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft (Hidden)</option>
            <option value="alerts">Low &amp; Out of Stock</option>
            <option value="low">Low Stock Only</option>
            <option value="out">Out of Stock Only</option>
          </select>
        </div>

        <DataTable
          ariaLabel="Products catalogue"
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
          emptyIcon={<IconProducts size={20} />}
          emptyTitle="No products match these filters"
          emptyDescription="Adjust your search or add a new product to the database catalogue."
          renderMobileCard={(p) => {
            const st = stockState(p);
            return (
              <>
                <div className="adm-mcard-row">
                  <div className="adm-prod-cell" style={{ minWidth: 0 }}>
                    <img src={p.image || '/assets/images/palm.jpg'} alt="" className="adm-thumb" />
                    <div style={{ minWidth: 0 }}>
                      <span className="adm-prod-name">{p.name}</span>
                      <span className="adm-muted adm-mono">{p.slug}</span>
                    </div>
                  </div>
                  <StatusBadge
                    label={p.status === 'active' ? 'Active' : p.status === 'draft' ? 'Draft' : 'Out'}
                    tone={p.status === 'active' ? 'green' : p.status === 'draft' ? 'gray' : 'red'}
                  />
                </div>
                <div className="adm-mcard-row">
                  <strong className="adm-num">{formatCurrency(p.price, p.currency)} / {p.unit}</strong>
                  <StatusBadge label={formatStock(p)} tone={st === 'out' ? 'red' : st === 'low' ? 'amber' : 'green'} />
                </div>
                <div className="adm-mcard-row" style={{ justifyContent: 'flex-end', gap: '0.5rem' }}>
                  <button type="button" className="adm-btn adm-btn--sm" onClick={() => setModalProduct(p)}>Edit</button>
                  <button type="button" className="adm-btn adm-btn--sm adm-btn--danger" onClick={() => setDeleteTarget(p)}>Delete</button>
                </div>
              </>
            );
          }}
        />
      </section>

      {modalProduct !== undefined ? (
        <ProductModal
          product={modalProduct}
          existingSlugs={allSlugs}
          onSave={handleSaveProduct}
          onClose={() => setModalProduct(undefined)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product?"
        message={deleteTarget ? `Remove "${deleteTarget.name}" (${deleteTarget.slug}) from the live catalogue? This action cannot be undone.` : ''}
        confirmLabel="Delete Product"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Toast
        message={toast.message}
        tone={toast.tone}
        onDismiss={() => setToast({ message: '', tone: 'info' })}
      />
    </AdminShell>
  );
}
