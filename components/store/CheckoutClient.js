'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '../../i18n/navigation';
import { useCart } from './CartProvider';
import CountrySelect from './CountrySelect';
import OrderTotals from './OrderTotals';
import { getCountry } from '../../data/countries.js';
import { formatMoney, describeLine, getCountryName, translateStoreError } from '../../lib/storeClient.js';

const EMPTY = { fullName: '', company: '', email: '', phone: '', address: '', city: '', postalCode: '', notes: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9\s\-().]{7,20}$/;
const STEP1_FIELDS = new Set(['fullName', 'company', 'email', 'phone', 'address', 'city', 'postalCode', 'country', 'notes']);

const DEFAULT_VALIDATION = {
  fullName: 'Please enter your full name.',
  emailRequired: 'Email address is required.',
  emailInvalid: 'Enter a valid email address.',
  phoneRequired: 'Phone number is required.',
  phoneInvalid: 'Enter a valid phone number (digits, +, spaces).',
  address: 'Please enter the delivery address.',
  city: 'Please enter the city.',
  countryRequired: 'Select the destination country.',
  countryRestricted: 'We cannot ship to this country.',
};

export function validate(form, country, messages = DEFAULT_VALIDATION) {
  const m = messages || DEFAULT_VALIDATION;
  const e = {};
  if (form.fullName.trim().length < 2) e.fullName = m.fullName;
  if (!form.email.trim()) e.email = m.emailRequired;
  else if (!EMAIL_RE.test(form.email.trim())) e.email = m.emailInvalid;
  if (!form.phone.trim()) e.phone = m.phoneRequired;
  else if (!PHONE_RE.test(form.phone.trim()) || form.phone.replace(/\D/g, '').length < 7) e.phone = m.phoneInvalid;
  if (form.address.trim().length < 5) e.address = m.address;
  if (form.city.trim().length < 2) e.city = m.city;
  if (!country) e.country = m.countryRequired;
  else if (getCountry(country)?.restricted) e.country = m.countryRestricted;
  return e;
}

