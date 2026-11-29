import { formatMoney, isPackFromProduct } from '../../lib/storeClient.js';

export default function Price({ product, large = false, card = false }) {
  const hasPrice = product && product.price != null && Number.isFinite(Number(product.price));
  const pack = isPackFromProduct(product);

  if (card) {
    return (
      <div className="st-price st-price--card">
        <span className="st-price-prefix" aria-hidden={!pack || !hasPrice ? 'true' : undefined}>
          {pack && hasPrice ? 'From' : '\u00A0'}
        </span>
        {hasPrice ? (
          <span className="st-price-main">
            <strong>{formatMoney(product.price)}</strong>
            <small>/ {pack ? 'L' : 'MT'}</small>
          </span>
        ) : (
          <span className="st-price-main st-price--na">
            <strong>On request</strong>
          </span>
        )}
      </div>
    );
  }

  if (!hasPrice) return <span className="st-price st-price--na">Price on request</span>;
  return (
    <span className={`st-price${large ? ' st-price--lg' : ''}`}>
      {pack ? <small>From </small> : null}
      <strong>{formatMoney(product.price)}</strong>
      <small> / {pack ? 'L' : 'MT'}</small>
    </span>
  );
}
