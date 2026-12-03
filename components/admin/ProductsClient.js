'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AdminShell from './AdminShell';
import DataTable from './ui/DataTable';
import StatusBadge from './ui/StatusBadge';
import ConfirmDialog from './ui/ConfirmDialog';
import Toast from './ui/Toast';
import ProductModal from './ProductModal';
import { useAdminI18n } from './AdminI18nProvider';
import { IconPlus, IconProducts } from './ui/AdminIcons';
import { categories, stockState, formatStock } from '../../lib/admin';
import { formatCurrency } from '../../config/currency.js';

const CAT_LABELS = Object.fromEntries(categories.map((c) => [c.id, c.label]));

export default function ProductsClient() {
  const { L } = useAdminI18n();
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
      label: L('Product', 'المنتج'),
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
      label: L('Category', 'الفئة'),
      sortable: true,
      render: (p) => <StatusBadge label={CAT_LABELS[p.category] || p.category} tone="gray" />,
    },
    {
      key: 'unit_price',
      label: L('Unit Price', 'سعر الوحدة'),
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
      label: L('Stock', 'المخزون'),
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
      label: L('Visibility', 'الحالة'),
      render: (p) => (
        <StatusBadge
          label={p.status === 'active' ? L('Active', 'نشط') : p.status === 'draft' ? L('Draft', 'مسودة') : L('Out of Stock', 'نفذ المخزون')}
          tone={p.status === 'active' ? 'green' : p.status === 'draft' ? 'gray' : 'red'}
        />
      ),
    },
    {
      key: 'actions',
      label: L('Actions', 'إجراءات'),
      align: 'right',
      render: (p) => (
        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
          <button type="button" className="adm-btn adm-btn--sm" onClick={() => setModalProduct(p)}>{L('Edit', 'تعديل')}</button>
          <button type="button" className="adm-btn adm-btn--sm adm-btn--danger" onClick={() => setDeleteTarget(p)}>{L('Delete', 'حذف')}</button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell
      title={L('Products', 'المنتجات')}
      subtitle={L('Add, edit, price, and organize your export catalogue', 'إضافة وتعديل وتسعير وتنظيم كتالوج المنتجات')}
      topbarActions={
        <button type="button" className="adm-btn adm-btn--gold" onClick={() => setModalProduct(null)}>
          <IconPlus size={16} />
          <span>{L('Add Product', 'إضافة منتج')}</span>
        </button>
      }
    >
      {error ? (
        <div className="adm-error-box" role="alert">
          <span>{error}</span>
          <button type="button" className="adm-btn adm-btn--sm" onClick={loadProducts}>{L('Retry', 'إعادة المحاولة')}</button>
        </div>
      ) : null}

      <section className="adm-card">
        <div className="adm-toolbar">
          <input
            type="search"
            className="adm-input adm-search"
            aria-label={L('Search products', 'بحث في المنتجات')}
            placeholder={L('Search products by name or slug…', 'ابحث بالاسم أو المعرف…')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="adm-select"
            aria-label={L('Filter by category', 'تصفية حسب الفئة')}
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          >
            <option value="all">{L('All Categories', 'كل الفئات')}</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <select
            className="adm-select"
            aria-label={L('Filter by status', 'تصفية حسب الحالة')}
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          >
            <option value="all">{L('All Statuses', 'كل الحالات')}</option>
            <option value="active">{L('Active', 'نشط')}</option>
            <option value="draft">{L('Draft (Hidden)', 'مسودة (مخفي)')}</option>
            <option value="alerts">{L('Low & Out of Stock', 'مخزون منخفض ومنتهي')}</option>
            <option value="low">{L('Low Stock Only', 'مخزون منخفض فقط')}</option>
            <option value="out">{L('Out of Stock Only', 'نفذ المخزون فقط')}</option>
          </select>
        </div>

        <DataTable
          ariaLabel={L('Products catalogue', 'كتالوج المنتجات')}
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
          emptyTitle={L('No products match these filters', 'لا توجد منتجات مطابقة للتصفية')}
          emptyDescription={L('Adjust your search or add a new product to the database catalogue.', 'عدّل البحث أو أضف منتجاً جديداً إلى الكتالوج.')}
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
        title={L('Delete product?', 'حذف المنتج؟')}
        message={deleteTarget ? L(`Remove "${deleteTarget.name}" (${deleteTarget.slug}) from the live catalogue? This action cannot be undone.`, `هل تريد إزالة "${deleteTarget.name}" (${deleteTarget.slug}) من الكتالوج؟ لا يمكن التراجع عن هذا الإجراء.`) : ''}
        confirmLabel={L('Delete Product', 'حذف المنتج')}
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
