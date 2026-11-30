import { notFound } from 'next/navigation';
import Link from 'next/link';
import Hero from '../../../../components/store/Hero';
import Price from '../../../../components/store/Price';
import ProductPurchase from '../../../../components/store/ProductPurchase';
import ProductCard from '../../../../components/store/ProductCard';
import { getActiveProducts, getProductBySlug } from '../../../../lib/products.js';
import { getCategoryLabel } from '../../../../lib/storeClient.js';

export const dynamic = 'force-dynamic';
export const dynamicParams = true;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: 'Product not found | Al Rayees SDN BHD' };
  return {
    title: `${product.name} | Al Rayees SDN BHD`,
    description: product.description.slice(0, 160),
    alternates: { canonical: `https://www.alrayeesmy.com/products/${product.slug}` },
  };
}

export default async function Page({ params }) {
  const { slug } = await params;
  const [product, allActive] = await Promise.all([
    getProductBySlug(slug),
    getActiveProducts(),
  ]);
  if (!product) notFound();

  const related = allActive.filter((p) => p.category === product.category && p.slug !== product.slug).slice(0, 3);

  return (
    <main id="main-content">
      <Hero
        compact
        title={product.name}
        subtitle={product.scientific}
        crumbs={[
          { label: 'Products', href: '/products' },
          { label: getCategoryLabel(product.category), href: `/products?category=${product.category}` },
          { label: product.name },
        ]}
      />
      <section className="st-section">
        <div className="container st-detail">
          <div className="st-detail-media">
            <img src={product.image} alt={product.imageAlt || product.name} />
          </div>
          <div className="st-detail-info">
            <span className="st-card-tag st-card-tag--inline">{getCategoryLabel(product.category)}</span>
            <Price product={product} large />
            <p className="st-detail-desc">{product.description}</p>
            {product.certification ? <p className="st-cert">✔ {product.certification}</p> : null}
            <ProductPurchase product={product} />
          </div>
        </div>

        <div className="container st-detail-extra">
          <div className="st-panel">
            <h2>Specifications</h2>
            <dl className="st-specs">
              {product.specs.map((s) => (
                <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>
              ))}
            </dl>
            {product.applications.length ? (
              <>
                <h3>Applications</h3>
                <div className="st-tags">{product.applications.map((a) => <span key={a}>{a}</span>)}</div>
              </>
            ) : null}
            {product.packaging.length ? (
              <>
                <h3>Packaging</h3>
                <div className="st-tags">{product.packaging.map((a) => <span key={a}>{a}</span>)}</div>
              </>
            ) : null}
            <p className="st-demo-note">
              Need custom bulk terms or container specifications? <Link href={`/contact?product=${product.slug}`}>Request an official quote</Link>.
            </p>
          </div>
        </div>

        {related.length ? (
          <div className="container">
            <h2 className="st-related-title">Related products</h2>
            <div className="st-grid">{related.map((p) => <ProductCard key={p.slug} product={p} />)}</div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
