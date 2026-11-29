import { formatMoney } from '../../lib/storeClient.js';

export default function OrderTotals({ totals }) {
  return (
    <dl className="st-totals">
      <div><dt>Subtotal</dt><dd>{formatMoney(totals.subtotal)}</dd></div>
      {totals.shipping > 0 ? <div><dt>Shipping</dt><dd>{formatMoney(totals.shipping)}</dd></div> : null}
      {totals.tax > 0 ? <div><dt>Taxes / duties</dt><dd>{formatMoney(totals.tax)}</dd></div> : null}
      {totals.quoted ? <div className="st-totals-note"><dt>Shipping &amp; duties</dt><dd>Quoted separately</dd></div> : null}
      <div className="st-totals-grand"><dt>Total</dt><dd>{formatMoney(totals.total)}</dd></div>
    </dl>
  );
}
