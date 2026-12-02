'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '../../i18n/navigation';
import { getCountry } from '../../data/countries.js';
import {
  CART_KEY, LEGACY_CART_KEYS, COUNTRY_KEY, CART_EVENT,
  MAX_CONTAINERS, MAX_WEIGHT_KG, KG_PER_MT,
  readJSON, writeJSON, sanitizeRawCartLines, lineKey, isPackFromProduct,
  resolveItemsWithCatalog, calcTotals, formatNumber, formatWeight, translateStoreError,
} from '../../lib/storeClient.js';
import { localizeProduct } from '../../lib/localizeProduct.js';

const CartContext = createContext(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}

export default function CartProvider({ children }) {
  const locale = useLocale();
  const t = useTranslations('store');
  const errorMap = t.raw('errors');

  // Browser localStorage stores ONLY { slug, size, qty } or { slug, size: null, qtyKg } — never prices.
  const [lines, setLines] = useState([]);
  const [productMap, setProductMap] = useState({});
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [country, setCountryState] = useState('');
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const translateServerError = useCallback(
    (msg, fallback) => translateStoreError(msg, errorMap, fallback),
    [errorMap],
  );

  // Restore raw cart lines after hydration.
  useEffect(() => {
    let raw = readJSON(localStorage, CART_KEY);
    if (!raw) {
      for (const oldKey of LEGACY_CART_KEYS) {
        const candidate = readJSON(localStorage, oldKey);
        if (candidate) { raw = candidate; break; }
      }
      for (const oldKey of LEGACY_CART_KEYS) {
        try { localStorage.removeItem(oldKey); } catch {}
      }
    }
    setLines(sanitizeRawCartLines(raw));
    // Never auto-restore a saved country — customer must explicitly choose destination country.
    try { localStorage.removeItem(COUNTRY_KEY); } catch {}
    setCountryState('');
    setReady(true);
  }, []);

  // Resolve fresh product names, images and prices from PostgreSQL via /api/products/resolve.
  const slugsKey = useMemo(() => [...new Set(lines.map((l) => l.slug))].sort().join(','), [lines]);

  useEffect(() => {
    if (!ready) return;
    if (!slugsKey) {
      setCatalogLoaded(true);
      setCatalogError('');
      return;
    }
    let active = true;
    setCatalogError('');
    fetch('/api/products/resolve', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slugs: slugsKey.split(',') }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (!d.ok) {
          setCatalogError(translateServerError(d.error, t('cartProvider.loadPricesError')));
          setCatalogLoaded(true);
          return;
        }
        setProductMap((prev) => {
          const next = { ...prev };
          for (const p of d.products || []) next[p.slug] = p;
          return next;
        });
        setCatalogLoaded(true);
      })
      .catch(() => {
        if (active) {
          setCatalogError(t('cartProvider.connectError'));
          setCatalogLoaded(true);
        }
      });
    return () => { active = false; };
  }, [ready, slugsKey, t, translateServerError]);

  // Persist raw lines to localStorage once hydrated.
  useEffect(() => {
    if (!ready) return;
    writeJSON(localStorage, CART_KEY, { v: 3, items: lines });
    window.dispatchEvent(new Event(CART_EVENT));
  }, [lines, ready]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === CART_KEY) setLines(sanitizeRawCartLines(readJSON(localStorage, CART_KEY)));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const localizedProductMap = useMemo(() => {
    if (locale !== 'ar') return productMap;
    const out = {};
    for (const [slug, prod] of Object.entries(productMap)) {
      out[slug] = localizeProduct(prod, locale);
    }
    return out;
  }, [productMap, locale]);

  const notify = useCallback((message, withLink = true) => {
    clearTimeout(timer.current);
    setToast({ message, withLink, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const addItem = useCallback((rawProduct, payload) => {
    if (!rawProduct || !rawProduct.slug) return false;
    const slug = rawProduct.slug;
    const product = localizeProduct(rawProduct, locale);
    setProductMap((prev) => ({ ...prev, [slug]: rawProduct }));

    if (isPackFromProduct(product)) {
      const size = Number(payload?.size);
      const qty = Math.floor(Number(payload?.qty));
      if (!product.packSizes?.includes(size) || !Number.isFinite(qty) || qty < 1) return false;
      const key = lineKey(slug, size);
      setLines((prev) => {
        const found = prev.find((l) => lineKey(l.slug, l.size) === key);
        if (found) return prev.map((l) => (l === found ? { ...l, qty: Math.min(MAX_CONTAINERS, l.qty + qty) } : l));
        return [...prev, { slug, size, qty }];
      });
      notify(
        t('cartProvider.addedPack', {
          qty: formatNumber(qty, 0),
          size,
          name: product.name,
          liters: formatNumber(qty * size, 0),
        }),
      );
      return true;
    }

    const qtyKg = Math.round(Number(payload?.qtyKg));
    if (!Number.isFinite(qtyKg) || qtyKg < 1) return false;
    const key = lineKey(slug, null);
    setLines((prev) => {
      const found = prev.find((l) => lineKey(l.slug, l.size) === key);
      if (found) return prev.map((l) => (l === found ? { ...l, qtyKg: Math.min(MAX_WEIGHT_KG, l.qtyKg + qtyKg) } : l));
      return [...prev, { slug, size: null, qtyKg }];
    });
    notify(
      t('cartProvider.addedWeight', {
        weight: formatWeight(qtyKg, locale),
        name: product.name,
      }),
    );
    return true;
  }, [locale, notify, t]);

  const updateLine = useCallback((key, value) => {
    setLines((prev) => prev.map((l) => {
      if (lineKey(l.slug, l.size) !== key) return l;
      const prod = productMap[l.slug];
      if (l.size != null) {
        const min = Math.max(1, Number(prod?.minQty || prod?.minOrderQty || 1));
        return { ...l, qty: Math.min(MAX_CONTAINERS, Math.max(min, Math.floor(Number(value) || min))) };
      }
      const minKg = Math.max(1, Number(prod?.minQtyKg || Math.round(Number(prod?.minOrderQty || 1) * KG_PER_MT)));
      return { ...l, qtyKg: Math.min(MAX_WEIGHT_KG, Math.max(minKg, Math.round(Number(value) || minKg))) };
    }));
  }, [productMap]);

  const removeItem = useCallback((key) => {
    const line = lines.find((l) => lineKey(l.slug, l.size) === key);
    const prod = line && localizedProductMap[line.slug];
    setLines((prev) => prev.filter((l) => lineKey(l.slug, l.size) !== key));
    if (prod) {
      notify(
        line.size
          ? t('cartProvider.removedWithSize', { name: prod.name, size: line.size })
          : t('cartProvider.removed', { name: prod.name }),
        false,
      );
    }
  }, [lines, localizedProductMap, notify, t]);

  const clear = useCallback(() => {
    setLines([]);
    setCountryState('');
  }, []);

  const setCountry = useCallback((code) => {
    const next = getCountry(code) ? code : '';
    setCountryState(next);
  }, []);

  const items = useMemo(() => resolveItemsWithCatalog(lines, localizedProductMap), [lines, localizedProductMap]);
  const totals = useMemo(() => calcTotals(items, country), [items, country]);
  const count = lines.length;
  const isReady = ready && (lines.length === 0 || catalogLoaded);

  const value = useMemo(
    () => ({ items, count, totals, country, ready: isReady, catalogError, addItem, updateLine, removeItem, clear, setCountry, notify }),
    [items, count, totals, country, isReady, catalogError, addItem, updateLine, removeItem, clear, setCountry, notify],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <div className="st-toast-region" aria-live="polite" role="status">
        {toast ? (
          <div className="st-toast" key={toast.id}>
            <span className="st-toast-icon" aria-hidden="true">✓</span>
            <span className="st-toast-msg">{toast.message}</span>
            {toast.withLink ? <Link href="/cart" className="st-toast-link">{t('cartProvider.viewCart')}</Link> : null}
            <button type="button" className="st-toast-close" aria-label={t('cartProvider.dismiss')} onClick={() => setToast(null)}>×</button>
          </div>
        ) : null}
      </div>
    </CartContext.Provider>
  );
}
