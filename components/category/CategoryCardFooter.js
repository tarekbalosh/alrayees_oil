'use client';

import { useCategoryCatalog, CartIconSvg } from './CategoryCatalogContext';
import { formatMoney, isPackFromProduct } from '../../lib/storeClient.js';

export default function CategoryCardFooter({ slug, certification }) {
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
            {outOfStock ? 'Out of Stock' : lowStock ? 'Low Stock' : 'In Stock'}
          </span>
        ) : null}
      </div>

      {hasPrice ? (
        <div className="product-price-row">
          <div className="product-price-value">
            {isPack ? <span className="product-price-prefix">From</span> : null}
            <strong>{formatMoney(product.price)}</strong>
            <span className="product-price-unit">/ {isPack ? 'L' : 'MT'}</span>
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
            aria-label={outOfStock ? `${product.name} is out of stock` : `Add ${product.name} to cart`}
          >
            {isAdded ? (
              <span>Added ✓</span>
            ) : outOfStock ? (
              <span>Out of Stock</span>
            ) : (
              <>
                <CartIconSvg size={18} />
                <span>Add to Cart</span>
              </>
            )}
          </button>
          <a href={`/contact?product=${slug}`} className="product-enquire-link">
            Enquire / Request a quote
          </a>
        </>
      ) : (
        <a href={`/contact?product=${slug}`} className="product-cta-btn">
          Enquire
        </a>
      )}
    </div>
  );
}
