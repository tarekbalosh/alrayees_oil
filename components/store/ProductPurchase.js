'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '../../i18n/navigation';
import { useCart } from './CartProvider';
import {
  KG_PER_MT, MAX_CONTAINERS, MAX_WEIGHT_KG,
  isPackFromProduct, validatePurchaseForProduct, getUnitLabel,
  mtToKg, kgToMt, formatMoney, formatNumber, formatWeight, round2,
} from '../../lib/storeClient.js';
import { localizeProduct } from '../../lib/localizeProduct.js';

export default function ProductPurchase({ product: rawProduct }) {
  const locale = useLocale();
  const t = useTranslations('store');
  const product = localizeProduct(rawProduct, locale);
  const { addItem } = useCart();
  const pack = isPackFromProduct(product);
  const sizes = Array.isArray(product.packSizes) ? product.packSizes : [];
  const price = Number(product.price);
  const minContainers = Math.max(1, Number(product.minQty || product.minOrderQty || 1));
  const minKg = Math.max(1, Number(product.minQtyKg || Math.round(Number(product.minOrderQty || 1) * KG_PER_MT)));
  const outOfStock = product.stockStatus === 'out' || product.status === 'out_of_stock';

  // No silent defaults: user must explicitly choose size (for oils) and quantity before adding.
  const [size, setSize] = useState(null);
  const [unit, setUnit] = useState('MT');
  const [qtyText, setQtyText] = useState('');
  const [touched, setTouched] = useState(false);

  const check = validatePurchaseForProduct(product, { size, qtyText, unit });

  const validationError = (() => {
    if (check.ok) return '';
    const code = check.errorCode;
    const params = check.errorParams || {};
    if (code === 'enterQuantityInUnit') {
      return t('purchase.validation.enterQuantityInUnit', { unit: getUnitLabel(params.unit || unit, locale) });
    }
    if (code === 'minWeight') {
      return t('purchase.validation.minWeight', { weight: formatWeight(params.minKg, locale) });
    }
    if (code === 'maxWeight') {
      return t('purchase.validation.maxWeight', { weight: formatWeight(params.maxKg, locale) });
    }
    if (code) {
      return t(`purchase.validation.${code}`, params);
    }
    return check.error;
  })();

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
    if (outOfStock || !check.ok) return;
    if (pack) {
      addItem(product, { size: check.size, qty: check.qty });
    } else {
      addItem(product, { qtyKg: check.qtyKg });
    }
  };

  const liters = pack && check.ok ? check.size * check.qty : null;
  const total = check.ok ? round2(price * (pack ? liters : kgToMt(check.qtyKg))) : null;
  const showError = (touched || qtyText.trim() !== '') && !check.ok;
  const unitDisplay = getUnitLabel(unit, locale);

  return (
    <form className="st-purchase" onSubmit={handleSubmit} noValidate>
      {pack ? (
        <div className="st-purchase-row st-purchase-row--stack">
          <span className="st-label" id={`size-${product.slug}`}>
            {t('purchase.containerSize')} <span className="st-req" aria-hidden="true">*</span>
          </span>
          <div className="st-sizes" role="radiogroup" aria-labelledby={`size-${product.slug}`}>
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={size === s}
                className={`st-size${size === s ? ' is-active' : ''}`}
                onClick={() => { setSize(s); setTouched(true); }}
              >
                {s} {t('units.L')}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="st-purchase-row st-purchase-row--stack">
        <label className="st-label" htmlFor={`qty-${product.slug}`}>
          {pack ? t('purchase.numberOfContainers') : t('purchase.quantityUnit', { unit: unitDisplay })} <span className="st-req" aria-hidden="true">*</span>
        </label>
        <div className="st-qty-wrap">
          <div className="st-qty">
            <button type="button" aria-label={t('purchase.decreaseQty')} onClick={() => nudge(-1)}>−</button>
            <input
              id={`qty-${product.slug}`}
              type="text"
              dir="ltr"
              className="ltr"
              inputMode={!pack && unit === 'MT' ? 'decimal' : 'numeric'}
              placeholder={pack ? t('purchase.minPlaceholder', { min: minContainers }) : (unit === 'kg' ? t('purchase.minPlaceholder', { min: minKg }) : t('purchase.minPlaceholder', { min: kgToMt(minKg) }))}
              value={qtyText}
              aria-invalid={showError ? 'true' : undefined}
              aria-describedby={showError ? `qty-err-${product.slug}` : undefined}
              onChange={(e) => { setQtyText(e.target.value); setTouched(true); }}
              onBlur={() => setTouched(true)}
            />
            <button type="button" aria-label={t('purchase.increaseQty')} onClick={() => nudge(1)}>+</button>
          </div>
          {!pack ? (
            <div className="st-unit-toggle" role="group" aria-label={t('purchase.weightUnitAria')}>
              <button type="button" aria-pressed={unit === 'MT'} className={unit === 'MT' ? 'is-active' : ''} onClick={() => switchUnit('MT')}>{t('units.MT')}</button>
              <button type="button" aria-pressed={unit === 'kg'} className={unit === 'kg' ? 'is-active' : ''} onClick={() => switchUnit('kg')}>{t('units.kg')}</button>
            </div>
          ) : null}
        </div>
        <p className="st-hint">
          {pack
            ? t('purchase.minOrderContainers', { min: minContainers })
            : t('purchase.minOrderWeight', { weight: formatWeight(minKg, locale) })}
        </p>
      </div>

      {showError ? (
        <p className="st-error st-error--block" id={`qty-err-${product.slug}`} role="alert">{validationError}</p>
      ) : null}

      {pack && check.ok ? (
        <>
          <div className="st-purchase-row">
            <span className="st-label">{t('purchase.pricePerContainer', { size: check.size })}</span>
            <span dir="ltr" className="ltr">{formatMoney(round2(price * check.size))}</span>
          </div>
          <div className="st-purchase-row">
            <span className="st-label">{t('purchase.totalVolume')}</span>
            <strong>{t('purchase.volumeCalc', { qty: formatNumber(check.qty, 0), size: check.size, liters: formatNumber(liters, 0) })}</strong>
          </div>
        </>
      ) : null}

      {!pack && check.ok ? (
        <div className="st-purchase-row">
          <span className="st-label">{t('purchase.selectedWeight')}</span>
          <strong>{formatWeight(check.qtyKg, locale)}</strong>
        </div>
      ) : null}

      <div className="st-purchase-row">
        <span className="st-label">{t('purchase.estimatedTotal')}</span>
        <strong className="st-purchase-total ltr" dir="ltr">{total != null ? formatMoney(total) : '—'}</strong>
      </div>

      {outOfStock ? (
        <p className="st-error st-error--block" role="status">{t('purchase.outOfStockNotice')}</p>
      ) : null}

      <button type="submit" className="btn btn-primary st-purchase-btn" disabled={outOfStock || !check.ok}>
        {outOfStock ? t('purchase.outOfStock') : t('purchase.addToCart')}
      </button>
      <Link href="/cart" className="st-link-sm">
        {t('purchase.viewCart')} <span className="dir-arrow" aria-hidden="true">→</span>
      </Link>
    </form>
  );
}
