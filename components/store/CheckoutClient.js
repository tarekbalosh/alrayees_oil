'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCart } from './CartProvider';
import CountrySelect from './CountrySelect';
import OrderTotals from './OrderTotals';
import { getCountry } from '../../data/countries.js';
import { formatMoney, describeLine } from '../../lib/storeClient.js';

const EMPTY = { fullName: '', company: '', email: '', phone: '', address: '', city: '', postalCode: '', notes: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9\s\-().]{7,20}$/;
const STEP1_FIELDS = new Set(['fullName', 'company', 'email', 'phone', 'address', 'city', 'postalCode', 'country', 'notes']);
const TERMS_ERROR_MSG =
  'You must read and agree to the Refund & Return Policy, Terms & Conditions and Privacy Policy before placing your order.';

export function validate(form, country) {
  const e = {};
  if (form.fullName.trim().length < 2) e.fullName = 'Please enter your full name.';
  if (!form.email.trim()) e.email = 'Email address is required.';
  else if (!EMAIL_RE.test(form.email.trim())) e.email = 'Enter a valid email address.';
  if (!form.phone.trim()) e.phone = 'Phone number is required.';
  else if (!PHONE_RE.test(form.phone.trim()) || form.phone.replace(/\D/g, '').length < 7) e.phone = 'Enter a valid phone number (digits, +, spaces).';
  if (form.address.trim().length < 5) e.address = 'Please enter the delivery address.';
  if (form.city.trim().length < 2) e.city = 'Please enter the city.';
  if (!country) e.country = 'Select the destination country.';
  else if (getCountry(country)?.restricted) e.country = 'We cannot ship to this country.';
  return e;
}

