import Link from 'next/link';
import Price from './Price';
import { getCategoryLabel, isPackFromProduct } from '../../lib/storeClient.js';

export default function ProductCard({ product }) {
  const pack = isPackFromProduct(product);
  const sizes = Array.isArray(product.packSizes) ? product.packSizes : [];
  const hasPrice = product.price != null && Number.isFinite(Number(product.price));
  const outOfStock = product.stockStatus === 'out' || product.status === 'out_of_stock';
  const packText = pack
    ? `Containers: ${sizes.join(' / ')} L`
    : (product.packaging || []).slice(0, 2).join(' · ');

  return (
    <article className={`st-card${outOfStock ? ' st-card--out' : ''}`}>
      <Link href={`/products/${product.slug}`} className="st-card-media" aria-label={`View ${product.name}`}>
        <img src={product.image} alt={product.imageAlt || product.name} loading="lazy" />
        <span className="st-card-tag">{getCategoryLabel(product.category)}</span>
        {outOfStock ? <span className="st-card-stock-badge">Out of Stock</span> : null}
      </Link>
      <div className="st-card-body">
        <h3 title={product.name}>
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <p className="st-card-sci" title={product.scientific || ''}>
          {product.scientific || '\u00A0'}
        </p>
        <p className="st-card-pack" title={packText}>
          {packText ? `📦 ${packText}` : '\u00A0'}
        </p>
        <div className="st-card-foot">
          <Price product={product} card />
          {outOfStock || !hasPrice ? (
            <span className="st-add-btn st-add-btn--out" aria-disabled="true">
              {outOfStock ? 'Out of Stock' : 'Unavailable'}
            </span>
          ) : (
            <Link href={`/products/${product.slug}`} className="st-add-btn">
              {pack ? 'Select size & qty' : 'Select quantity'}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
