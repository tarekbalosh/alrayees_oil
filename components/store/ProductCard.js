import { useLocale, useTranslations } from 'next-intl';
import { Link } from '../../i18n/navigation';
import Price from './Price';
import { getCategoryLabel, isPackFromProduct } from '../../lib/storeClient.js';
import { localizeProduct } from '../../lib/localizeProduct.js';

export default function ProductCard({ product: rawProduct }) {
  const locale = useLocale();
  const t = useTranslations('store.card');
  const product = localizeProduct(rawProduct, locale);
  const pack = isPackFromProduct(product);
  const sizes = Array.isArray(product.packSizes) ? product.packSizes : [];
  const hasPrice = product.price != null && Number.isFinite(Number(product.price));
  const outOfStock = product.stockStatus === 'out' || product.status === 'out_of_stock';
  const packText = pack
    ? t('containers', { sizes: sizes.join(' / ') })
    : (product.packaging || []).slice(0, 2).join(' · ');

  return (
    <article className={`st-card${outOfStock ? ' st-card--out' : ''}`}>
      <Link href={`/products/${product.slug}`} className="st-card-media" aria-label={t('viewProduct', { name: product.name })}>
        <img src={product.image} alt={product.imageAlt || product.name} loading="lazy" />
        <span className="st-card-tag">{getCategoryLabel(product.category, locale)}</span>
        {outOfStock ? <span className="st-card-stock-badge">{t('outOfStock')}</span> : null}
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
              {outOfStock ? t('outOfStock') : t('unavailable')}
            </span>
          ) : (
            <Link href={`/products/${product.slug}`} className="st-add-btn">
              {pack ? t('selectSizeQty') : t('selectQty')}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
