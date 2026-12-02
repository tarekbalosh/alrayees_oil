'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '../../i18n/navigation';
import { localizeProduct } from '../../lib/localizeProduct.js';
import { useCart } from '../store/CartProvider';
import {
  KG_PER_MT,
  MAX_CONTAINERS,
  MAX_WEIGHT_KG,
  isPackFromProduct,
  validatePurchaseForProduct,
  mtToKg,
  kgToMt,
  formatMoney,
  formatNumber,
  round2,
} from '../../lib/storeClient.js';

const CategoryCatalogContext = createContext(null);

export function useCategoryCatalog() {
  const ctx = useContext(CategoryCatalogContext);
  if (!ctx) {
    throw new Error('useCategoryCatalog must be used inside <CategoryCatalogProvider>');
  }
  return ctx;
}

export function CartIconSvg({ size = 18 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6" />
    </svg>
  );
}

function QuickAddPicker({ product, rawProduct, onClose, onAdded }) {
  const t = useTranslations('categoryCatalog');
  const { addItem } = useCart();
  const pack = isPackFromProduct(product);
  const sizes = Array.isArray(product.packSizes) ? product.packSizes : [];
  const price = Number(product.price);
  const minContainers = Math.max(1, Number(product.minQty || product.minOrderQty || 1));
  const minKg = Math.max(1, Number(product.minQtyKg || Math.round(Number(product.minOrderQty || 1) * KG_PER_MT)));
  const outOfStock = product.stockStatus === 'out' || product.status === 'out_of_stock';

  // No silent defaults: user must explicitly pick container size (for oils) and quantity.
  const [size, setSize] = useState(null);
  const [unit, setUnit] = useState('MT');
  const [qtyText, setQtyText] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    closeBtnRef.current?.focus({ preventScroll: true });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const check = validatePurchaseForProduct(product, { size, qtyText, unit });
  const showError = (touched || qtyText.trim() !== '') && !check.ok;
  const formatLocalizedWeight = (kg) =>
    t('weightFormat', { mt: formatNumber(kgToMt(kg), 3), kg: formatNumber(kg, 0) });

  const errorMessage = useMemo(() => {
    if (check.ok) return '';
    if (!product || !Number.isFinite(Number(product.price)) || Number(product.price) <= 0) {
      return t('errUnavailable');
    }
    const raw = String(qtyText ?? '').trim();
    if (pack) {
      const normSize = size != null && size !== '' && sizes.includes(Number(size)) ? Number(size) : null;
      if (normSize == null) return t('errSelectSize');
      if (!raw) return t('errEnterContainers');
      const n = Number(raw);
      if (!Number.isFinite(n) || !Number.isInteger(n) || n < minContainers) {
        return t('errMinContainers', { min: minContainers });
      }
      if (n > MAX_CONTAINERS) {
        return t('errMaxContainers', { max: formatNumber(MAX_CONTAINERS, 0) });
      }
      return check.error;
    }
    if (!raw) return t('errEnterQty', { unit: unit === 'kg' ? t('unitKg') : t('unitMT') });
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return t('errValidQty');
    const qtyKg = unit === 'kg' ? Math.round(n) : mtToKg(n);
    if (!Number.isFinite(qtyKg) || qtyKg < minKg) {
      return t('errMinWeight', { weight: formatLocalizedWeight(minKg) });
    }
    if (qtyKg > MAX_WEIGHT_KG) {
      return t('errMaxWeight', { weight: formatLocalizedWeight(MAX_WEIGHT_KG) });
    }
    return check.error;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [check.ok, check.error, product, qtyText, pack, size, sizes, minContainers, minKg, unit, t]);

  const liters = pack && check.ok ? check.size * check.qty : null;
  const total = check.ok ? round2(price * (pack ? liters : kgToMt(check.qtyKg))) : null;

  const switchUnit = (nextUnit) => {
    if (nextUnit === unit) return;
    const trimmed = qtyText.trim();
    if (trimmed && Number.isFinite(Number(trimmed)) && Number(trimmed) > 0) {
      const kg = unit === 'kg' ? Math.round(Number(trimmed)) : mtToKg(trimmed);
      setQtyText(String(nextUnit === 'kg' ? kg : kgToMt(kg)));
    }
    setUnit(nextUnit);
  };

  const nudge = (dir) => {
    setTouched(true);
    const trimmed = qtyText.trim();
    const num = Number(trimmed);

    if (pack) {
      const current = trimmed && Number.isFinite(num) && num >= minContainers ? Math.floor(num) : 0;
      const next = current === 0 ? minContainers : Math.min(MAX_CONTAINERS, Math.max(minContainers, current + dir));
      setQtyText(String(next));
      return;
    }

    const stepKg = unit === 'kg' ? 100 : KG_PER_MT;
    const currentKg = trimmed && Number.isFinite(num) && num > 0
      ? (unit === 'kg' ? Math.round(num) : mtToKg(num))
      : 0;
    const nextKg = currentKg === 0
      ? minKg
      : Math.min(MAX_WEIGHT_KG, Math.max(minKg, currentKg + dir * stepKg));
    setQtyText(String(unit === 'kg' ? nextKg : kgToMt(nextKg)));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (outOfStock || !check.ok || submitting) return;

    setSubmitting(true);
    const ok = pack
      ? addItem(rawProduct || product, { size: check.size, qty: check.qty })
      : addItem(rawProduct || product, { qtyKg: check.qtyKg });

    setTimeout(() => {
      setSubmitting(false);
      if (ok) onAdded(product.slug);
    }, 180);
  };

  return (
    <div
      className="qa-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="qa-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qa-dialog-title"
      >
        <div className="qa-head">
          <div className="qa-head-info">
            {product.image ? (
              <img src={product.image} alt={product.imageAlt || product.name} className="qa-thumb" />
            ) : null}
            <div>
              <h3 id="qa-dialog-title" className="qa-title">{product.name}</h3>
              <div className="qa-unit-price">
                {pack ? `${t('from')} ` : null}<span dir="ltr">{formatMoney(price)}</span> / {pack ? t('unitL') : t('unitMT')}
              </div>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="qa-close"
            aria-label={t('closeSelector')}
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        <form className="qa-form" onSubmit={handleSubmit} noValidate>
          {pack ? (
            <div className="qa-field">
              <span className="qa-label" id="qa-size-label">
                {t('containerSize')} <span className="qa-req" aria-hidden="true">*</span>
              </span>
              <div className="qa-sizes" role="radiogroup" aria-labelledby="qa-size-label">
                {sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={size === s}
                    className={`qa-size-btn${size === s ? ' is-active' : ''}`}
                    onClick={() => {
                      setSize(s);
                      setTouched(true);
                    }}
                  >
                    {t('sizeL', { size: s })}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="qa-field">
            <label className="qa-label" htmlFor="qa-qty-input">
              {pack ? t('numberOfContainers') : t('quantityUnit', { unit: unit === 'kg' ? t('unitKg') : t('unitMT') })} <span className="qa-req" aria-hidden="true">*</span>
            </label>
            <div className="qa-qty-row">
              <div className="qa-stepper">
                <button type="button" aria-label={t('decrease')} onClick={() => nudge(-1)}>−</button>
                <input
                  id="qa-qty-input"
                  type="text"
                  inputMode={!pack && unit === 'MT' ? 'decimal' : 'numeric'}
                  placeholder={t('minPlaceholder', { n: pack ? minContainers : (unit === 'kg' ? minKg : kgToMt(minKg)) })}
                  value={qtyText}
                  aria-invalid={showError ? 'true' : undefined}
                  aria-describedby={showError ? 'qa-qty-error' : undefined}
                  onChange={(e) => {
                    setQtyText(e.target.value);
                    setTouched(true);
                  }}
                  onBlur={() => setTouched(true)}
                />
                <button type="button" aria-label={t('increase')} onClick={() => nudge(1)}>+</button>
              </div>
              {!pack ? (
                <div className="qa-unit-toggle" role="group" aria-label={t('weightUnit')}>
                  <button
                    type="button"
                    aria-pressed={unit === 'MT'}
                    className={unit === 'MT' ? 'is-active' : ''}
                    onClick={() => switchUnit('MT')}
                  >
                    {t('unitMT')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={unit === 'kg'}
                    className={unit === 'kg' ? 'is-active' : ''}
                    onClick={() => switchUnit('kg')}
                  >
                    {t('unitKg')}
                  </button>
                </div>
              ) : null}
            </div>
            <p className="qa-hint">
              {pack
                ? t('minOrderContainers', { count: minContainers })
                : t('minOrderWeight', { weight: formatLocalizedWeight(minKg) })}
            </p>
          </div>

          {showError ? (
            <p className="qa-error" id="qa-qty-error" role="alert">{errorMessage}</p>
          ) : null}

          <div className="qa-summary">
            {pack && check.ok ? (
              <>
                <div className="qa-summary-row">
                  <span>{t('pricePerContainer', { size: check.size })}</span>
                  <strong dir="ltr">{formatMoney(round2(price * check.size))}</strong>
                </div>
                <div className="qa-summary-row">
                  <span>{t('totalVolume')}</span>
                  <strong>{t('totalVolumeValue', { qty: formatNumber(check.qty, 0), size: check.size, liters: formatNumber(liters, 0) })}</strong>
                </div>
              </>
            ) : null}
            {!pack && check.ok ? (
              <div className="qa-summary-row">
                <span>{t('selectedWeight')}</span>
                <strong>{formatLocalizedWeight(check.qtyKg)}</strong>
              </div>
            ) : null}
            <div className="qa-summary-row qa-summary-total">
              <span>{t('estimatedTotal')}</span>
              <strong dir="ltr">{total != null ? formatMoney(total) : '—'}</strong>
            </div>
          </div>

          <div className="qa-actions">
            <button
              type="submit"
              className={`product-cta-btn${submitting ? ' is-loading' : ''}`}
              disabled={outOfStock || !check.ok || submitting}
            >
              <CartIconSvg size={18} />
              <span>{outOfStock ? t('outOfStock') : submitting ? t('adding') : t('addToCart')}</span>
            </button>
            <div className="qa-foot-links">
              <Link href={`/products/${product.slug}`} onClick={onClose}>
                {t('viewFull')} <span className="dir-arrow" aria-hidden="true">→</span>
              </Link>
              <Link href="/cart" onClick={onClose}>
                {t('viewCart')}
              </Link>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CategoryCatalogProvider({ initialProducts = {}, slugs = [], children }) {
  const locale = useLocale();
  const [rawBySlug, setProductsBySlug] = useState(initialProducts);
  const [activeSlug, setActiveSlug] = useState(null);
  const [addedSlugs, setAddedSlugs] = useState({});
  const timersRef = useRef({});
  const slugsKey = slugs.join(',');
  const productsBySlug = useMemo(() => {
    const out = {};
    for (const [k, v] of Object.entries(rawBySlug)) out[k] = v ? localizeProduct(v, locale) : v;
    return out;
  }, [rawBySlug, locale]);

  // Fallback client fetch ONLY if server build could not reach PostgreSQL.
  useEffect(() => {
    const missing = slugs.filter((s) => !rawBySlug[s]);
    if (!missing.length) return;
    let active = true;
    fetch('/api/products/resolve', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slugs: missing }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d?.ok || !Array.isArray(d.products) || !d.products.length) return;
        setProductsBySlug((prev) => {
          const next = { ...prev };
          for (const p of d.products) {
            if (p && p.slug) next[p.slug] = p;
          }
          return next;
        });
      })
      .catch(() => {});
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slugsKey]);

  useEffect(() => () => {
    Object.values(timersRef.current).forEach((t) => clearTimeout(t));
  }, []);

  const openPicker = useCallback((slug) => {
    setActiveSlug(slug);
  }, []);

  const closePicker = useCallback(() => {
    setActiveSlug(null);
  }, []);

  const handleAdded = useCallback((slug) => {
    setActiveSlug(null);
    setAddedSlugs((prev) => ({ ...prev, [slug]: true }));
    if (timersRef.current[slug]) clearTimeout(timersRef.current[slug]);
    timersRef.current[slug] = setTimeout(() => {
      setAddedSlugs((prev) => {
        const next = { ...prev };
        delete next[slug];
        return next;
      });
      delete timersRef.current[slug];
    }, 1300);
  }, []);

  const activeProduct = activeSlug ? productsBySlug[activeSlug] || null : null;

  const value = useMemo(
    () => ({ productsBySlug, addedSlugs, openPicker }),
    [productsBySlug, addedSlugs, openPicker],
  );

  return (
    <CategoryCatalogContext.Provider value={value}>
      {children}
      {activeProduct ? (
        <QuickAddPicker
          key={activeProduct.slug}
          product={activeProduct}
          rawProduct={rawBySlug[activeProduct.slug]}
          onClose={closePicker}
          onAdded={handleAdded}
        />
      ) : null}
    </CategoryCatalogContext.Provider>
  );
}
