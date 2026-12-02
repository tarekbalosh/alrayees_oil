import { useTranslations } from 'next-intl';
import { formatMoney, isPackFromProduct } from '../../lib/storeClient.js';

export default function Price({ product, large = false, card = false }) {
  const t = useTranslations('store');
  const hasPrice = product && product.price != null && Number.isFinite(Number(product.price));
  const pack = isPackFromProduct(product);
  const unitLabel = pack ? t('units.L') : t('units.MT');

  if (card) {
    return (
      <div className="st-price st-price--card">
        <span className="st-price-prefix" aria-hidden={!pack || !hasPrice ? 'true' : undefined}>
          {pack && hasPrice ? t('price.from') : '\u00A0'}
        </span>
        {hasPrice ? (
          <span className="st-price-main">
            <strong dir="ltr" className="ltr">{formatMoney(product.price)}</strong>
            <small>/ {unitLabel}</small>
          </span>
        ) : (
          <span className="st-price-main st-price--na">
            <strong>{t('price.onRequest')}</strong>
          </span>
        )}
      </div>
    );
  }

  if (!hasPrice) return <span className="st-price st-price--na">{t('price.priceOnRequest')}</span>;
  return (
    <span className={`st-price${large ? ' st-price--lg' : ''}`}>
      {pack ? <small>{t('price.from')} </small> : null}
      <strong dir="ltr" className="ltr">{formatMoney(product.price)}</strong>
      <small> / {unitLabel}</small>
    </span>
  );
}
