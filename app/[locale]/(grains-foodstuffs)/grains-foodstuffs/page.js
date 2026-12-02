import { getTranslations } from 'next-intl/server';
import { Link } from '../../../../i18n/navigation';
import { buildMetadata } from '../../../../lib/i18nMetadata';
import CartProvider from '../../../../components/store/CartProvider';
import CategoryCatalogProvider from '../../../../components/category/CategoryCatalogContext';
import CategoryCardFooter from '../../../../components/category/CategoryCardFooter';
import { getCategoryProductMap } from '../../../../lib/categoryProducts';

export const dynamic = 'force-dynamic';

const GRAIN_SLUGS = ['rice', 'wheat', 'beans', 'lentils', 'tea', 'coffee', 'sugar', 'salt'];

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'grainsPage.meta' });
  return buildMetadata({
    locale,
    path: '/grains-foodstuffs',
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

const GRAINS_GROUP = [
  { key: 'rice', slug: 'rice', id: 'prod-rice', delay: '0', img: '/assets/images/rice.jpg', decoding: 'async' },
  { key: 'wheat', slug: 'wheat', id: 'prod-wheat', delay: '100', img: '/assets/images/wheat_2.jpg' },
  { key: 'beans', slug: 'beans', id: 'prod-beans', delay: '200', img: '/assets/images/mix_beans.webp' },
  { key: 'lentils', slug: 'lentils', id: 'prod-lentils', delay: '100', img: '/assets/images/lentils.jpg' },
];

const BEVERAGES_GROUP = [
  { key: 'tea', slug: 'tea', id: 'prod-tea', delay: '0', img: '/assets/images/tea.jpg' },
  { key: 'coffee', slug: 'coffee', id: 'prod-coffee', delay: '100', img: '/assets/images/coffee.jpg', decoding: 'async' },
  { key: 'sugar', slug: 'sugar', id: 'prod-sugar', delay: '200', img: '/assets/images/sugar.jpg' },
  { key: 'salt', slug: 'salt', id: 'prod-salt', delay: '0', img: '/assets/images/salt.jpg' },
];

export default async function Page() {
  const [productMap, t] = await Promise.all([
    getCategoryProductMap(GRAIN_SLUGS),
    getTranslations('grainsPage'),
  ]);

  const renderCard = (card) => {
    const apps = t.raw(`products.${card.key}.apps`);
    return (
      <article key={card.slug} className="product-card reveal" data-delay={card.delay} aria-labelledby={card.id}>
        <div className="product-card-image">
          <img src={card.img} alt={t(`products.${card.key}.imgAlt`)} loading="lazy" decoding={card.decoding} />
          {" "}
          <span className="product-tag">
            {t(`products.${card.key}.tag`)}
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
  };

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
    <header className="page-hero page-hero--motion" aria-labelledby="page-h1">
      <div className="hero-motion" aria-hidden="true">
        <div className="hero-layer hero-layer-bg" data-depth="0.45">
          <img src="/assets/images/grains_basic_foodstuffs_bg.webp" alt="" className="page-hero-bg" loading="eager" fetchPriority="high" />
        </div>
        <div className="hero-layer hero-layer-fx" data-depth="1">
          {/* drifting grains & seeds */}
          <svg className="fx fx-fall" style={{ left: "10%", width: "15px", "--dur": "20s", "--delay": "-5s" }} viewBox="0 0 14 22">
            <ellipse cx="7" cy="11" rx="6" ry="10" fill="#d3b075"></ellipse>
          </svg>
          {" "}
          <svg className="fx fx-fall" style={{ left: "26%", width: "34px", "--dur": "24s", "--delay": "-16s" }} viewBox="0 0 40 30">
            <g fill="#c19a62">
              <ellipse cx="20" cy="14" rx="5" ry="11"></ellipse>
              <ellipse cx="10" cy="16" rx="5" ry="11" transform="rotate(-26 10 16)"></ellipse>
              <ellipse cx="30" cy="16" rx="5" ry="11" transform="rotate(26 30 16)"></ellipse>
            </g>
          </svg>
          {" "}
          <svg className="fx fx-fall" style={{ left: "44%", width: "13px", "--dur": "16s", "--delay": "-2s" }} viewBox="0 0 14 22">
            <ellipse cx="7" cy="11" rx="6" ry="10" fill="#b98d5e"></ellipse>
          </svg>
          {" "}
          <svg className="fx fx-fall fx-m-hide" style={{ left: "60%", width: "17px", "--dur": "22s", "--delay": "-11s" }} viewBox="0 0 14 22">
            <ellipse cx="7" cy="11" rx="6" ry="10" fill="#d8bd8a"></ellipse>
          </svg>
          {" "}
          <svg className="fx fx-fall fx-m-hide" style={{ left: "74%", width: "30px", "--dur": "18s", "--delay": "-7s" }} viewBox="0 0 40 30">
            <g fill="#cda76e">
              <ellipse cx="20" cy="14" rx="5" ry="11"></ellipse>
              <ellipse cx="10" cy="16" rx="5" ry="11" transform="rotate(-26 10 16)"></ellipse>
              <ellipse cx="30" cy="16" rx="5" ry="11" transform="rotate(26 30 16)"></ellipse>
            </g>
          </svg>
          {" "}
          <svg className="fx fx-fall fx-m-hide" style={{ left: "88%", width: "14px", "--dur": "21s", "--delay": "-13s" }} viewBox="0 0 14 22">
            <ellipse cx="7" cy="11" rx="6" ry="10" fill="#c9a36a"></ellipse>
          </svg>
          {/* swaying wheat heads */}
          <svg className="fx fx-sway" style={{ right: "12%", bottom: "-6px", width: "30px", "--dur": "5.5s" }} viewBox="0 0 28 84">
            <path d="M14 84V16" stroke="#b98d5e" strokeWidth="2.4" fill="none"></path>
            {" "}
            <g fill="#c9a36a">
              <ellipse cx="14" cy="12" rx="4.5" ry="9"></ellipse>
              {" "}
              <ellipse cx="8" cy="24" rx="4.5" ry="9" transform="rotate(-24 8 24)"></ellipse>
              {" "}
              <ellipse cx="20" cy="24" rx="4.5" ry="9" transform="rotate(24 20 24)"></ellipse>
              {" "}
              <ellipse cx="8" cy="40" rx="4.5" ry="9" transform="rotate(-24 8 40)"></ellipse>
              {" "}
              <ellipse cx="20" cy="40" rx="4.5" ry="9" transform="rotate(24 20 40)"></ellipse>
              {" "}
              <ellipse cx="8" cy="56" rx="4.5" ry="9" transform="rotate(-24 8 56)"></ellipse>
              {" "}
              <ellipse cx="20" cy="56" rx="4.5" ry="9" transform="rotate(24 20 56)"></ellipse>
            </g>
          </svg>
          {" "}
          <svg className="fx fx-sway fx-m-hide" style={{ right: "27%", bottom: "-14px", width: "24px", "--dur": "6.4s", "--delay": "-2.2s" }} viewBox="0 0 28 84">
            <path d="M14 84V16" stroke="#c9a36a" strokeWidth="2.4" fill="none"></path>
            {" "}
            <g fill="#d8bd8a">
              <ellipse cx="14" cy="12" rx="4.5" ry="9"></ellipse>
              {" "}
              <ellipse cx="8" cy="24" rx="4.5" ry="9" transform="rotate(-24 8 24)"></ellipse>
              {" "}
              <ellipse cx="20" cy="24" rx="4.5" ry="9" transform="rotate(24 20 24)"></ellipse>
              {" "}
              <ellipse cx="8" cy="40" rx="4.5" ry="9" transform="rotate(-24 8 40)"></ellipse>
              {" "}
              <ellipse cx="20" cy="40" rx="4.5" ry="9" transform="rotate(24 20 40)"></ellipse>
              {" "}
              <ellipse cx="8" cy="56" rx="4.5" ry="9" transform="rotate(-24 8 56)"></ellipse>
              {" "}
              <ellipse cx="20" cy="56" rx="4.5" ry="9" transform="rotate(24 20 56)"></ellipse>
            </g>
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
    <CartProvider>
      <CategoryCatalogProvider initialProducts={productMap} slugs={GRAIN_SLUGS}>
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
        {/* Grains Sub-category */}
        <div className="product-category-divider reveal">
          <h3>
            {t('catalog.dividerGrains')}
          </h3>
          <div className="line"></div>
        </div>
        <div className="products-grid">
          {GRAINS_GROUP.map(renderCard)}
        </div>
        {/* /grains grid */}
        {/* Beverages & Sweeteners Sub-category */}
        <div className="product-category-divider reveal" style={{ marginTop: "var(--space-20)" }}>
          <h3>
            {t('catalog.dividerBeverages')}
          </h3>
          <div className="line"></div>
        </div>
        <div className="products-grid">
          {BEVERAGES_GROUP.map(renderCard)}
        </div>
        {/* /beverages grid */}
      </div>
    </main>
      </CategoryCatalogProvider>
    </CartProvider>
    <section className="product-cta-banner" aria-labelledby="grains-cta-h2">
      <div className="container" style={{ position: "relative", zIndex: "1" }}>
        <h2 id="grains-cta-h2" style={{ color: "var(--white)" }}>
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
