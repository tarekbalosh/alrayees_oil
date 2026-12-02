import { getTranslations } from 'next-intl/server';
import { Link } from '../../../../i18n/navigation';
import { buildMetadata } from '../../../../lib/i18nMetadata';
import CartProvider from '../../../../components/store/CartProvider';
import CategoryCatalogProvider from '../../../../components/category/CategoryCatalogContext';
import CategoryCardFooter from '../../../../components/category/CategoryCardFooter';
import { getCategoryProductMap } from '../../../../lib/categoryProducts';

export const dynamic = 'force-dynamic';

const AGRI_SLUGS = [
  'chemical-fertilizers',
  'organic-fertilizers',
  'liming-agents',
  'herbicides',
  'insecticides',
  'fungicides',
];

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'agriPage.meta' });
  return buildMetadata({
    locale,
    path: '/agricultural-inputs',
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

const FERTILIZER_GROUP = [
  { key: 'chemicalFertilizers', slug: 'chemical-fertilizers', id: 'prod-chem-fert', delay: '0', img: '/assets/images/chemical_fertilizers_2.jpg' },
  { key: 'organicFertilizers', slug: 'organic-fertilizers', id: 'prod-org-fert', delay: '100', img: '/assets/images/organic_fertilizers_2.jpg' },
  { key: 'limingAgents', slug: 'liming-agents', id: 'prod-lime', delay: '200', img: '/assets/images/liming.jpg' },
];

const CROP_PROTECTION_GROUP = [
  { key: 'herbicides', slug: 'herbicides', id: 'prod-herb', delay: '0', img: '/assets/images/herbicides.jpg' },
  { key: 'insecticides', slug: 'insecticides', id: 'prod-insect', delay: '100', img: '/assets/images/insecticides.jpg' },
  { key: 'fungicides', slug: 'fungicides', id: 'prod-fungi', delay: '200', img: '/assets/images/fungicides.jpg' },
];

export default async function Page() {
  const [productMap, t] = await Promise.all([
    getCategoryProductMap(AGRI_SLUGS),
    getTranslations('agriPage'),
  ]);

  const renderCard = (card) => {
    const apps = t.raw(`products.${card.key}.apps`);
    return (
      <article key={card.slug} className="product-card reveal" data-delay={card.delay} aria-labelledby={card.id}>
        <div className="product-card-image">
          <img src={card.img} alt={t(`products.${card.key}.imgAlt`)} loading="lazy" />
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
          <img src="/assets/images/agricultural_inputs_bg.webp" alt="" className="page-hero-bg" loading="eager" fetchPriority="high" />
        </div>
        <div className="hero-layer hero-layer-fx" data-depth="1">
          {/* pulsing sun glow */}
          <span className="fx fx-sun" style={{ right: "5%", top: "2%", width: "240px", height: "240px" }}></span>
          {/* gliding birds */}
          <svg className="fx fx-glide" style={{ top: "14%", width: "26px", "--dur": "36s" }} viewBox="0 0 24 10">
            <path d="M1 8Q6.5 1 12 7Q17.5 1 23 8" fill="none" stroke="#5a7263" strokeWidth="1.8" strokeLinecap="round"></path>
          </svg>
          {" "}
          <svg className="fx fx-glide" style={{ top: "22%", width: "19px", "--dur": "44s", "--delay": "-19s" }} viewBox="0 0 24 10">
            <path d="M1 8Q6.5 1 12 7Q17.5 1 23 8" fill="none" stroke="#6a8073" strokeWidth="1.8" strokeLinecap="round"></path>
          </svg>
          {" "}
          <svg className="fx fx-glide fx-m-hide" style={{ top: "9%", width: "15px", "--dur": "30s", "--delay": "-9s" }} viewBox="0 0 24 10">
            <path d="M1 8Q6.5 1 12 7Q17.5 1 23 8" fill="none" stroke="#5a7263" strokeWidth="1.8" strokeLinecap="round"></path>
          </svg>
          {/* rising pollen */}
          <span className="fx fx-rise fx-dot" style={{ left: "24%", width: "6px", height: "6px", "--dur": "11s", "--delay": "-2s" }}></span>
          {" "}
          <span className="fx fx-rise fx-dot" style={{ left: "41%", width: "5px", height: "5px", "--dur": "9s", "--delay": "-6s" }}></span>
          {" "}
          <span className="fx fx-rise fx-dot" style={{ left: "58%", width: "7px", height: "7px", "--dur": "13s", "--delay": "-4s" }}></span>
          {" "}
          <span className="fx fx-rise fx-dot fx-m-hide" style={{ left: "72%", width: "5px", height: "5px", "--dur": "10s", "--delay": "-8s" }}></span>
          {" "}
          <span className="fx fx-rise fx-dot fx-m-hide" style={{ left: "86%", width: "6px", height: "6px", "--dur": "12s", "--delay": "-1s" }}></span>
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
      <CategoryCatalogProvider initialProducts={productMap} slugs={AGRI_SLUGS}>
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
        {/* Fertilizers */}
        <div className="product-category-divider reveal">
          <h3>
            {t('catalog.dividerFertilizers')}
          </h3>
          <div className="line"></div>
        </div>
        <div className="products-grid products-grid--trio">
          {FERTILIZER_GROUP.map(renderCard)}
        </div>
        {/* Crop Protection */}
        <div className="product-category-divider reveal" style={{ marginTop: "var(--space-20)" }}>
          <h3>
            {t('catalog.dividerCropProtection')}
          </h3>
          <div className="line"></div>
        </div>
        <div className="products-grid products-grid--trio">
          {CROP_PROTECTION_GROUP.map(renderCard)}
        </div>
        {/* /crop protection grid */}
      </div>
    </main>
      </CategoryCatalogProvider>
    </CartProvider>
    <section className="product-cta-banner" aria-labelledby="agri-cta-h2">
      <div className="container" style={{ position: "relative", zIndex: "1" }}>
        <h2 id="agri-cta-h2" style={{ color: "var(--white)" }}>
          {t('cta.heading')}
        </h2>
        <p>
          {t('cta.text')}
        </p>
        <div className="btn-group">
          <Link href="/contact" className="btn btn-primary btn-lg">
            {t('cta.specsBtn')}
          </Link>
          {" "}
          <a href="mailto:info@alrayeesmy.com" className="btn btn-outline btn-lg">
            {t('cta.emailBtn')}
          </a>
        </div>
      </div>
    </section>
    <div id="footer-placeholder"></div>
    </>
  );
}
