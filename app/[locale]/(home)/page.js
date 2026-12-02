import { getTranslations } from 'next-intl/server';
import { Link } from '../../../i18n/navigation';
import { buildMetadata } from '../../../lib/i18nMetadata';
import PaymentButton from '../../../components/PaymentButton';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'home.meta' });
  return buildMetadata({
    locale,
    path: '/',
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

const TICKER_ITEMS = [
  { icon: '🫒', key: 'oils' },
  { icon: '🌾', key: 'grains' },
  { icon: '🌱', key: 'inputs' },
  { icon: '🚢', key: 'logistics' },
  { icon: '🌍', key: 'countries' },
  { icon: '🤝', key: 'partners' },
];

const COUNTRIES = [
  { flag: '🇲🇾', key: 'my' },
  { flag: '🇦🇪', key: 'ae' },
  { flag: '🇸🇦', key: 'sa' },
  { flag: '🇮🇳', key: 'in' },
  { flag: '🇨🇳', key: 'cn' },
  { flag: '🇮🇩', key: 'id' },
  { flag: '🇵🇰', key: 'pk' },
  { flag: '🇧🇩', key: 'bd' },
  { flag: '🇪🇬', key: 'eg' },
  { flag: '🇳🇬', key: 'ng' },
  { flag: '🇹🇷', key: 'tr' },
  { flag: '🇵🇭', key: 'ph' },
  { flag: '🇻🇳', key: 'vn' },
  { flag: '🇰🇪', key: 'ke' },
  { flag: '🇩🇪', key: 'de' },
  { flag: '🇬🇧', key: 'gb' },
  { flag: '🇳🇱', key: 'nl' },
  { flag: '🇧🇷', key: 'br' },
  { flag: '🇿🇦', key: 'za' },
  { flag: '🇦🇺', key: 'au' },
];

export default async function Page() {
  const t = await getTranslations('home');

  return (
    <>
    {/* Page Loader */}
    <div id="page-loader" role="status" aria-label={t('loader.aria')}>
      <img className="loader-logo" src="/assets/images/al_rayees_sdn_bhd_logo.png" alt={t('loader.logoAlt')} />
      <div className="loader-bar-track">
        <div className="loader-bar-fill"></div>
      </div>
      <p className="loader-text">
        {t('loader.text')}
      </p>
    </div>
    {/* Nav injected by components.js */}
    <div id="nav-placeholder"></div>
    {/* ═══════════════════════════════════════════════════
     HERO
════════════════════════════════════════════════════ */}
    <section id="hero" aria-label={t('hero.aria')}>
      <canvas id="hero-canvas" aria-hidden="true"></canvas>
      {" "}
      <canvas id="particle-canvas" aria-hidden="true"></canvas>
      <div className="hud-scanline" aria-hidden="true"></div>
      <div className="hero-content container">
        <div className="hero-inner">
          <div className="hero-text">
            <div className="hero-eyebrow">
              {t('hero.eyebrow')}
            </div>
            <h1 className="hero-title">
              {t('hero.titleLine1')}
              <br />
              {t('hero.titleMid')}
              <span className="accent">
                {t('hero.titleAccent')}
              </span>
            </h1>
            <p className="hero-subtitle">
              {t('hero.subtitle')}
            </p>
            <div className="hero-buttons">
              <Link href="/vegetable-oils" className="btn btn-primary btn-lg" id="hero-explore-btn">
                {t('hero.explore')}
              </Link>
              {" "}
              <Link href="/contact" className="btn btn-outline btn-lg" id="hero-contact-btn">
                {t('hero.quote')}
              </Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat">
                <span className="hero-stat-value" dir="ltr" data-count="50" data-suffix="+">
                  50+
                </span>
                {" "}
                <span className="hero-stat-label">
                  {t('hero.statCountries')}
                </span>
              </div>
              <div className="hero-stat">
                <span className="hero-stat-value" dir="ltr" data-count="200" data-suffix="+">
                  200+
                </span>
                {" "}
                <span className="hero-stat-label">
                  {t('hero.statProducts')}
                </span>
              </div>
              <div className="hero-stat">
                <span className="hero-stat-value" dir="ltr" data-count="15" data-suffix="yr">
                  15yr
                </span>
                {" "}
                <span className="hero-stat-label">
                  {t('hero.statExperience')}
                </span>
              </div>
            </div>
          </div>
          <div className="hero-globe" aria-hidden="true">
            <div className="globe-glow"></div>
            <div className="globe-ring globe-ring-1"></div>
            <div className="globe-ring globe-ring-2"></div>
            <div className="globe-ring globe-ring-3"></div>
            <canvas id="globe-canvas" aria-label={t('hero.globeAria')}></canvas>
          </div>
        </div>
      </div>
    </section>
    {/* TICKER / MARQUEE */}
    <div className="ticker-bar" aria-label={t('ticker.aria')}>
      <div className="ticker-inner">
        {TICKER_ITEMS.map((item) => (
          <span key={`a-${item.key}`} className="ticker-item">
            <span className="ticker-icon">{item.icon}</span>
            {" "}
            {t(`ticker.${item.key}`)}
          </span>
        ))}
        {/* duplicate set for seamless loop */}
        {TICKER_ITEMS.map((item) => (
          <span key={`b-${item.key}`} className="ticker-item">
            <span className="ticker-icon">{item.icon}</span>
            {" "}
            {t(`ticker.${item.key}`)}
          </span>
        ))}
      </div>
    </div>
    {/* ═══════════════════════════════════════════════════
     ABOUT SNAPSHOT
════════════════════════════════════════════════════ */}
    <section id="about" className="about-snapshot section" aria-labelledby="about-heading">
      <div className="container about-grid">
        <div className="about-image-wrap reveal reveal-left">
          <div className="about-slideshow" role="img" aria-label={t('aboutSnap.slideshowAria')}>
            <img className="about-slide" src="/assets/images/all_v_oil.jpg" alt={t('aboutSnap.alt.oils')} loading="lazy" />
            {" "}
            <img className="about-slide" src="/assets/images/canola.jpg" alt={t('aboutSnap.alt.canola')} loading="lazy" />
            {" "}
            <img className="about-slide" src="/assets/images/palm.jpg" alt={t('aboutSnap.alt.palm')} loading="lazy" />
            {" "}
            <img className="about-slide" src="/assets/images/olives.jpg" alt={t('aboutSnap.alt.olives')} loading="lazy" />
            {" "}
            <img className="about-slide" src="/assets/images/mix_grains_2.jpg" alt={t('aboutSnap.alt.grains')} loading="lazy" />
            {" "}
            <img className="about-slide" src="/assets/images/sun_flower.jpg" alt={t('aboutSnap.alt.sunflower')} loading="lazy" />
            {" "}
            <img className="about-slide" src="/assets/images/rice.jpg" alt={t('aboutSnap.alt.rice')} loading="lazy" />
            {" "}
            <img className="about-slide" src="/assets/images/coffee.jpg" alt={t('aboutSnap.alt.coffee')} loading="lazy" />
            {" "}
            <img className="about-slide" src="/assets/images/sugar.jpg" alt={t('aboutSnap.alt.sugar')} loading="lazy" />
            {" "}
            <span className="about-live-badge">
              <span className="live-dot"></span>
              {t('aboutSnap.live')}
            </span>
          </div>
          <div className="about-badge">
            <span className="about-badge-num" dir="ltr" data-count="15" data-suffix="+">
              15+
            </span>
            {" "}
            <span className="about-badge-label">
              {t('aboutSnap.badge')}
            </span>
          </div>
        </div>
        <div className="about-content reveal reveal-right">
          <span className="section-label">
            {t('aboutSnap.label')}
          </span>
          <h2 id="about-heading">
            {t('aboutSnap.heading')}
          </h2>
          <p>
            {t.rich('aboutSnap.p1', {
              n: (chunks) => <span dir="ltr">{chunks}</span>,
            })}
          </p>
          <p>
            {t('aboutSnap.p2')}
          </p>
          <div className="about-features">
            <div className="about-feature">
              <div className="feature-icon">
                🔬
              </div>
              <div className="feature-text">
                <h5>
                  {t('aboutSnap.f1Title')}
                </h5>
                <p>
                  {t('aboutSnap.f1Text')}
                </p>
              </div>
            </div>
            <div className="about-feature">
              <div className="feature-icon">
                🚢
              </div>
              <div className="feature-text">
                <h5>
                  {t('aboutSnap.f2Title')}
                </h5>
                <p>
                  {t('aboutSnap.f2Text')}
                </p>
              </div>
            </div>
            <div className="about-feature">
              <div className="feature-icon">
                🤝
              </div>
              <div className="feature-text">
                <h5>
                  {t('aboutSnap.f3Title')}
                </h5>
                <p>
                  {t('aboutSnap.f3Text')}
                </p>
              </div>
            </div>
          </div>
          <Link href="/contact" className="btn btn-navy">
            {t('aboutSnap.cta')}
          </Link>
        </div>
      </div>
    </section>
    {/* ═══════════════════════════════════════════════════
     PRODUCT CATEGORIES
════════════════════════════════════════════════════ */}
    <section className="products-overview section" aria-labelledby="products-heading">
      <div className="container">
        <div className="text-center section-title reveal">
          <span className="section-label">
            {t('portfolio.label')}
          </span>
          <h2 id="products-heading">
            {t('portfolio.heading')}
          </h2>
          <p style={{ maxWidth: "580px", margin: "var(--space-4) auto 0" }}>
            {t('portfolio.text')}
          </p>
        </div>
        <div className="product-cats-grid" style={{ marginTop: "var(--space-12)" }}>
          <Link href="/vegetable-oils" className="product-cat-card reveal" data-delay="0" aria-label={t('portfolio.oilsAria')}>
            <img src="/assets/images/all_v_oil.jpg" alt={t('portfolio.oilsAlt')} loading="lazy" />
            <div className="product-cat-overlay">
              <span className="product-cat-icon">
                🫒
              </span>
              <h3 className="product-cat-name">
                {t('portfolio.oilsName')}
              </h3>
              <span className="product-cat-count">
                {t('portfolio.oilsCount')}
              </span>
            </div>
            <div className="product-cat-arrow">
              →
            </div>
          </Link>
          {" "}
          <Link href="/grains-foodstuffs" className="product-cat-card reveal" data-delay="100" aria-label={t('portfolio.grainsAria')}>
            <img src="/assets/images/mix_grains_3.jpg" alt={t('portfolio.grainsAlt')} loading="lazy" />
            <div className="product-cat-overlay">
              <span className="product-cat-icon">
                🌾
              </span>
              <h3 className="product-cat-name">
                {t('portfolio.grainsName')}
              </h3>
              <span className="product-cat-count">
                {t('portfolio.grainsCount')}
              </span>
            </div>
            <div className="product-cat-arrow">
              →
            </div>
          </Link>
          {" "}
          <Link href="/agricultural-inputs" className="product-cat-card reveal" data-delay="200" aria-label={t('portfolio.inputsAria')}>
            <img src="/assets/images/chemical_fertilizers_2.jpg" alt={t('portfolio.inputsAlt')} loading="lazy" />
            <div className="product-cat-overlay">
              <span className="product-cat-icon">
                🌱
              </span>
              <h3 className="product-cat-name">
                {t('portfolio.inputsName')}
              </h3>
              <span className="product-cat-count">
                {t('portfolio.inputsCount')}
              </span>
            </div>
            <div className="product-cat-arrow">
              →
            </div>
          </Link>
        </div>
      </div>
    </section>
    {/* ═══════════════════════════════════════════════════
     WHY CHOOSE US
════════════════════════════════════════════════════ */}
    <section className="why-us section" aria-labelledby="why-heading">
      <div className="container">
        <div className="text-center reveal">
          <span className="section-label">
            {t('why.label')}
          </span>
          <h2 id="why-heading">
            {t('why.heading')}
          </h2>
        </div>
        <div className="why-us-grid">
          <div className="why-card reveal" data-delay="0">
            <div className="why-icon">
              🏆
            </div>
            <h4>
              {t('why.c1Title')}
            </h4>
            <p>
              {t('why.c1Text')}
            </p>
          </div>
          <div className="why-card reveal" data-delay="100">
            <div className="why-icon">
              🌍
            </div>
            <h4>
              {t('why.c2Title')}
            </h4>
            <p>
              {t('why.c2Text')}
            </p>
          </div>
          <div className="why-card reveal" data-delay="200">
            <div className="why-icon">
              🚢
            </div>
            <h4>
              {t('why.c3Title')}
            </h4>
            <p>
              {t('why.c3Text')}
            </p>
          </div>
          <div className="why-card reveal" data-delay="300">
            <div className="why-icon">
              📋
            </div>
            <h4>
              {t('why.c4Title')}
            </h4>
            <p>
              {t('why.c4Text')}
            </p>
          </div>
          <div className="why-card reveal" data-delay="400">
            <div className="why-icon">
              🔒
            </div>
            <h4>
              {t('why.c5Title')}
            </h4>
            <p>
              {t('why.c5Text')}
            </p>
          </div>
          <div className="why-card reveal" data-delay="500">
            <div className="why-icon">
              💼
            </div>
            <h4>
              {t('why.c6Title')}
            </h4>
            <p>
              {t('why.c6Text')}
            </p>
          </div>
        </div>
      </div>
    </section>
    {/* ═══════════════════════════════════════════════════
     COMPANY REGISTRATION
════════════════════════════════════════════════════ */}
    <section id="ssm" className="ssm-section section" aria-labelledby="ssm-heading">
      <div className="container ssm-inner">
        <div className="ssm-text reveal reveal-left">
          <span className="section-label" style={{ color: "var(--gold-300)" }}>
            {t('ssm.label')}
          </span>
          <h2 id="ssm-heading" style={{ color: "var(--white)" }}>
            {t('ssm.heading')}
          </h2>
          <p>
            {t.rich('ssm.p1', {
              b: (chunks) => (
                <strong style={{ color: "var(--gold-300)" }} dir="ltr">
                  {chunks}
                </strong>
              ),
            })}
          </p>
          <p>
            {t('ssm.p2')}
          </p>
          <div style={{ display: "flex", gap: "var(--space-4)", marginTop: "var(--space-6)", flexWrap: "wrap" }}>
            <a href="/assets/images/al_rayess_ssm.png" target="_blank" rel="noopener" className="btn btn-primary">
              {t('ssm.view')}
            </a>
            {" "}
            <Link href="/contact" className="btn btn-outline">
              {t('ssm.partner')}
            </Link>
          </div>
        </div>
        <div className="ssm-doc-preview reveal reveal-right">
          <img src="/assets/images/al_rayess_ssm_preview.webp" alt={t('ssm.previewAlt')} loading="lazy" decoding="async" />
          <div className="ssm-doc-overlay">
            <a href="/assets/images/al_rayess_ssm.png" target="_blank" rel="noopener" className="btn btn-primary">
              {t('ssm.viewFull')}
            </a>
          </div>
        </div>
      </div>
    </section>
    {/* ═══════════════════════════════════════════════════
     SECURE PAYMENT
════════════════════════════════════════════════════ */}
    <section id="payment" className="payment-section section" aria-labelledby="payment-heading">
      <div className="container text-center">
        <span className="section-label" style={{ color: "#4CAF50" }}>
          {t('payment.label')}
        </span>
        <h2 id="payment-heading">
          {t('payment.heading')}
        </h2>
        <p style={{ maxWidth: "560px", margin: "var(--space-4) auto var(--space-8)" }}>
          {t('payment.text')}
        </p>
        <div className="payment-card reveal">
          <div className="payment-icon-wrapper">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              {" "}
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          </div>
          <h3>
            {t('payment.cardTitle')}
          </h3>
          <p>
            {t('payment.cardText')}
          </p>
          <PaymentButton />
        </div>
      </div>
    </section>
    {/* ═══════════════════════════════════════════════════
     GLOBAL REACH
════════════════════════════════════════════════════ */}
    <section id="global" className="global-reach section" aria-labelledby="global-heading">
      <div className="container text-center">
        <span className="section-label">
          {t('global.label')}
        </span>
        <h2 id="global-heading">
          {t('global.heading')}
        </h2>
        <p style={{ maxWidth: "560px", margin: "var(--space-4) auto var(--space-8)" }}>
          {t('global.text')}
        </p>
        <div className="countries-grid reveal">
          {COUNTRIES.map((c) => (
            <div key={c.key} className="country-chip">
              <span className="flag">{c.flag}</span>
              {" "}
              {t(`global.countries.${c.key}`)}
            </div>
          ))}
        </div>
        <Link href="/contact" className="btn btn-navy" style={{ marginTop: "var(--space-10)" }}>
          {t('global.cta')}
        </Link>
      </div>
    </section>
    {/* Footer injected by components.js */}
    <div id="footer-placeholder"></div>
    {/* Scripts */}
    </>
  );
}