function Field({ id, label, required, error, children, hint }) {
  return (
    <div className={`st-field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>
        <span>{label}</span>{' '}
        {required ? <span aria-hidden="true">*</span> : <em>(optional)</em>}
      </label>
      {children}
      {hint && !error ? <p className="st-hint">{hint}</p> : null}
      {error ? <p className="st-error" id={`${id}-err`}>{error}</p> : null}
    </div>
  );
}

function submitHostedPaymentForm(paymentUrl, fields) {
  const formEl = document.createElement('form');
  formEl.method = 'POST';
  formEl.action = paymentUrl;
  formEl.style.display = 'none';
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = String(value ?? '');
    formEl.appendChild(input);
  }
  document.body.appendChild(formEl);
  formEl.submit();
}

export default function CheckoutClient() {
  const { items, totals, country, setCountry, ready } = useCart();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState('');
  const [gatewayStatus, setGatewayStatus] = useState({ loaded: false, configured: true, sandbox: false });

  // Always start checkout with an empty destination country so the customer explicitly selects it.
  useEffect(() => {
    setCountry('');
  }, [setCountry]);

  useEffect(() => {
    let active = true;
    fetch('/api/fiuu/status')
      .then((r) => r.json())
      .then((d) => { if (active) setGatewayStatus({ loaded: true, configured: !!d.configured, sandbox: !!d.sandbox }); })
      .catch(() => { if (active) setGatewayStatus({ loaded: true, configured: false, sandbox: false }); });
    return () => { active = false; };
  }, []);

  if (!ready) {
    return (
      <div className="container st-section">
        <p className="st-loading" role="status"><span>Loading checkout…</span></p>
      </div>
    );
  }

  if (!items.length && !submitting) {
    return (
      <div className="container st-section">
        <div className="st-empty">
          <div className="st-empty-icon" aria-hidden="true">🛒</div>
          <h2>Your cart is empty</h2>
          <p>Add products to your cart before checking out.</p>
          <Link href="/products" className="btn btn-primary">Browse products</Link>
        </div>
      </div>
    );
  }

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };
  const props = (key) => ({
    id: `co-${key}`, value: form[key], onChange: set(key),
    'aria-invalid': errors[key] ? 'true' : undefined,
    'aria-describedby': errors[key] ? `co-${key}-err` : undefined,
  });

  const goReview = (e) => {
    e.preventDefault();
    const found = validate(form, country);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(first === 'country' ? 'co-country' : `co-${first}`)?.focus();
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const placeOrder = async () => {
    if (submitting) return;
    if (!acceptedTerms) {
      setErrors((x) => ({ ...x, accepted_terms: TERMS_ERROR_MSG }));
      setFailure(TERMS_ERROR_MSG);
      document.getElementById('co-accept-terms')?.focus();
      return;
    }
    setSubmitting(true);
    setFailure('');
    const found = validate(form, country);
    if (Object.keys(found).length || !items.length) {
      setErrors(found);
      setStep(1);
      setSubmitting(false);
      return;
    }

    try {
      // Send ONLY product identifiers, quantities/units, country, customer details and explicit legal consent — never prices.
      const res = await fetch('/api/fiuu/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({
            slug: i.slug,
            size: i.size,
            qty: i.kind === 'pack' ? i.qty : undefined,
            qtyKg: i.kind === 'weight' ? i.qtyKg : undefined,
          })),
          customer: form,
          country,
          accepted_terms: acceptedTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.errors) {
          setErrors(data.errors);
          const hasStep1Error = Object.keys(data.errors).some((k) => STEP1_FIELDS.has(k));
          if (hasStep1Error) {
            setStep(1);
          } else if (data.errors.accepted_terms) {
            document.getElementById('co-accept-terms')?.focus();
          }
        }
        setFailure(data.error || 'Could not start payment. Please check your details and try again.');
        setSubmitting(false);
        return;
      }

      // Do NOT clear the cart here — cart is cleared only after server confirms payment succeeded.
      submitHostedPaymentForm(data.paymentUrl, data.fields);
    } catch {
      setFailure('Network error while connecting to the payment service. Please try again.');
      setSubmitting(false);
    }
  };

  const countryName = getCountry(country)?.name || '';

  return (
    <section className="st-section" translate="no">
      <div className="container">
        {gatewayStatus.loaded && gatewayStatus.sandbox ? (
          <div className="st-demo-banner" role="note">
            <strong>Sandbox / Test Mode.</strong> <span>Payments are routed to the Fiuu Sandbox environment for testing. No real funds will be charged.</span>
          </div>
        ) : null}

        <ol className="st-steps" aria-label="Checkout progress">
          <li className={step === 1 ? 'is-current' : 'is-done'}><span>1</span> <span>Details</span></li>
          <li className={step === 2 ? 'is-current' : ''}><span>2</span> <span>Review &amp; Pay</span></li>
          <li><span>3</span> <span>Confirmation</span></li>
        </ol>

        <div className="st-layout">
          {step === 1 ? (
            <form key="checkout-step-1" className="st-panel" onSubmit={goReview} noValidate>
              <h2>Customer &amp; shipping details</h2>
              <div className="st-form-grid">
                <Field id="co-fullName" label="Full name" required error={errors.fullName}>
                  <input type="text" autoComplete="name" {...props('fullName')} />
                </Field>
                <Field id="co-company" label="Company">
                  <input type="text" autoComplete="organization" {...props('company')} />
                </Field>
                <Field id="co-email" label="Email" required error={errors.email}>
                  <input type="email" autoComplete="email" {...props('email')} />
                </Field>
                <Field id="co-phone" label="Phone" required error={errors.phone} hint="Include country code, e.g. +60 11 1234 5678">
                  <input type="tel" autoComplete="tel" {...props('phone')} />
                </Field>
                <div className="st-span-2">
                  <Field id="co-address" label="Delivery address" required error={errors.address}>
                    <input type="text" autoComplete="street-address" {...props('address')} />
                  </Field>
                </div>
                <Field id="co-city" label="City" required error={errors.city}>
                  <input type="text" autoComplete="address-level2" {...props('city')} />
                </Field>
                <Field id="co-postalCode" label="Postal code">
                  <input type="text" autoComplete="postal-code" {...props('postalCode')} />
                </Field>
                <div className="st-span-2">
                  <CountrySelect id="co-country" error={errors.country} onChange={() => errors.country && setErrors((x) => ({ ...x, country: undefined }))} />
                </div>
                <div className="st-span-2">
                  <Field id="co-notes" label="Order notes">
                    <textarea rows="3" {...props('notes')} />
                  </Field>
                </div>
              </div>
              <div className="st-actions">
                <Link href="/cart" className="st-link-sm">← Back to cart</Link>
                <button type="submit" className="btn btn-primary"><span>Review order</span></button>
              </div>
            </form>
          ) : (
            <div key="checkout-step-2" className="st-panel">
              <h2>Review your order</h2>
              <div className="st-review-grid">
                <div>
                  <h3>Customer</h3>
                  <p>
                    <span className="st-addr-line">{form.fullName}</span>
                    {form.company ? <span className="st-addr-line">{form.company}</span> : null}
                    <span className="st-addr-line">{form.email}</span>
                    <span className="st-addr-line">{form.phone}</span>
                  </p>
                </div>
                <div>
                  <h3>Ship to</h3>
                  <p>
                    <span className="st-addr-line">{form.address}</span>
                    <span className="st-addr-line">{form.city}{form.postalCode ? `, ${form.postalCode}` : ''}</span>
                    <strong className="st-addr-line">{countryName}</strong>
                  </p>
                </div>
              </div>
              {form.notes ? <p className="st-review-notes"><strong>Notes:</strong> <span>{form.notes}</span></p> : null}
              <ul className="st-lines st-lines--compact">
                {items.map((it) => {
                  const d = describeLine(it);
                  return (
                    <li key={it.key} className="st-line">
                      <div className="st-line-img"><img src={it.product.image} alt="" /></div>
                      <div className="st-line-info">
                        <span className="st-line-name">{it.product.name}</span>
                        <span className="st-line-qty">{d.qtyHeadline}</span>
                        <span className="st-line-unit">{d.unitPriceText}</span>
                      </div>
                      <strong className="st-line-total">{formatMoney(it.lineTotal)}</strong>
                    </li>
                  );
                })}
              </ul>
              <p className="st-demo-note">
                You will be redirected to the Fiuu Hosted Payment Page to complete your payment securely in MYR (Malaysian Ringgit).
              </p>

              <div className={`st-consent${errors.accepted_terms ? ' has-error' : ''}`}>
                <div className="st-consent-row">
                  <input
                    type="checkbox"
                    id="co-accept-terms"
                    name="accepted_terms"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setAcceptedTerms(next);
                      if (next) {
                        setErrors((x) => ({ ...x, accepted_terms: undefined }));
                        if (failure === TERMS_ERROR_MSG) setFailure('');
                      }
                    }}
                    aria-invalid={errors.accepted_terms ? 'true' : undefined}
                    aria-describedby={errors.accepted_terms ? 'co-accept-terms-err' : 'co-accept-terms-hint'}
                    required
                  />
                  <label htmlFor="co-accept-terms">
                    I have read and agree to the{' '}
                    <a href="/refund-policy" target="_blank" rel="noopener noreferrer">Refund &amp; Return Policy</a>,{' '}
                    <a href="/terms" target="_blank" rel="noopener noreferrer">Terms &amp; Conditions</a> and{' '}
                    <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.
                  </label>
                </div>
                {errors.accepted_terms ? (
                  <p className="st-error" id="co-accept-terms-err" role="alert">{errors.accepted_terms}</p>
                ) : !acceptedTerms ? (
                  <p className="st-hint" id="co-accept-terms-hint">
                    Please confirm your agreement to our policies to enable payment.
                  </p>
                ) : null}
              </div>

              {failure ? <p className="st-error st-error--block" role="alert">{failure}</p> : null}
              <div className="st-actions">
                <button type="button" className="st-link-btn" onClick={() => setStep(1)} disabled={submitting}>
                  <span>← Edit details</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={placeOrder}
                  disabled={submitting || !gatewayStatus.configured || !acceptedTerms}
                >
                  <span>{submitting ? 'Redirecting to Fiuu…' : 'Place order & Pay'}</span>
                </button>
              </div>
            </div>
          )}

          <aside className="st-panel st-summary">
            <h2>Order summary</h2>
            <ul className="st-mini">
              {items.map((it) => {
                const d = describeLine(it);
                return (
                  <li key={it.key}>
                    <span>
                      <strong>{it.product.name}</strong>
                      <span className="st-mini-qty">{d.shortQty}</span>
                    </span>
                    <span>{formatMoney(it.lineTotal)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="st-summary-country"><span>Destination:</span> <strong>{countryName || 'Not selected'}</strong></p>
            <OrderTotals totals={totals} />
          </aside>
        </div>
      </div>
    </section>
  );
}
