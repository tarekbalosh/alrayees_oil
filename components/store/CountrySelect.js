'use client';

import { useId } from 'react';
import { countries } from '../../data/countries.js';
import { useCart } from './CartProvider';

export default function CountrySelect({ id, error, onChange, label = 'Destination country' }) {
  const { country, setCountry } = useCart();
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className={`st-field${error ? ' has-error' : ''}`}>
      <label htmlFor={fieldId}>{label} <span aria-hidden="true">*</span></label>
      <select
        id={fieldId}
        value={country}
        required
        autoComplete="off"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${fieldId}-err` : undefined}
        onChange={(e) => { setCountry(e.target.value); if (onChange) onChange(e.target.value); }}
      >
        <option value="">Select a country…</option>
        {countries.map((c) => (
          <option key={c.code} value={c.code} disabled={c.restricted}>{c.name}{c.restricted ? ' (unavailable)' : ''}</option>
        ))}
      </select>
      {error ? <p className="st-error" id={`${fieldId}-err`}>{error}</p> : null}
    </div>
  );
}
