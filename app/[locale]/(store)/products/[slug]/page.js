import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '../../../../../i18n/navigation';
import Hero from '../../../../../components/store/Hero';
import Price from '../../../../../components/store/Price';
import ProductPurchase from '../../../../../components/store/ProductPurchase';
import ProductCard from '../../../../../components/store/ProductCard';
import { getActiveProducts, getProductBySlug } from '../../../../../lib/products.js';
import { getCategoryLabel } from '../../../../../lib/storeClient.js';
import { localizeProduct, localizeProducts } from '../../../../../lib/localizeProduct.js';
import { buildMetadata } from '../../../../../lib/i18nMetadata.js';

export const dynamic = 'force-dynamic';
export const dynamicParams = true;

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const [t, rawProduct] = await Promise.all([
    getTranslations({ locale, namespace: 'productPage.meta' }),
    getProductBySlug(slug),
  ]);
  if (!rawProduct) return { title: t('notFoundTitle') };
  const product = localizeProduct(rawProduct, locale);
  return buildMetadata({
    locale,
    path: `/products/${product.slug}`,
    title: t('titleTemplate', { name: product.name }),
    description: (product.description || '').slice(0, 160),
  });
}

export default async function Page({ params }) {
  const { locale, slug } = await params;
  const [t, rawProduct, allActive] = await Promise.all([
    getTranslations({ locale, namespace: 'productPage' }),
    getProductBySlug(slug),
    getActiveProducts(),
  ]);
  if (!rawProduct) notFound();

  const product = localizeProduct(rawProduct, locale);
  const categoryLabel = getCategoryLabel(product.category, locale);
  const related = localizeProducts(
    allActive.filter((p) => p.category === product.category && p.slug !== product.slug).slice(0, 3),
    locale,
  );

  return (
    <main id="main-content">
      <Hero
        compact
        title={product.name}
        subtitle={product.scientific}
        crumbs={[
          { label: t('crumbs.products'), href: '/products' },
          { label: categoryLabel, href: `/products?category=${product.category}` },
          { label: product.name },
        ]}
      />
      <section className="st-section">
        <div className="container st-detail">
          <div className="st-detail-media">
            <img src={product.image} alt={product.imageAlt || product.name} />
          </div>
          <div className="st-detail-info">
            <span className="st-card-tag st-card-tag--inline">{categoryLabel}</span>
            <Price product={product} large />
            <p className="st-detail-desc">{product.description}</p>
            {product.certification ? <p className="st-cert">✔ {product.certification}</p> : null}
            <ProductPurchase product={product} />
          </div>
        </div>

        <div className="container st-detail-extra">
          <div className="st-panel">
            <h2>{t('sections.specifications')}</h2>
            <dl className="st-specs">
              {product.specs.map((s) => (
                <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>
              ))}
            </dl>
            {product.applications.length ? (
              <>
                <h3>{t('sections.applications')}</h3>
                <div className="st-tags">{product.applications.map((a) => <span key={a}>{a}</span>)}</div>
              </>
            ) : null}
            {product.packaging.length ? (
              <>
                <h3>{t('sections.packaging')}</h3>
                <div className="st-tags">{product.packaging.map((a) => <span key={a}>{a}</span>)}</div>
              </>
            ) : null}
            <p className="st-demo-note">
              {t.rich('quoteNote', {
                link: (chunks) => <Link href={`/contact?product=${product.slug}`}>{chunks}</Link>,
              })}
            </p>
          </div>
        </div>

        {related.length ? (
          <div className="container">
            <h2 className="st-related-title">{t('sections.relatedProducts')}</h2>
            <div className="st-grid">{related.map((p) => <ProductCard key={p.slug} product={p} />)}</div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