function Field({ id, label, required, optionalLabel, error, children, hint }) {
  return (
    <div className={`st-field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>
        <span>{label}</span>{' '}
        {required ? <span aria-hidden="true">*</span> : <em>{optionalLabel}</em>}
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
  const locale = useLocale();
  const t = useTranslations('store');
  const errorMap = t.raw('errors');
  const validationMessages = t.raw('checkout.validation');
  const termsErrorMsg = t('checkout.validation.termsRequired');

  const { items, totals, country, setCountry, ready } = useCart();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState('');
  const [gatewayStatus, setGatewayStatus] = useState({ loaded: false, configured: true, sandbox: false });

  const translateServerError = (msg, fallback = '') => translateStoreError(msg, errorMap, fallback);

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
        <p className="st-loading" role="status"><span>{t('checkout.loading')}</span></p>
      </div>
    );
  }

  if (!items.length && !submitting) {
    return (
      <div className="container st-section">
        <div className="st-empty">
          <div className="st-empty-icon" aria-hidden="true">🛒</div>
          <h2>{t('checkout.emptyTitle')}</h2>
          <p>{t('checkout.emptyDesc')}</p>
          <Link href="/products" className="btn btn-primary">{t('checkout.browseProducts')}</Link>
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
    const found = validate(form, country, validationMessages);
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
      setErrors((x) => ({ ...x, accepted_terms: termsErrorMsg }));
      setFailure(termsErrorMsg);
      document.getElementById('co-accept-terms')?.focus();
      return;
    }
    setSubmitting(true);
    setFailure('');
    const found = validate(form, country, validationMessages);
    if (Object.keys(found).length || !items.length) {
      setErrors(found);
      setStep(1);
      setSubmitting(false);
      return;
    }

    try {
      // Send ONLY product identifiers, quantities/units, country, customer details, locale and explicit legal consent — never prices.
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
          locale,
          accepted_terms: acceptedTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.errors) {
          const translatedErrors = {};
          for (const [k, v] of Object.entries(data.errors)) {
            translatedErrors[k] = translateServerError(v, v);
          }
          setErrors(translatedErrors);
          const hasStep1Error = Object.keys(data.errors).some((k) => STEP1_FIELDS.has(k));
          if (hasStep1Error) {
            setStep(1);
          } else if (data.errors.accepted_terms) {
            document.getElementById('co-accept-terms')?.focus();
          }
        }
        setFailure(translateServerError(data.error, t('checkout.startPaymentError')));
        setSubmitting(false);
        return;
      }

      // Do NOT clear the cart here — cart is cleared only after server confirms payment succeeded.
      submitHostedPaymentForm(data.paymentUrl, data.fields);
    } catch {
      setFailure(t('checkout.networkError'));
      setSubmitting(false);
    }
  };

  const countryName = getCountryName(country, locale);
  const optionalLabel = t('checkout.optional');

  return (
    <section className="st-section" translate="no">
      <div className="container">
        {gatewayStatus.loaded && gatewayStatus.sandbox ? (
          <div className="st-demo-banner" role="note">
            <strong>{t('checkout.sandboxTitle')}</strong> <span>{t('checkout.sandboxDesc')}</span>
          </div>
        ) : null}

        <ol className="st-steps" aria-label={t('checkout.progressAria')}>
          <li className={step === 1 ? 'is-current' : 'is-done'}><span>1</span> <span>{t('checkout.step1')}</span></li>
          <li className={step === 2 ? 'is-current' : ''}><span>2</span> <span>{t('checkout.step2')}</span></li>
          <li><span>3</span> <span>{t('checkout.step3')}</span></li>
        </ol>

        <div className="st-layout">
          {step === 1 ? (
            <form key="checkout-step-1" className="st-panel" onSubmit={goReview} noValidate>
              <h2>{t('checkout.detailsHeading')}</h2>
              <div className="st-form-grid">
                <Field id="co-fullName" label={t('checkout.fullName')} required optionalLabel={optionalLabel} error={errors.fullName}>
                  <input type="text" autoComplete="name" {...props('fullName')} />
                </Field>
                <Field id="co-company" label={t('checkout.company')} optionalLabel={optionalLabel}>
                  <input type="text" autoComplete="organization" {...props('company')} />
                </Field>
                <Field id="co-email" label={t('checkout.email')} required optionalLabel={optionalLabel} error={errors.email}>
                  <input type="email" autoComplete="email" {...props('email')} />
                </Field>
                <Field id="co-phone" label={t('checkout.phone')} required optionalLabel={optionalLabel} error={errors.phone} hint={t('checkout.phoneHint')}>
                  <input type="tel" autoComplete="tel" {...props('phone')} />
                </Field>
                <div className="st-span-2">
                  <Field id="co-address" label={t('checkout.address')} required optionalLabel={optionalLabel} error={errors.address}>
                    <input type="text" autoComplete="street-address" {...props('address')} />
                  </Field>
                </div>
                <Field id="co-city" label={t('checkout.city')} required optionalLabel={optionalLabel} error={errors.city}>
                  <input type="text" autoComplete="address-level2" {...props('city')} />
                </Field>
                <Field id="co-postalCode" label={t('checkout.postalCode')} optionalLabel={optionalLabel}>
                  <input type="text" autoComplete="postal-code" {...props('postalCode')} />
                </Field>
                <div className="st-span-2">
                  <CountrySelect id="co-country" error={errors.country} onChange={() => errors.country && setErrors((x) => ({ ...x, country: undefined }))} />
                </div>
                <div className="st-span-2">
                  <Field id="co-notes" label={t('checkout.notes')} optionalLabel={optionalLabel}>
                    <textarea rows="3" {...props('notes')} />
                  </Field>
                </div>
              </div>
              <div className="st-actions">
                <Link href="/cart" className="st-link-sm">
                  <span className="dir-arrow" aria-hidden="true">←</span> {t('checkout.backToCart')}
                </Link>
                <button type="submit" className="btn btn-primary"><span>{t('checkout.reviewOrder')}</span></button>
              </div>
            </form>
          ) : (
            <div key="checkout-step-2" className="st-panel">
              <h2>{t('checkout.reviewHeading')}</h2>
              <div className="st-review-grid">
                <div>
                  <h3>{t('checkout.customer')}</h3>
                  <p>
                    <span className="st-addr-line">{form.fullName}</span>
                    {form.company ? <span className="st-addr-line">{form.company}</span> : null}
                    <span className="st-addr-line ltr" dir="ltr">{form.email}</span>
                    <span className="st-addr-line ltr" dir="ltr">{form.phone}</span>
                  </p>
                </div>
                <div>
                  <h3>{t('checkout.shipTo')}</h3>
                  <p>
                    <span className="st-addr-line">{form.address}</span>
                    <span className="st-addr-line">{form.city}{form.postalCode ? `, ${form.postalCode}` : ''}</span>
                    <strong className="st-addr-line">{countryName}</strong>
                  </p>
                </div>
              </div>
              {form.notes ? <p className="st-review-notes"><strong>{t('checkout.notesLabel')}</strong> <span>{form.notes}</span></p> : null}
              <ul className="st-lines st-lines--compact">
                {items.map((it) => {
                  const d = describeLine(it, 'MT', locale);
                  return (
                    <li key={it.key} className="st-line">
                      <div className="st-line-img"><img src={it.product.image} alt="" /></div>
                      <div className="st-line-info">
                        <span className="st-line-name">{it.product.name}</span>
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
              <p className="st-demo-note">
                {t('checkout.fiuuRedirectNote')}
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
                        if (failure === termsErrorMsg) setFailure('');
                      }
                    }}
                    aria-invalid={errors.accepted_terms ? 'true' : undefined}
                    aria-describedby={errors.accepted_terms ? 'co-accept-terms-err' : 'co-accept-terms-hint'}
                    required
                  />
                  <label htmlFor="co-accept-terms">
                    {t.rich('checkout.consentLabel', {
                      refund: (chunks) => <Link href="/refund-policy" target="_blank" rel="noopener noreferrer">{chunks}</Link>,
                      terms: (chunks) => <Link href="/terms" target="_blank" rel="noopener noreferrer">{chunks}</Link>,
                      privacy: (chunks) => <Link href="/privacy" target="_blank" rel="noopener noreferrer">{chunks}</Link>,
                    })}
                  </label>
                </div>
                {errors.accepted_terms ? (
                  <p className="st-error" id="co-accept-terms-err" role="alert">{errors.accepted_terms}</p>
                ) : !acceptedTerms ? (
                  <p className="st-hint" id="co-accept-terms-hint">
                    {t('checkout.consentHint')}
                  </p>
                ) : null}
              </div>

              {failure ? <p className="st-error st-error--block" role="alert">{failure}</p> : null}
              <div className="st-actions">
                <button type="button" className="st-link-btn" onClick={() => setStep(1)} disabled={submitting}>
                  <span><span className="dir-arrow" aria-hidden="true">←</span> {t('checkout.editDetails')}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={placeOrder}
                  disabled={submitting || !gatewayStatus.configured || !acceptedTerms}
                >
                  <span>{submitting ? t('checkout.redirecting') : t('checkout.placeOrder')}</span>
                </button>
              </div>
            </div>
          )}

          <aside className="st-panel st-summary">
            <h2>{t('checkout.orderSummary')}</h2>
            <ul className="st-mini">
              {items.map((it) => {
                const d = describeLine(it, 'MT', locale);
                return (
                  <li key={it.key}>
                    <span>
                      <strong>{it.product.name}</strong>
                      <span className="st-mini-qty">{d.shortQty}</span>
                    </span>
                    <span dir="ltr" className="ltr">{formatMoney(it.lineTotal)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="st-summary-country"><span>{t('checkout.destination')}</span> <strong>{countryName || t('checkout.notSelected')}</strong></p>
            <OrderTotals totals={totals} />
          </aside>
        </div>
      </div>
    </section>
  );
}
