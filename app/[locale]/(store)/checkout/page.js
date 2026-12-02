import { getTranslations } from 'next-intl/server';
import Hero from '../../../../components/store/Hero';
import CheckoutClient from '../../../../components/store/CheckoutClient';
import { buildMetadata } from '../../../../lib/i18nMetadata.js';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'checkoutPage.meta' });
  return buildMetadata({
    locale,
    path: '/checkout',
    title: t('title'),
    description: t('description'),
    noindex: true,
  });
}

export default async function Page({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'checkoutPage' });
  return (
    <main id="main-content">
      <Hero
        compact
        title={t('hero.title')}
        subtitle={t('hero.subtitle')}
        crumbs={[{ label: t('hero.crumbCart'), href: '/cart' }, { label: t('hero.crumbCheckout') }]}
      />
      <CheckoutClient />
    </main>
  );
}
