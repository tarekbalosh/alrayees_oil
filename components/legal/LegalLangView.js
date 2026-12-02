'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link } from '../../i18n/navigation';

const POLICY_LINKS = [
  { href: '/refund-policy', key: 'refund.meta.tab' },
  { href: '/terms', key: 'terms.meta.tab' },
  { href: '/privacy', key: 'privacy.meta.tab' },
];

export default function LegalLangView({ activeHref, children }) {
  const locale = useLocale();
  const t = useTranslations('legal');
  const isAr = locale === 'ar';

  return (
    <>
      <div className="lg-topbar" dir={isAr ? 'rtl' : 'ltr'}>
        <nav className="lg-tabs" aria-label={t('tabsLabel')}>
          {POLICY_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`lg-tab${activeHref === item.href ? ' is-active' : ''}`}
              aria-current={activeHref === item.href ? 'page' : undefined}
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>
      </div>

      <article
        className="lg-doc"
        lang={isAr ? 'ar' : 'en'}
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {children}
      </article>
    </>
  );
}
