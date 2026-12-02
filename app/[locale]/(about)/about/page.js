import { getTranslations } from 'next-intl/server';
import { Link } from '../../../../i18n/navigation';
import { buildMetadata } from '../../../../lib/i18nMetadata';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'about.meta' });
  return buildMetadata({
    locale,
    path: '/about',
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

export default async function Page() {
  const t = await getTranslations('about');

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
    {/* PAGE HERO */}
    <header className="page-hero" aria-labelledby="about-h1">
      <img src="/assets/images/header_about_us.jpg" alt="" className="page-hero-bg" loading="eager" />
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
        <h1 id="about-h1">
          {t('hero.title')}
        </h1>
        <p>
          {t('hero.subtitle')}
        </p>
      </div>
    </header>
    {/* ═══════════════════════════════════════════════════
     SECTION 1 — WHY CHOOSE US
════════════════════════════════════════════════════ */}
    <section className="about-why section" id="main-content" aria-labelledby="why-heading">
      <div className="container">
        <div className="text-center section-title reveal">
          <span className="section-label">
            {t('why.label')}
          </span>
          <h2 id="why-heading">
            {t('why.heading')}
          </h2>
        </div>
        <div className="about-why-lead reveal">
          <p>
            {t.rich('why.p1', {
              b: (chunks) => <strong>{chunks}</strong>,
            })}
          </p>
          <p>
            {t('why.p2')}
          </p>
          <p>
            {t('why.p3')}
          </p>
          <p>
            {t('why.p4')}
          </p>
        </div>
        {/* Vision & Mission */}
        <div className="vm-grid">
          <div className="vm-card reveal reveal-left">
            <div className="vm-icon" aria-hidden="true">
              🌟
            </div>
            <h3>
              {t('vm.visionTitle')}
            </h3>
            <p>
              {t('vm.visionText')}
            </p>
          </div>
          <div className="vm-card reveal reveal-right">
            <div className="vm-icon" aria-hidden="true">
              🎯
            </div>
            <h3>
              {t('vm.missionTitle')}
            </h3>
            <p>
              {t('vm.missionText')}
            </p>
          </div>
        </div>
      </div>
    </section>
    {/* ═══════════════════════════════════════════════════
     SECTION 2 — CEO MESSAGE
════════════════════════════════════════════════════ */}
    <section className="ceo-message section" aria-labelledby="ceo-heading">
      <div className="container">
        <div className="text-center section-title reveal">
          <span className="section-label">
            {t('ceo.label')}
          </span>
          <h2 id="ceo-heading">
            {t('ceo.heading')}
          </h2>
        </div>
        <div className="ceo-grid" style={{ marginTop: "var(--space-12)" }}>
          <div className="ceo-portrait-wrap reveal reveal-left">
            <figure className="ceo-portrait">
              <img src="/assets/images/husam_2026.jpg" alt={t('ceo.portraitAlt')} loading="lazy" />
            </figure>
            <div className="ceo-name-card">
              <span className="ceo-name">
                {t('ceo.name')}
              </span>
              {" "}
              <span className="ceo-title">
                {t('ceo.title')}
              </span>
            </div>
          </div>
          <blockquote className="ceo-quote reveal reveal-right">
            <p>
              {t('ceo.p1')}
            </p>
            <p>
              {t('ceo.p2')}
            </p>
            <p>
              {t('ceo.p3')}
            </p>
          </blockquote>
        </div>
        <div className="text-center" style={{ marginTop: "var(--space-12)" }}>
          <Link href="/contact" className="btn btn-navy">
            {t('ceo.cta')}
          </Link>
        </div>
      </div>
    </section>
    {/* Footer injected by components.js */}
    <div id="footer-placeholder"></div>
    {/* Scripts */}
    </>
  );
}
