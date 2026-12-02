import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import Hero from '../../../../components/store/Hero';
import ConfirmationClient from '../../../../components/store/ConfirmationClient';
import { buildMetadata } from '../../../../lib/i18nMetadata.js';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'confirmationPage.meta' });
  return buildMetadata({
    locale,
    path: '/order-confirmation',
    title: t('title'),
    description: t('description'),
    noindex: true,
  });
}

export default async function Page({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'confirmationPage' });
  return (
    <main id="main-content">
      <Hero compact title={t('hero.title')} crumbs={[{ label: t('hero.crumb') }]} />
      <Suspense fallback={<div className="container st-section"><p className="st-loading">{t('loading')}</p></div>}>
        <ConfirmationClient />
      </Suspense>
    </main>
  );
}
