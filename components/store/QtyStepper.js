'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  MAX_CONTAINERS, MAX_WEIGHT_KG, KG_PER_MT,
  isPackFromProduct, mtToKg, kgToMt,
} from '../../lib/storeClient.js';

export default function QtyStepper({ product, value, onChange, label }) {
  const t = useTranslations('store');
  const effectiveLabel = label ?? t('qtyStepper.defaultLabel');
  const pack = isPackFromProduct(product);
  const [unit, setUnit] = useState('MT');

  const toDisplay = (v, u) => (pack ? String(v) : String(u === 'kg' ? v : kgToMt(v)));
  const [text, setText] = useState(() => toDisplay(value, unit));

  useEffect(() => {
    setText(toDisplay(value, unit));
  }, [value, unit, pack]);

  const min = pack
    ? Math.max(1, Number(product?.minQty || product?.minOrderQty || 1))
    : Math.max(1, Number(product?.minQtyKg || Math.round(Number(product?.minOrderQty || 1) * KG_PER_MT)));
  const max = pack ? MAX_CONTAINERS : MAX_WEIGHT_KG;
  const step = pack ? 1 : (unit === 'kg' ? 100 : KG_PER_MT);

  const clampVal = (n) => Math.min(max, Math.max(min, Math.round(n)));

  const commit = () => {
    const trimmed = text.trim();
    const num = Number(trimmed);
    if (!trimmed || !Number.isFinite(num) || num <= 0) {
      setText(toDisplay(value, unit));
      return;
    }
    const next = clampVal(pack ? Math.floor(num) : (unit === 'kg' ? num : mtToKg(num)));
    setText(toDisplay(next, unit));
    if (next !== value) onChange(next);
  };

  const clean = (v) => {
    if (pack || unit === 'kg') return v.replace(/[^0-9]/g, '');
    return v.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
  };

  const nudge = (delta) => {
    const next = clampVal(value + delta);
    if (next !== value) onChange(next);
  };

  return (
    <div className="st-qty-wrap">
      <div className="st-qty" role="group" aria-label={effectiveLabel}>
        <button type="button" aria-label={t('qtyStepper.decrease')} disabled={value <= min} onClick={() => nudge(-step)}>−</button>
        <input
          type="text"
          dir="ltr"
          className="ltr"
          inputMode={!pack && unit === 'MT' ? 'decimal' : 'numeric'}
          aria-label={effectiveLabel}
          value={text}
          onChange={(e) => setText(clean(e.target.value))}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }}
        />
        <button type="button" aria-label={t('qtyStepper.increase')} disabled={value >= max} onClick={() => nudge(step)}>+</button>
      </div>
      {!pack ? (
        <div className="st-unit-toggle" role="group" aria-label={t('qtyStepper.weightUnitAria')}>
          <button type="button" aria-pressed={unit === 'MT'} className={unit === 'MT' ? 'is-active' : ''} onClick={() => setUnit('MT')}>{t('units.MT')}</button>
          <button type="button" aria-pressed={unit === 'kg'} className={unit === 'kg' ? 'is-active' : ''} onClick={() => setUnit('kg')}>{t('units.kg')}</button>
        </div>
      ) : null}
    </div>
  );
}
