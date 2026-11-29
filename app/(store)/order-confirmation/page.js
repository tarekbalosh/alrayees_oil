import { Suspense } from 'react';
import Hero from '../../../components/store/Hero';
import ConfirmationClient from '../../../components/store/ConfirmationClient';

export const metadata = {
  title: 'Order Confirmation | Al Rayees SDN BHD',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <main id="main-content">
      <Hero compact title="Order Confirmation" crumbs={[{ label: 'Order Confirmation' }]} />
      <Suspense fallback={<div className="container st-section"><p className="st-loading">Loading your order…</p></div>}>
        <ConfirmationClient />
      </Suspense>
    </main>
  );
}
