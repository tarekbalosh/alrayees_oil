'use client';

import Link from 'next/link';
import { useCart } from './CartProvider';
import QtyStepper from './QtyStepper';
import CountrySelect from './CountrySelect';
import OrderTotals from './OrderTotals';
import { formatMoney, describeLine } from '../../lib/storeClient.js';

export default function CartView() {
  const { items, totals, ready, catalogError, updateLine, removeItem, clear } = useCart();

  if (!ready) return <div className="container st-section"><p className="st-loading" role="status">Loading your cart…</p></div>;

  if (catalogError) {
    return (
      <div className="container st-section">
        <div className="st-empty">
          <h2>Unable to load cart</h2>
          <p>{catalogError}</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Try again</button>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="container st-section">
        <div className="st-empty">
          <div className="st-empty-icon" aria-hidden="true">🛒</div>
          <h2>Your cart is empty</h2>
          <p>Browse our catalogue and add products to start an order.</p>
          <Link href="/products" className="btn btn-primary">Continue shopping</Link>
        </div>
      </div>
    );
  }

  return (
    <section className="st-section">
      <div className="container st-layout">
        <div className="st-panel">
          <div className="st-panel-head">
            <h2>Cart items ({items.length})</h2>
            <button type="button" className="st-link-btn" onClick={clear}>Clear cart</button>
          </div>
          <ul className="st-lines">
            {items.map((it) => {
              const d = describeLine(it);
              const label = `${it.product.name}${it.size ? ` (${it.size} L)` : ''}`;
              return (
                <li key={it.key} className="st-line">
                  <Link href={`/products/${it.slug}`} className="st-line-img">
                    <img src={it.product.image} alt={it.product.imageAlt || it.product.name} loading="lazy" />
                  </Link>
                  <div className="st-line-info">
                    <Link href={`/products/${it.slug}`} className="st-line-name">{it.product.name}</Link>
                    <span className="st-line-qty">{d.qtyHeadline}</span>
                    <span className="st-line-unit">{d.unitPriceText}</span>
                  </div>
                  <QtyStepper
                    product={it.product}
                    value={it.kind === 'pack' ? it.qty : it.qtyKg}
                    onChange={(v) => updateLine(it.key, v)}
                    label={`Quantity of ${label}`}
                  />
                  <strong className="st-line-total">{formatMoney(it.lineTotal)}</strong>
                  <button type="button" className="st-remove" aria-label={`Remove ${label}`} onClick={() => removeItem(it.key)}>🗑</button>
                </li>
              );
            })}
          </ul>
          <Link href="/products" className="st-link-sm">← Continue shopping</Link>
        </div>

        <aside className="st-panel st-summary">
          <h2>Order summary</h2>
          <CountrySelect />
          <OrderTotals totals={totals} />
          <Link href="/checkout" className="btn btn-primary st-block">Proceed to checkout</Link>
          <p className="st-demo-note">Secure checkout powered by Fiuu (MYR).</p>
        </aside>
      </div>
    </section>
  );
}
