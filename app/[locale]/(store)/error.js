'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '../../../i18n/navigation';

export default function StoreError({ error, reset }) {
  const t = useTranslations('store.errorBoundary');

  useEffect(() => {
    console.error('[StoreError]', error);
  }, [error]);

  return (
    <main id="main-content" className="st-notfound">
      <div className="container">
        <div className="st-empty">
          <h1>{t('title')}</h1>
          <p>{t('description')}</p>
          <div className="st-actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={() => reset()}>
              {t('tryAgain')}
            </button>
            <Link href="/cart" className="st-link-sm">{t('goToCart')}</Link>
            <Link href="/products" className="st-link-sm">{t('backToStore')}</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
