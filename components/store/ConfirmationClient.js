'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCart } from './CartProvider';
import OrderTotals from './OrderTotals';
import { formatMoney, describeLine } from '../../lib/storeClient.js';

const CLEARED_KEY = 'alrayees_cleared_paid_order';

export default function ConfirmationClient() {
  const params = useSearchParams();
  const id = params.get('order') || '';
  const cancelledFlag = params.get('cancelled') === '1';
  const { clear } = useCart();

  const [state, setState] = useState({ loaded: false, order: null, error: '' });

  const fetchOrder = useCallback(async () => {
    if (!id) {
      setState({ loaded: true, order: null, error: '' });
      return null;
    }
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setState({ loaded: true, order: null, error: data.error || '' });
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
      setState({ loaded: true, order: null, error: 'Could not verify order status with the server.' });
      return null;
    }
  }, [id, clear]);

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
        <p className="st-loading" role="status"><span>Verifying payment status…</span></p>
      </div>
    );
  }

  const order = state.order;
  if (!order) {
    return (
      <div className="container st-section">
        <div className="st-empty">
          <h2>Order not found</h2>
          <p>{state.error || 'We could not find an order matching this reference.'}</p>
          <Link href="/products" className="btn btn-primary">Back to the store</Link>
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
      title: 'Payment confirmed',
      subtitle: 'Your payment has been verified by our server and your order is confirmed.',
    },
    pending: {
      icon: '⏳',
      iconClass: ' st-confirm-icon--pending',
      title: cancelledFlag ? 'Payment not completed' : 'Payment pending verification',
      subtitle: cancelledFlag
        ? 'You returned before completing payment. Your cart has been preserved so you can try again.'
        : 'We are waiting for payment confirmation from Fiuu. Your cart will clear once payment is confirmed.',
    },
    failed: {
      icon: '✕',
      iconClass: ' st-confirm-icon--failed',
      title: 'Payment failed or cancelled',
      subtitle: order.errorDesc || 'The payment was declined or cancelled. Your cart has been preserved so you can try again.',
    },
  }[status] || {
    icon: '⏳',
    iconClass: ' st-confirm-icon--pending',
    title: 'Payment pending',
    subtitle: 'Awaiting gateway confirmation.',
  };

  return (
    <section className="st-section" translate="no">
      <div className="container st-confirm">
        <div className="st-panel">
          <div className="st-confirm-head">
            <span className={`st-confirm-icon${statusCopy.iconClass}`} aria-hidden="true">{statusCopy.icon}</span>
            <h2>{statusCopy.title}</h2>
            <p className="st-order-id"><span>Order number</span> <strong>{order.id}</strong></p>
            {order.tranId ? <p className="st-hint"><span>Transaction ID:</span> <strong className="st-mono">{order.tranId}</strong></p> : null}
            <p className="st-hint"><span>{new Date(order.createdAt).toLocaleString('en-GB')}</span></p>
          </div>

          {order.env === 'sandbox' ? (
            <div className="st-demo-banner" role="note">
              <strong>Sandbox / Test Mode.</strong> <span>This transaction was processed in Fiuu Sandbox mode.</span>
            </div>
          ) : null}

          <p style={{ textAlign: 'center', marginBottom: '1.25rem' }}>{statusCopy.subtitle}</p>

          <div className="st-review-grid">
            <div>
              <h3>Customer</h3>
              <p>
                <span className="st-addr-line">{c.fullName}</span>
                {c.company ? <span className="st-addr-line">{c.company}</span> : null}
                <span className="st-addr-line">{c.email}</span>
                <span className="st-addr-line">{c.phone}</span>
              </p>
            </div>
            <div>
              <h3>Ship to</h3>
              <p>
                <span className="st-addr-line">{c.address}</span>
                <span className="st-addr-line">{c.city}{c.postalCode ? `, ${c.postalCode}` : ''}</span>
                <strong className="st-addr-line">{order.country?.name}</strong>
              </p>
            </div>
          </div>
          {c.notes ? <p className="st-review-notes"><strong>Notes:</strong> <span>{c.notes}</span></p> : null}

          <ul className="st-lines st-lines--compact">
            {(order.items || []).map((it, idx) => {
              const d = describeLine(it, order.unit || 'MT');
              return (
                <li key={`${it.slug}-${it.size || ''}-${idx}`} className="st-line">
                  <div className="st-line-img"><img src={it.image} alt="" /></div>
                  <div className="st-line-info">
                    <span className="st-line-name">{it.name}</span>
                    <span className="st-line-qty">{d.qtyHeadline}</span>
                    <span className="st-line-unit">{d.unitPriceText}</span>
                  </div>
                  <strong className="st-line-total">{formatMoney(it.lineTotal)}</strong>
                </li>
              );
            })}
          </ul>
          <OrderTotals totals={order.totals} />

          <div className="st-actions">
            {status === 'paid' ? (
              <>
                <Link href="/products" className="btn btn-primary">Continue shopping</Link>
                <Link href="/contact" className="st-link-sm">Contact our export team →</Link>
              </>
            ) : (
              <>
                <Link href="/checkout" className="btn btn-primary">Try payment again</Link>
                {status === 'pending' ? (
                  <button type="button" className="st-link-btn" onClick={fetchOrder}>Refresh payment status</button>
                ) : null}
                <Link href="/cart" className="st-link-sm">Back to cart</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
