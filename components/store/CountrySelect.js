'use client';

import { useId, useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { countries } from '../../data/countries.js';
import { getCountryName } from '../../lib/storeClient.js';
import { useCart } from './CartProvider';

export default function CountrySelect({ id, error, onChange, label }) {
  const { country, setCountry } = useCart();
  const locale = useLocale();
  const t = useTranslations('store.countrySelect');
  const autoId = useId();
  const fieldId = id || autoId;
  const fieldLabel = label ?? t('defaultLabel');

  const localizedCountries = useMemo(() => {
    const list = countries.map((c) => ({
      ...c,
      displayName: getCountryName(c.code, locale, c.name),
    }));
    if (locale === 'ar') {
      list.sort((a, b) => a.displayName.localeCompare(b.displayName, 'ar'));
    }
    return list;
  }, [locale]);

  return (
    <div className={`st-field${error ? ' has-error' : ''}`}>
      <label htmlFor={fieldId}>{fieldLabel} <span aria-hidden="true">*</span></label>
      <select
        id={fieldId}
        value={country}
        required
        autoComplete="off"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${fieldId}-err` : undefined}
        onChange={(e) => { setCountry(e.target.value); if (onChange) onChange(e.target.value); }}
      >
        <option value="">{t('placeholder')}</option>
        {localizedCountries.map((c) => (
          <option key={c.code} value={c.code} disabled={c.restricted}>
            {c.displayName}{c.restricted ? t('unavailableSuffix') : ''}
          </option>
        ))}
      </select>
      {error ? <p className="st-error" id={`${fieldId}-err`}>{error}</p> : null}
    </div>
  );
}
