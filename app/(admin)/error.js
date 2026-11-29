'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function AdminError({ error, reset }) {
  useEffect(() => {
    console.error('[AdminError]', error);
  }, [error]);

  return (
    <main className="adm-content" style={{ minHeight: '100vh', justifyContent: 'center' }}>
      <div className="adm-card adm-empty" style={{ maxWidth: 520, margin: '0 auto' }}>
        <h2>Dashboard Error</h2>
        <p>Something went wrong while rendering the admin panel. Your local data is still intact.</p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" className="adm-btn adm-btn--primary" onClick={() => reset()}>Try again</button>
          <Link href="/products" className="adm-btn">Go to storefront</Link>
        </div>
      </div>
    </main>
  );
}
