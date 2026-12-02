import { useTranslations } from 'next-intl';
import { Link } from '../../i18n/navigation';

export default function Hero({ title, subtitle, crumbs = [], image = '/assets/images/vegetable_oils_bg.webp', compact = false }) {
  const t = useTranslations('store.hero');
  return (
    <header className={`page-hero st-hero${compact ? ' st-hero--compact' : ''}`}>
      <img src={image} alt="" className="page-hero-bg" loading="eager" />
      <div className="page-hero-deco"></div>
      <div className="container page-hero-inner">
        <nav className="page-hero-breadcrumb" aria-label={t('breadcrumb')}>
          <Link href="/">{t('home')}</Link>
          {crumbs.map((c) => (
            <span key={c.label} className="st-crumb">
              <span className="sep">›</span>
              {c.href ? <Link href={c.href}>{c.label}</Link> : <span>{c.label}</span>}
            </span>
          ))}
        </nav>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
    </header>
  );
}
