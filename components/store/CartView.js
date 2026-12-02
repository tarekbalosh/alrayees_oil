'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link } from '../../i18n/navigation';
import { useCart } from './CartProvider';
import QtyStepper from './QtyStepper';
import CountrySelect from './CountrySelect';
import OrderTotals from './OrderTotals';
import { formatMoney, describeLine } from '../../lib/storeClient.js';

export default function CartView() {
  const locale = useLocale();
  const t = useTranslations('store');
  const { items, totals, ready, catalogError, updateLine, removeItem, clear } = useCart();

  if (!ready) return <div className="container st-section"><p className="st-loading" role="status">{t('cart.loading')}</p></div>;

  if (catalogError) {
    return (
      <div className="container st-section">
        <div className="st-empty">
          <h2>{t('cart.unableToLoad')}</h2>
          <p>{catalogError}</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>{t('cart.tryAgain')}</button>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="container st-section">
        <div className="st-empty">
          <div className="st-empty-icon" aria-hidden="true">🛒</div>
          <h2>{t('cart.emptyTitle')}</h2>
          <p>{t('cart.emptyDesc')}</p>
          <Link href="/products" className="btn btn-primary">{t('cart.continueShopping')}</Link>
        </div>
      </div>
    );
  }

  return (
    <section className="st-section">
      <div className="container st-layout">
        <div className="st-panel">
          <div className="st-panel-head">
            <h2>{t('cart.cartItems', { count: items.length })}</h2>
            <button type="button" className="st-link-btn" onClick={clear}>{t('cart.clearCart')}</button>
          </div>
          <ul className="st-lines">
            {items.map((it) => {
              const d = describeLine(it, 'MT', locale);
              const label = `${it.product.name}${it.size ? ` (${it.size} ${t('units.L')})` : ''}`;
              return (
                <li key={it.key} className="st-line">
                  <Link href={`/products/${it.slug}`} className="st-line-img">
                    <img src={it.product.image} alt={it.product.imageAlt || it.product.name} loading="lazy" />
                  </Link>
                  <div className="st-line-info">
                    <Link href={`/products/${it.slug}`} className="st-line-name">{it.product.name}</Link>
                    <span className="st-line-qty">{d.qtyHeadline}</span>
                    <span className="st-line-unit">
                      <span dir="ltr" className="ltr">{d.unitPriceMoney}</span> / {d.unitLabelDisplay}
                    </span>
                  </div>
                  <QtyStepper
                    product={it.product}
                    value={it.kind === 'pack' ? it.qty : it.qtyKg}
                    onChange={(v) => updateLine(it.key, v)}
                    label={t('cart.qtyOf', { label })}
                  />
                  <strong className="st-line-total ltr" dir="ltr">{formatMoney(it.lineTotal)}</strong>
                  <button type="button" className="st-remove" aria-label={t('cart.removeItem', { label })} onClick={() => removeItem(it.key)}>🗑</button>
                </li>
              );
            })}
          </ul>
          <Link href="/products" className="st-link-sm">
            <span className="dir-arrow" aria-hidden="true">←</span> {t('cart.continueShopping')}
          </Link>
        </div>

        <aside className="st-panel st-summary">
          <h2>{t('cart.orderSummary')}</h2>
          <CountrySelect />
          <OrderTotals totals={totals} />
          <Link href="/checkout" className="btn btn-primary st-block">{t('cart.proceedToCheckout')}</Link>
          <p className="st-demo-note">{t('cart.fiuuNote')}</p>
        </aside>
      </div>
    </section>
  );
}
