import { getTranslations } from 'next-intl/server';
import { Link } from '../../../../i18n/navigation';
import { buildMetadata } from '../../../../lib/i18nMetadata';
import CartProvider from '../../../../components/store/CartProvider';
import CategoryCatalogProvider from '../../../../components/category/CategoryCatalogContext';
import CategoryCardFooter from '../../../../components/category/CategoryCardFooter';
import { getCategoryProductMap } from '../../../../lib/categoryProducts';

export const dynamic = 'force-dynamic';

const OIL_SLUGS = ['soybean-oil', 'palm-oil', 'sunflower-oil', 'corn-oil', 'canola-oil', 'olive-oil'];

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'vegOilsPage.meta' });
  return buildMetadata({
    locale,
    path: '/vegetable-oils',
    title: t('title'),
    description: t('description'),
    keywords: t('keywords'),
    ogTitle: t('ogTitle'),
    ogDescription: t('ogDescription'),
  });
}

// <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"> + <meta name="theme-color" content="#123c29">
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: "#123c29",
};

const OIL_CARDS = [
  { key: 'soybean', slug: 'soybean-oil', id: 'prod-soybean', delay: '0', img: '/assets/images/soya_2.jpg' },
  { key: 'palm', slug: 'palm-oil', id: 'prod-palm', delay: '100', img: '/assets/images/palm.jpg' },
  { key: 'sunflower', slug: 'sunflower-oil', id: 'prod-sunflower', delay: '200', img: '/assets/images/sun_flower.jpg' },
  { key: 'corn', slug: 'corn-oil', id: 'prod-corn', delay: '0', img: '/assets/images/corn.jpg' },
  { key: 'canola', slug: 'canola-oil', id: 'prod-canola', delay: '100', img: '/assets/images/canola.jpg' },
  { key: 'olive', slug: 'olive-oil', id: 'prod-olive', delay: '200', img: '/assets/images/olives.jpg' },
];

