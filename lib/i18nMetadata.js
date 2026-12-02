// Shared helpers for localized SEO metadata (title, description, canonical, hreflang).
// English lives on root paths, Arabic under /ar (localePrefix: 'as-needed').
export const SITE_URL = 'https://www.alrayeesmy.com';

export function localizedPath(locale, path = '/') {
  const clean = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  return locale === 'ar' ? `/ar${clean}` || '/ar' : clean || '/';
}

export function localizedUrl(locale, path = '/') {
  return `${SITE_URL}${localizedPath(locale, path)}`;
}

export function alternatesFor(locale, path = '/') {
  return {
    canonical: localizedUrl(locale, path),
    languages: {
      en: localizedUrl('en', path),
      ar: localizedUrl('ar', path),
      'x-default': localizedUrl('en', path),
    },
  };
}

// Use inside `export async function generateMetadata({ params })`:
//   const { locale } = await params;
//   const t = await getTranslations({ locale, namespace: 'meta.home' });
//   return buildMetadata({ locale, path: '/', title: t('title'), description: t('description') });
export function buildMetadata({ locale, path = '/', title, description, keywords, noindex = false, ogTitle, ogDescription }) {
  const url = localizedUrl(locale, path);
  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: alternatesFor(locale, path),
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: 'website',
      title: ogTitle || title,
      description: ogDescription || description,
      url,
      siteName: 'Al Rayees SDN BHD',
      locale: locale === 'ar' ? 'ar_MY' : 'en_MY',
      alternateLocale: locale === 'ar' ? ['en_MY'] : ['ar_MY'],
    },
    manifest: '/manifest.json',
    icons: { icon: '/assets/images/favicon_icon.png', apple: '/assets/images/icon-192.png' },
    appleWebApp: { capable: true, title: 'AL-RAYEES', statusBarStyle: 'black-translucent' },
  };
}
