'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import ProductCard from './ProductCard';
import { CATEGORIES, DENSITY_KG_PER_L, getCategories, isPackFromProduct } from '../../lib/storeClient.js';
import { localizeProducts } from '../../lib/localizeProduct.js';

function sortPrice(p) {
  const price = Number(p.price || 0);
  return isPackFromProduct(p) ? (price * 1000) / DENSITY_KG_PER_L : price;
}

export default function ShopClient({ initialProducts = [] }) {
  const locale = useLocale();
  const t = useTranslations('store');
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('featured');

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('category');
    if (CATEGORIES.some((c) => c.id === initial)) setCategory(initial);
  }, []);

  const localizedProducts = useMemo(
    () => localizeProducts(initialProducts, locale),
    [initialProducts, locale],
  );

  const rawBySlug = useMemo(
    () => new Map(initialProducts.map((p) => [p.slug, p])),
    [initialProducts],
  );

  const sorts = useMemo(() => ({
    featured: { label: t('shop.sortFeatured'), fn: () => 0 },
    'name-asc': { label: t('shop.sortNameAsc'), fn: (a, b) => a.name.localeCompare(b.name, locale) },
    'price-asc': { label: t('shop.sortPriceAsc'), fn: (a, b) => sortPrice(a) - sortPrice(b) },
    'price-desc': { label: t('shop.sortPriceDesc'), fn: (a, b) => sortPrice(b) - sortPrice(a) },
  }), [t, locale]);

  const categories = useMemo(
    () => [{ id: 'all', label: t('categories.all') }, ...getCategories(locale)],
    [t, locale],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return localizedProducts
      .filter((p) => (category === 'all' || p.category === category))
      .filter((p) => {
        if (!q) return true;
        const raw = rawBySlug.get(p.slug);
        const hay = `${p.name} ${p.scientific || ''} ${p.description || ''} ${raw?.name || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .sort(sorts[sort].fn);
  }, [localizedProducts, rawBySlug, category, query, sort, sorts]);

  const reset = () => { setCategory('all'); setQuery(''); setSort('featured'); };

  return (
    <section className="st-section">
      <div className="container">
        <div className="st-toolbar">
          <div className="st-search">
            <label htmlFor="st-search" className="st-sr">{t('shop.searchLabel')}</label>
            <input id="st-search" type="search" placeholder={t('shop.searchPlaceholder')} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="st-sort">
            <label htmlFor="st-sort">{t('shop.sortLabel')}</label>
            <select id="st-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
              {Object.entries(sorts).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </div>
        </div>

        <div className="st-chips" role="tablist" aria-label={t('shop.categoriesAria')}>
          {categories.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={category === c.id} className={`st-chip${category === c.id ? ' is-active' : ''}`} onClick={() => setCategory(c.id)}>
              {c.label}
            </button>
          ))}
        </div>

        <p className="st-count" aria-live="polite">{t('shop.productCount', { count: visible.length })}</p>

        {visible.length ? (
          <div className="st-grid">
            {visible.map((p) => <ProductCard key={p.slug} product={p} />)}
          </div>
        ) : (
          <div className="st-empty">
            <h2>{t('shop.noProductsTitle')}</h2>
            <p>{t('shop.noProductsDesc')}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={reset}>{t('shop.resetFilters')}</button>
          </div>
        )}
      </div>
    </section>
  );
}
