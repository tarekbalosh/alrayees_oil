import { getTranslations } from 'next-intl/server';
import Hero from '../../../../components/store/Hero';
import CartView from '../../../../components/store/CartView';
import { buildMetadata } from '../../../../lib/i18nMetadata.js';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'cartPage.meta' });
  return buildMetadata({
    locale,
    path: '/cart',
    title: t('title'),
    description: t('description'),
    noindex: true,
  });
}

export default async function Page({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'cartPage' });
  return (
    <main id="main-content">
      <Hero
        compact
        title={t('hero.title')}
        crumbs={[{ label: t('hero.crumbProducts'), href: '/products' }, { label: t('hero.crumbCart') }]}
      />
      <CartView />
    </main>
  );
}
