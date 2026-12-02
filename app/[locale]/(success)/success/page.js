import { getTranslations } from 'next-intl/server';
import { Link } from '../../../../i18n/navigation';
import { buildMetadata } from '../../../../lib/i18nMetadata';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'successPage.meta' });
  return {
    ...buildMetadata({
      locale,
      path: '/success',
      title: t('title'),
      description: t('description'),
      noindex: true,
    }),
    robots: { index: false, follow: false },
  };
}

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
  const t = await getTranslations('successPage');

  return (
    <div className="success-page-wrapper">
      <div className="success-card">
        <h1>{t('heading')}</h1>
        <p>
          {t('body')}
        </p>
        {orderId ? (
          <Link href={`/order-confirmation?order=${encodeURIComponent(orderId)}`} className="btn-home">
            {t('checkOrder')}
          </Link>
        ) : (
          <Link href="/products" className="btn-home">
            {t('returnToStore')}
          </Link>
        )}
      </div>
    </div>
  );
}
