'use client';

import { useEffect, useMemo, useState } from 'react';
import ProductCard from './ProductCard';
import { CATEGORIES, DENSITY_KG_PER_L, isPackFromProduct } from '../../lib/storeClient.js';

function sortPrice(p) {
  const price = Number(p.price || 0);
  return isPackFromProduct(p) ? (price * 1000) / DENSITY_KG_PER_L : price;
}

const SORTS = {
  featured: { label: 'Featured', fn: () => 0 },
  'name-asc': { label: 'Name: A–Z', fn: (a, b) => a.name.localeCompare(b.name) },
  'price-asc': { label: 'Price: Low to High', fn: (a, b) => sortPrice(a) - sortPrice(b) },
  'price-desc': { label: 'Price: High to Low', fn: (a, b) => sortPrice(b) - sortPrice(a) },
};

export default function ShopClient({ initialProducts = [] }) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('featured');

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('category');
    if (CATEGORIES.some((c) => c.id === initial)) setCategory(initial);
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialProducts
      .filter((p) => (category === 'all' || p.category === category))
      .filter((p) => !q || `${p.name} ${p.scientific || ''} ${p.description || ''}`.toLowerCase().includes(q))
      .sort(SORTS[sort].fn);
  }, [initialProducts, category, query, sort]);

  const reset = () => { setCategory('all'); setQuery(''); setSort('featured'); };

  return (
    <section className="st-section">
      <div className="container">
        <div className="st-toolbar">
          <div className="st-search">
            <label htmlFor="st-search" className="st-sr">Search products</label>
            <input id="st-search" type="search" placeholder="Search products…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="st-sort">
            <label htmlFor="st-sort">Sort by</label>
            <select id="st-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </div>
        </div>

        <div className="st-chips" role="tablist" aria-label="Product categories">
          {[{ id: 'all', label: 'All Products' }, ...CATEGORIES].map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={category === c.id} className={`st-chip${category === c.id ? ' is-active' : ''}`} onClick={() => setCategory(c.id)}>
              {c.label}
            </button>
          ))}
        </div>

        <p className="st-count" aria-live="polite">{visible.length} product{visible.length === 1 ? '' : 's'}</p>

        {visible.length ? (
          <div className="st-grid">
            {visible.map((p) => <ProductCard key={p.slug} product={p} />)}
          </div>
        ) : (
          <div className="st-empty">
            <h2>No products found</h2>
            <p>Try a different search term or category.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={reset}>Reset filters</button>
          </div>
        )}
      </div>
    </section>
  );
}
