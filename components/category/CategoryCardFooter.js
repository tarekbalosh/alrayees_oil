'use client';

import { useTranslations } from 'next-intl';
import { Link } from '../../i18n/navigation';
import { useCategoryCatalog, CartIconSvg } from './CategoryCatalogContext';
import { formatMoney, isPackFromProduct } from '../../lib/storeClient.js';

export default function CategoryCardFooter({ slug, certification }) {
  const t = useTranslations('categoryCatalog');
  const { productsBySlug, addedSlugs, openPicker } = useCategoryCatalog();
  const product = productsBySlug[slug] || null;
  const hasPrice = Boolean(product && Number.isFinite(Number(product.price)) && Number(product.price) > 0);
  const isPack = isPackFromProduct(product);
  const outOfStock = Boolean(product && (product.stockStatus === 'out' || product.status === 'out_of_stock'));
  const lowStock = Boolean(product && product.stockStatus === 'low');
  const isAdded = Boolean(addedSlugs[slug]);

  return (
    <div className="product-card-footer">
      <div className="product-footer-meta">
        <span className="product-quality-badge">{certification}</span>
        {product ? (
          <span
            className={`product-stock-pill ${
              outOfStock
                ? 'product-stock-pill--out'
                : lowStock
                  ? 'product-stock-pill--low'
                  : 'product-stock-pill--in'
            }`}
          >
            {outOfStock ? t('outOfStock') : lowStock ? t('lowStock') : t('inStock')}
          </span>
        ) : null}
      </div>

      {hasPrice ? (
        <div className="product-price-row">
          <div className="product-price-value">
            {isPack ? <span className="product-price-prefix">{t('from')}</span> : null}
            <strong dir="ltr">{formatMoney(product.price)}</strong>
            <span className="product-price-unit">/ {isPack ? t('unitL') : t('unitMT')}</span>
          </div>
        </div>
      ) : null}

      {product && hasPrice ? (
        <>
          <button
            type="button"
            className={`product-cta-btn${isAdded ? ' is-added' : ''}`}
            disabled={outOfStock}
            onClick={() => openPicker(slug)}
            aria-label={outOfStock ? t('ariaOutOfStock', { name: product.name }) : t('ariaAddToCart', { name: product.name })}
          >
            {isAdded ? (
              <span>{t('added')}</span>
            ) : outOfStock ? (
              <span>{t('outOfStock')}</span>
            ) : (
              <>
                <CartIconSvg size={18} />
                <span>{t('addToCart')}</span>
              </>
            )}
          </button>
          <Link href={`/contact?product=${slug}`} className="product-enquire-link">
            {t('enquireQuote')}
          </Link>
        </>
      ) : (
        <Link href={`/contact?product=${slug}`} className="product-cta-btn">
          {t('enquire')}
        </Link>
      )}
    </div>
  );
}