export default async function Page() {
  const [productMap, t] = await Promise.all([
    getCategoryProductMap(OIL_SLUGS),
    getTranslations('vegOilsPage'),
  ]);
  return (
    <>
    <div id="page-loader" role="status" aria-label={t('loader.aria')}>
      <svg className="loader-logo" viewBox="0 0 1200 800" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="515" cy="255" r="70" fill="white" stroke="#123c29" strokeWidth="3"></circle>
        {" "}
        <path d="M450 255C470 235 560 235 580 255" stroke="#123c29" strokeWidth="2" opacity="0.5"></path>
        {" "}
        <path d="M450 275C470 295 560 295 580 275" stroke="#123c29" strokeWidth="2" opacity="0.5"></path>
        {" "}
        <path d="M515 185C495 220 495 290 515 325" stroke="#123c29" strokeWidth="2" opacity="0.5"></path>
        {" "}
        <path d="M365 315C470 180 670 180 775 255" stroke="#123c29" strokeWidth="18" strokeLinecap="round" fill="none"></path>
        {" "}
        <path d="M420 470L590 120L760 470H670L590 285L510 470H420Z" fill="#123c29"></path>
        {" "}
        <path d="M690 160H860C930 160 980 205 980 270C980 320 945 355 900 365L995 470H905L830 385H775V470H690V160ZM775 235V315H845C880 315 900 300 900 275C900 250 880 235 845 235H775Z" fill="#e8a317"></path>
        {" "}
        <text x="600" y="610" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="88" fontWeight="700" fill="#123c29">
          Al Rayees
        </text>
        {" "}
        <line x1="250" y1="675" x2="420" y2="675" stroke="#e8a317" strokeWidth="3"></line>
        {" "}
        <line x1="780" y1="675" x2="950" y2="675" stroke="#e8a317" strokeWidth="3"></line>
        {" "}
        <text x="600" y="695" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="42" letterSpacing="12" fill="#e8a317">
          SDN BHD
        </text>
      </svg>
      <div className="loader-bar-track">
        <div className="loader-bar-fill"></div>
      </div>
      <p className="loader-text">
        {t('loader.text')}
      </p>
    </div>
    <div id="nav-placeholder"></div>
    {/* PAGE HERO */}
    <header className="page-hero page-hero--motion" aria-labelledby="page-h1">
      <div className="hero-motion" aria-hidden="true">
        <div className="hero-layer hero-layer-bg" data-depth="0.45">
          <img src="/assets/images/vegetable_oils_bg.webp" alt="" className="page-hero-bg" loading="eager" fetchPriority="high" />
        </div>
        <div className="hero-layer hero-layer-fx" data-depth="1">
          {/* drifting olive leaves */}
          <svg className="fx fx-fall" style={{ left: "14%", width: "26px", "--dur": "19s", "--delay": "-6s" }} viewBox="0 0 24 12">
            <ellipse cx="12" cy="6" rx="11" ry="5" fill="#96ab72"></ellipse>
          </svg>
          {" "}
          <svg className="fx fx-fall" style={{ left: "34%", width: "20px", "--dur": "23s", "--delay": "-14s" }} viewBox="0 0 24 12">
            <ellipse cx="12" cy="6" rx="11" ry="5" fill="#88a061"></ellipse>
          </svg>
          {" "}
          <svg className="fx fx-fall fx-m-hide" style={{ left: "57%", width: "30px", "--dur": "17s", "--delay": "-2s" }} viewBox="0 0 24 12">
            <ellipse cx="12" cy="6" rx="11" ry="5" fill="#a3b77f"></ellipse>
          </svg>
          {" "}
          <svg className="fx fx-fall fx-m-hide" style={{ left: "80%", width: "22px", "--dur": "21s", "--delay": "-10s" }} viewBox="0 0 24 12">
            <ellipse cx="12" cy="6" rx="11" ry="5" fill="#8ea567"></ellipse>
          </svg>
          {/* rising oil droplets */}
          <svg className="fx fx-rise" style={{ left: "46%", width: "16px", "--dur": "11s", "--delay": "-3s" }} viewBox="0 0 24 32">
            <path d="M12 1C8 9 4 14 4 20a8 8 0 0 0 16 0C20 14 16 9 12 1Z" fill="rgba(232,163,23,0.5)"></path>
            <circle cx="9" cy="20" r="2.4" fill="rgba(255,255,255,0.55)"></circle>
          </svg>
          {" "}
          <svg className="fx fx-rise" style={{ left: "64%", width: "20px", "--dur": "14s", "--delay": "-8s" }} viewBox="0 0 24 32">
            <path d="M12 1C8 9 4 14 4 20a8 8 0 0 0 16 0C20 14 16 9 12 1Z" fill="rgba(210,148,0,0.45)"></path>
            <circle cx="9" cy="20" r="2.4" fill="rgba(255,255,255,0.5)"></circle>
          </svg>
          {" "}
          <svg className="fx fx-rise fx-m-hide" style={{ left: "76%", width: "13px", "--dur": "9s", "--delay": "-1s" }} viewBox="0 0 24 32">
            <path d="M12 1C8 9 4 14 4 20a8 8 0 0 0 16 0C20 14 16 9 12 1Z" fill="rgba(245,184,42,0.5)"></path>
            <circle cx="9" cy="20" r="2.4" fill="rgba(255,255,255,0.55)"></circle>
          </svg>
          {" "}
          <svg className="fx fx-rise fx-m-hide" style={{ left: "30%", width: "14px", "--dur": "13s", "--delay": "-6s" }} viewBox="0 0 24 32">
            <path d="M12 1C8 9 4 14 4 20a8 8 0 0 0 16 0C20 14 16 9 12 1Z" fill="rgba(232,163,23,0.4)"></path>
            <circle cx="9" cy="20" r="2.4" fill="rgba(255,255,255,0.5)"></circle>
          </svg>
          {/* slow-spinning sunflower */}
          <svg className="fx" style={{ right: "5%", bottom: "-28px", width: "108px" }} viewBox="0 0 100 100">
            <g className="fx-spin" fill="#dd9330">
              <ellipse cx="50" cy="22" rx="9.5" ry="19"></ellipse>
              {" "}
              <ellipse cx="50" cy="22" rx="9.5" ry="19" transform="rotate(45 50 50)"></ellipse>
              {" "}
              <ellipse cx="50" cy="22" rx="9.5" ry="19" transform="rotate(90 50 50)"></ellipse>
              {" "}
              <ellipse cx="50" cy="22" rx="9.5" ry="19" transform="rotate(135 50 50)"></ellipse>
              {" "}
              <ellipse cx="50" cy="22" rx="9.5" ry="19" transform="rotate(180 50 50)"></ellipse>
              {" "}
              <ellipse cx="50" cy="22" rx="9.5" ry="19" transform="rotate(225 50 50)"></ellipse>
              {" "}
              <ellipse cx="50" cy="22" rx="9.5" ry="19" transform="rotate(270 50 50)"></ellipse>
              {" "}
              <ellipse cx="50" cy="22" rx="9.5" ry="19" transform="rotate(315 50 50)"></ellipse>
            </g>
            {" "}
            <circle cx="50" cy="50" r="15" fill="#6f4f21"></circle>
          </svg>
        </div>
        <div className="hero-sweep"></div>
      </div>
      <div className="page-hero-deco"></div>
      <div className="container page-hero-inner">
        <nav className="page-hero-breadcrumb" aria-label={t('hero.breadcrumbAria')}>
          <Link href="/">
            {t('hero.home')}
          </Link>
          <span className="sep">
            ›
          </span>
          <span>
            {t('hero.current')}
          </span>
        </nav>
        <h1 id="page-h1">
          {t('hero.title')}
        </h1>
        <p>
          {t('hero.subtitle')}
        </p>
      </div>
    </header>
    {/* PRODUCTS */}
    <CartProvider>
      <CategoryCatalogProvider initialProducts={productMap} slugs={OIL_SLUGS}>
    <main className="products-section section" id="main-content">
      <div className="container">
        <div className="product-section-header reveal">
          <span className="section-label">
            {t('catalog.label')}
          </span>
          <h2>
            {t('catalog.heading')}
          </h2>
          <p>
            {t('catalog.intro')}
          </p>
        </div>
        <div className="products-grid">
          {OIL_CARDS.map((card) => {
            const apps = t.raw(`products.${card.key}.apps`);
            return (
              <article key={card.slug} className="product-card reveal" data-delay={card.delay} aria-labelledby={card.id}>
                <div className="product-card-image">
                  <img src={card.img} alt={t(`products.${card.key}.imgAlt`)} loading="lazy" />
                  {" "}
                  <span className="product-tag">
                    {t('catalog.tag')}
                  </span>
                  {" "}
                  <span className="product-export-badge">
                    {t('catalog.exportReady')}
                  </span>
                </div>
                <div className="product-card-body">
                  <h3 id={card.id}>
                    {t(`products.${card.key}.name`)}
                  </h3>
                  <p className="product-scientific">
                    {t(`products.${card.key}.scientific`)}
                  </p>
                  <p>
                    {t(`products.${card.key}.desc`)}
                  </p>
                  <div className="product-specs">
                    <div className="product-spec-item">
                      <span className="spec-label">
                        {t(`products.${card.key}.spec1Label`)}
                      </span>
                      <span className="spec-value">
                        {t(`products.${card.key}.spec1Val`)}
                      </span>
                    </div>
                    <div className="product-spec-item">
                      <span className="spec-label">
                        {t(`products.${card.key}.spec2Label`)}
                      </span>
                      <span className="spec-value">
                        {t(`products.${card.key}.spec2Val`)}
                      </span>
                    </div>
                    <div className="product-spec-item">
                      <span className="spec-label">
                        {t(`products.${card.key}.spec3Label`)}
                      </span>
                      <span className="spec-value">
                        {t(`products.${card.key}.spec3Val`)}
                      </span>
                    </div>
                    <div className="product-spec-item">
                      <span className="spec-label">
                        {t(`products.${card.key}.spec4Label`)}
                      </span>
                      <span className="spec-value">
                        {t(`products.${card.key}.spec4Val`)}
                      </span>
                    </div>
                  </div>
                  <div className="product-applications">
                    <span className="apps-label">
                      {t('catalog.applicationsLabel')}
                    </span>
                    <div className="apps-tags">
                      {apps.map((app) => (
                        <span key={app} className="app-tag">
                          {app}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="product-packaging">
                    <span className="packaging-icon">
                      📦
                    </span>
                    {t(`products.${card.key}.packaging`)}
                  </div>
                  <CategoryCardFooter slug={card.slug} certification={t(`products.${card.key}.cert`)} />
                </div>
              </article>
            );
          })}
        </div>
        {/* /products-grid */}
      </div>
    </main>
      </CategoryCatalogProvider>
    </CartProvider>
    {/* Advantages of Our Vegetable Oils */}
    <section className="advantages-section section" aria-labelledby="advantages-heading">
      <div className="container">
        <div className="product-section-header reveal">
          <span className="section-label">
            {t('advantages.label')}
          </span>
          <h2 id="advantages-heading">
            {t('advantages.heading')}
          </h2>
          <p style={{ maxWidth: "620px", margin: "var(--space-4) auto 0" }}>
            {t('advantages.intro')}
          </p>
        </div>
        <div className="advantages-grid" style={{ marginTop: "var(--space-12)" }}>
          {/* Advantage 1 */}
          <article className="advantage-card reveal" data-delay="0" aria-labelledby="adv-heart">
            <div className="advantage-icon-wrap">
              <img src="/assets/images/heart-health.png" alt={t('advantages.heartAlt')} className="advantage-icon-img" loading="lazy" />
            </div>
            <h4 id="adv-heart">
              {t('advantages.heartTitle')}
            </h4>
            <p>
              {t('advantages.heartText')}
            </p>
          </article>
          {/* Advantage 2 */}
          <article className="advantage-card reveal" data-delay="100" aria-labelledby="adv-omega">
            <div className="advantage-icon-wrap">
              <img src="/assets/images/omega-3.png" alt={t('advantages.omegaAlt')} className="advantage-icon-img" loading="lazy" />
            </div>
            <h4 id="adv-omega">
              {t('advantages.omegaTitle')}
            </h4>
            <p>
              {t('advantages.omegaText')}
            </p>
          </article>
          {/* Advantage 3 */}
          <article className="advantage-card reveal" data-delay="200" aria-labelledby="adv-antiox">
            <div className="advantage-icon-wrap">
              <img src="/assets/images/antioxidant-properties.png" alt={t('advantages.antioxAlt')} className="advantage-icon-img" loading="lazy" />
            </div>
            <h4 id="adv-antiox">
              {t('advantages.antioxTitle')}
            </h4>
            <p>
              {t('advantages.antioxText')}
            </p>
          </article>
          {/* Advantage 4 */}
          <article className="advantage-card reveal" data-delay="300" aria-labelledby="adv-anti-inflam">
            <div className="advantage-icon-wrap">
              <img src="/assets/images/anti-inflammatory.png" alt={t('advantages.antiInflamAlt')} className="advantage-icon-img" loading="lazy" />
            </div>
            <h4 id="adv-anti-inflam">
              {t('advantages.antiInflamTitle')}
            </h4>
            <p>
              {t('advantages.antiInflamText')}
            </p>
          </article>
          {/* Advantage 5 */}
          <article className="advantage-card reveal" data-delay="400" aria-labelledby="adv-versatile">
            <div className="advantage-icon-wrap">
              <img src="/assets/images/versatile-culinary-use.png" alt={t('advantages.versatileAlt')} className="advantage-icon-img" loading="lazy" />
            </div>
            <h4 id="adv-versatile">
              {t('advantages.versatileTitle')}
            </h4>
            <p>
              {t('advantages.versatileText')}
            </p>
          </article>
          {/* Advantage 6 */}
          <article className="advantage-card reveal" data-delay="500" aria-labelledby="adv-halal">
            <div className="advantage-icon-wrap">
              <img src="/assets/images/halal.png" alt={t('advantages.halalAlt')} className="advantage-icon-img" loading="lazy" />
            </div>
            <h4 id="adv-halal">
              {t('advantages.halalTitle')}
            </h4>
            <p>
              {t('advantages.halalText')}
            </p>
          </article>
        </div>
      </div>
    </section>
    {/* CTA Banner */}
    <section className="product-cta-banner" aria-labelledby="oils-cta-h2">
      <div className="container" style={{ position: "relative", zIndex: "1" }}>
        <h2 id="oils-cta-h2" style={{ color: "var(--white)" }}>
          {t('cta.heading')}
        </h2>
        <p>
          {t('cta.text')}
        </p>
        <div className="btn-group">
          <Link href="/contact" className="btn btn-primary btn-lg">
            {t('cta.quoteBtn')}
          </Link>
          {" "}
          <a href="tel:+601168206810" className="btn btn-outline btn-lg">
            📞 <span dir="ltr">+60 11 6820 6810</span>
          </a>
        </div>
      </div>
    </section>
    <div id="footer-placeholder"></div>
    </>
  );
}
