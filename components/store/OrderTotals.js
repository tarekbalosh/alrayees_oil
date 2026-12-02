import { useTranslations } from 'next-intl';
import { formatMoney } from '../../lib/storeClient.js';

export default function OrderTotals({ totals }) {
  const t = useTranslations('store.totals');
  return (
    <dl className="st-totals">
      <div><dt>{t('subtotal')}</dt><dd dir="ltr" className="ltr">{formatMoney(totals.subtotal)}</dd></div>
      {totals.shipping > 0 ? <div><dt>{t('shipping')}</dt><dd dir="ltr" className="ltr">{formatMoney(totals.shipping)}</dd></div> : null}
      {totals.tax > 0 ? <div><dt>{t('taxes')}</dt><dd dir="ltr" className="ltr">{formatMoney(totals.tax)}</dd></div> : null}
      {totals.quoted ? <div className="st-totals-note"><dt>{t('shippingDuties')}</dt><dd>{t('quotedSeparately')}</dd></div> : null}
      <div className="st-totals-grand"><dt>{t('total')}</dt><dd dir="ltr" className="ltr">{formatMoney(totals.total)}</dd></div>
    </dl>
  );
}
