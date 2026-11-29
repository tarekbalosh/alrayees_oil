'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const LANG_STORAGE_KEY = 'alrayees_legal_lang';

const POLICY_LINKS = [
  { href: '/refund-policy', en: 'Refund & Return Policy', ar: 'سياسة الإرجاع والاسترداد' },
  { href: '/terms', en: 'Terms & Conditions', ar: 'الشروط والأحكام' },
  { href: '/privacy', en: 'Privacy Policy', ar: 'سياسة الخصوصية' },
];

export default function LegalLangView({ activeHref, enContent, arContent }) {
  const [lang, setLang] = useState('en');

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = (params.get('lang') || '').toLowerCase();
      if (q === 'ar' || q === 'en') {
        setLang(q);
        localStorage.setItem(LANG_STORAGE_KEY, q);
        return;
      }
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ar' || saved === 'en') {
        setLang(saved);
      }
    } catch {
      // Ignore storage access errors; default to English.
    }
  }, []);

  const choose = (next) => {
    setLang(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors.
    }
  };

  return (
    <>
      <div className="lg-topbar" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <nav className="lg-tabs" aria-label={lang === 'ar' ? 'السياسات القانونية' : 'Legal policies'}>
          {POLICY_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`lg-tab${activeHref === item.href ? ' is-active' : ''}`}
              aria-current={activeHref === item.href ? 'page' : undefined}
            >
              {lang === 'ar' ? item.ar : item.en}
            </Link>
          ))}
        </nav>

        <div className="lg-lang-switch" role="group" aria-label="Language selection">
          <button
            type="button"
            className={`lg-lang-btn${lang === 'en' ? ' is-active' : ''}`}
            onClick={() => choose('en')}
            aria-pressed={lang === 'en'}
          >
            English
          </button>
          <button
            type="button"
            className={`lg-lang-btn${lang === 'ar' ? ' is-active' : ''}`}
            onClick={() => choose('ar')}
            aria-pressed={lang === 'ar'}
            lang="ar"
          >
            العربية
          </button>
        </div>
      </div>

      <article
        className={`lg-doc${lang === 'en' ? '' : ' lg-panel-hidden'}`}
        lang="en"
        dir="ltr"
        hidden={lang !== 'en'}
      >
        {enContent}
      </article>

      <article
        className={`lg-doc${lang === 'ar' ? '' : ' lg-panel-hidden'}`}
        lang="ar"
        dir="rtl"
        hidden={lang !== 'ar'}
      >
        {arContent}
      </article>
    </>
  );
}
