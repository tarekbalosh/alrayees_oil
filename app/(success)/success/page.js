import Link from 'next/link';

export const metadata = {
  title: 'Payment Status | Al Rayees SDN BHD',
  robots: { index: false, follow: false },
  icons: { icon: '/assets/images/favicon_icon.png', apple: '/assets/images/icon-192.png' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#123c29',
};

// Replaced legacy static success page so it never displays an unverified payment success.
export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const orderId = typeof sp?.order === 'string' ? sp.order.trim() : '';

  return (
    <div className="success-page-wrapper">
      <div className="success-card">
        <h1>Payment Verification</h1>
        <p>
          Payment status is verified exclusively against our server. Please check your order confirmation page for the confirmed status of your payment.
        </p>
        {orderId ? (
          <Link href={`/order-confirmation?order=${encodeURIComponent(orderId)}`} className="btn-home">
            Check Order Status
          </Link>
        ) : (
          <Link href="/products" className="btn-home">
            Return to Store
          </Link>
        )}
      </div>
    </div>
  );
}
