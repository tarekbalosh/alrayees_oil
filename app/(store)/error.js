'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function StoreError({ error, reset }) {
  useEffect(() => {
    console.error('[StoreError]', error);
  }, [error]);

  return (
    <main id="main-content" className="st-notfound">
      <div className="container">
        <div className="st-empty">
          <h1>Something went wrong</h1>
          <p>We hit an unexpected display error. Your cart and saved orders are safe in your browser.</p>
          <div className="st-actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={() => reset()}>
              Try again
            </button>
            <Link href="/cart" className="st-link-sm">Go to cart</Link>
            <Link href="/products" className="st-link-sm">Back to store</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
