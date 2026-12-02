'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '../../i18n/navigation';
import { useSearchParams } from 'next/navigation';
import { useCart } from './CartProvider';
import OrderTotals from './OrderTotals';
import { formatMoney, describeLine, getCountryName, translateStoreError } from '../../lib/storeClient.js';
import { localizeProduct } from '../../lib/localizeProduct.js';

const CLEARED_KEY = 'alrayees_cleared_paid_order';

export default function ConfirmationClient() {
  const locale = useLocale();
  const t = useTranslations('store');
  const errorMap = t.raw('errors');
  const params = useSearchParams();
  const id = params.get('order') || '';
  const cancelledFlag = params.get('cancelled') === '1';
  const { clear } = useCart();

  const [state, setState] = useState({ loaded: false, order: null, error: '' });

  const translateServerError = useCallback(
    (msg, fallback = '') => translateStoreError(msg, errorMap, fallback),
    [errorMap],
  );

  const fetchOrder = useCallback(async () => {
    if (!id) {
      setState({ loaded: true, order: null, error: '' });
      return null;
    }
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setState({ loaded: true, order: null, error: translateServerError(data.error, '') });
        return null;
      }
      setState({ loaded: true, order: data.order, error: '' });

      // Clear cart ONLY after server confirms paymentStatus === 'paid' (and only once per paid order).
      if (data.order.paymentStatus === 'paid') {
        try {
          if (sessionStorage.getItem(CLEARED_KEY) !== data.order.id) {
            sessionStorage.setItem(CLEARED_KEY, data.order.id);
            clear();
          }
        } catch {
          clear();
        }
      }
      return data.order;
    } catch {
      setState({ loaded: true, order: null, error: t('confirmation.verifyError') });
      return null;
    }
  }, [id, clear, t, translateServerError]);

  useEffect(() => {
    let active = true;
    let pollTimer = null;
    let attempts = 0;

    const run = async () => {
      const order = await fetchOrder();
      // If payment is still pending right after return, poll briefly in case Fiuu's nurl is in flight.
      if (active && order && order.paymentStatus === 'pending' && !cancelledFlag && attempts < 4) {
        attempts += 1;
        pollTimer = setTimeout(run, 3000);
      }
    };
    run();

    return () => {
      active = false;
      clearTimeout(pollTimer);
    };
  }, [fetchOrder, cancelledFlag]);

  if (!state.loaded) {
    return (
      <div className="container st-section">
        <p className="st-loading" role="status"><span>{t('confirmation.verifying')}</span></p>
      </div>
    );
  }

  const order = state.order;
  if (!order) {
    return (
      <div className="container st-section">
        <div className="st-empty">
          <h2>{t('confirmation.notFoundTitle')}</h2>
          <p>{state.error || t('confirmation.notFoundDesc')}</p>
          <Link href="/products" className="btn btn-primary">{t('confirmation.backToStore')}</Link>
        </div>
      </div>
    );
  }

  const status = order.paymentStatus; // 'paid' | 'pending' | 'failed'
  const c = order.customer || {};

  const statusCopy = {
    paid: {
      icon: '✓',
      iconClass: '',
      title: t('confirmation.statusPaidTitle'),
      subtitle: t('confirmation.statusPaidSubtitle'),
    },
    pending: {
      icon: '⏳',
      iconClass: ' st-confirm-icon--pending',
      title: cancelledFlag ? t('confirmation.statusCancelledTitle') : t('confirmation.statusPendingTitle'),
      subtitle: cancelledFlag
        ? t('confirmation.statusCancelledSubtitle')
        : t('confirmation.statusPendingSubtitle'),
    },
    failed: {
      icon: '✕',
      iconClass: ' st-confirm-icon--failed',
      title: t('confirmation.statusFailedTitle'),
      subtitle: order.errorDesc || t('confirmation.statusFailedSubtitle'),
    },
  }[status] || {
    icon: '⏳',
    iconClass: ' st-confirm-icon--pending',
    title: t('confirmation.statusDefaultTitle'),
    subtitle: t('confirmation.statusDefaultSubtitle'),
  };

  const formattedDate = new Date(order.createdAt).toLocaleString(
    locale === 'ar' ? 'ar-MY' : 'en-GB',
    { numberingSystem: 'latn' },
  );
  const countryDisplay = getCountryName(order.country?.code, locale, order.country?.name);

  return (
    <section className="st-section" translate="no">
      <div className="container st-confirm">
        <div className="st-panel">
          <div className="st-confirm-head">
            <span className={`st-confirm-icon${statusCopy.iconClass}`} aria-hidden="true">{statusCopy.icon}</span>
            <h2>{statusCopy.title}</h2>
            <p className="st-order-id"><span>{t('confirmation.orderNumber')}</span> <strong dir="ltr" className="ltr">{order.id}</strong></p>
            {order.tranId ? <p className="st-hint"><span>{t('confirmation.transactionId')}</span> <strong className="st-mono ltr" dir="ltr">{order.tranId}</strong></p> : null}
            <p className="st-hint"><span dir="ltr" className="ltr">{formattedDate}</span></p>
          </div>

          {order.env === 'sandbox' ? (
            <div className="st-demo-banner" role="note">
              <strong>{t('confirmation.sandboxTitle')}</strong> <span>{t('confirmation.sandboxDesc')}</span>
            </div>
          ) : null}

          <p style={{ textAlign: 'center', marginBottom: '1.25rem' }}>{statusCopy.subtitle}</p>

          <div className="st-review-grid">
            <div>
              <h3>{t('confirmation.customer')}</h3>
              <p>
                <span className="st-addr-line">{c.fullName}</span>
                {c.company ? <span className="st-addr-line">{c.company}</span> : null}
                <span className="st-addr-line ltr" dir="ltr">{c.email}</span>
                <span className="st-addr-line ltr" dir="ltr">{c.phone}</span>
              </p>
            </div>
            <div>
              <h3>{t('confirmation.shipTo')}</h3>
              <p>
                <span className="st-addr-line">{c.address}</span>
                <span className="st-addr-line">{c.city}{c.postalCode ? `, ${c.postalCode}` : ''}</span>
                <strong className="st-addr-line">{countryDisplay}</strong>
              </p>
            </div>
          </div>
          {c.notes ? <p className="st-review-notes"><strong>{t('confirmation.notesLabel')}</strong> <span>{c.notes}</span></p> : null}

          <ul className="st-lines st-lines--compact">
            {(order.items || []).map((it, idx) => {
              const d = describeLine(it, order.unit || 'MT', locale);
              const localizedName = localizeProduct(it, locale)?.name || it.name;
              return (
                <li key={`${it.slug}-${it.size || ''}-${idx}`} className="st-line">
                  <div className="st-line-img"><img src={it.image} alt="" /></div>
                  <div className="st-line-info">
                    <span className="st-line-name">{localizedName}</span>
                    <span className="st-line-qty">{d.qtyHeadline}</span>
                    <span className="st-line-unit">
                      <span dir="ltr" className="ltr">{d.unitPriceMoney}</span> / {d.unitLabelDisplay}
                    </span>
                  </div>
                  <strong className="st-line-total ltr" dir="ltr">{formatMoney(it.lineTotal)}</strong>
                </li>
              );
            })}
          </ul>
          <OrderTotals totals={order.totals} />

          <div className="st-actions">
            {status === 'paid' ? (
              <>
                <Link href="/products" className="btn btn-primary">{t('confirmation.continueShopping')}</Link>
                <Link href="/contact" className="st-link-sm">
                  {t('confirmation.contactExport')} <span className="dir-arrow" aria-hidden="true">→</span>
                </Link>
              </>
            ) : (
              <>
                <Link href="/checkout" className="btn btn-primary">{t('confirmation.tryPaymentAgain')}</Link>
                {status === 'pending' ? (
                  <button type="button" className="st-link-btn" onClick={fetchOrder}>{t('confirmation.refreshStatus')}</button>
                ) : null}
                <Link href="/cart" className="st-link-sm">{t('confirmation.backToCart')}</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
