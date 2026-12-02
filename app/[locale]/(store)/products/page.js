import { getTranslations } from 'next-intl/server';
import Hero from '../../../../components/store/Hero';
import ShopClient from '../../../../components/store/ShopClient';
import { getActiveProducts } from '../../../../lib/products.js';
import { localizeProducts } from '../../../../lib/localizeProduct.js';
import { buildMetadata } from '../../../../lib/i18nMetadata.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'shopPage.meta' });
  return buildMetadata({
    locale,
    path: '/products',
    title: t('title'),
    description: t('description'),
  });
}

export default async function Page({ params }) {
  const { locale } = await params;
  const [t, rawProducts] = await Promise.all([
    getTranslations({ locale, namespace: 'shopPage' }),
    getActiveProducts(),
  ]);
  const products = localizeProducts(rawProducts, locale);
  return (
    <main id="main-content">
      <Hero
        title={t('hero.title')}
        subtitle={t('hero.subtitle')}
        crumbs={[{ label: t('hero.crumb') }]}
      />
      <ShopClient initialProducts={products} />
    </main>
  );
}
