'use client';

import { useTranslations } from 'next-intl';
import { useCart } from './CartProvider';

export default function AddToCartButton({ slug, qty = 1, className = '', children }) {
  const { addItem } = useCart();
  const t = useTranslations('store.purchase');
  return (
    <button type="button" className={`st-add-btn ${className}`} onClick={() => addItem(slug, qty)}>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6"/></svg>
      {children ?? t('addToCart')}
    </button>
  );
}
