import { getLocale, getMessages } from 'next-intl/server';
import { NextIntlClientProvider } from 'next-intl';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import PageScripts from './PageScripts';
import { inlineScripts } from './inlineScripts';

// Self-hosted by next/font at build time (no layout shift); only applied when the page is Arabic.
const arabicFont = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-arabic',
});

// Shared <html>/<head>/<body> shell. Each original page keeps its own head
// (fonts, preconnect, CSS files in the original order, JSON-LD) and its own
// script list, so every route is rendered exactly like its HTML original.
// The shell is also where the locale is applied: <html lang dir> is rendered on the
// server (no flash), the Arabic font is enabled for RTL, and the messages are handed
// to client components (NextIntlClientProvider) and the vanilla nav/footer script (#i18n-shell).
export default async function RootShell({ bodyClassName, preconnect, fonts, css, jsonLd, scripts, children }) {
  const locale = await getLocale();
  const messages = await getMessages();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const items = scripts.map((s) => (s.inline ? { code: inlineScripts[s.inline] } : s));
  const shellBlob = JSON.stringify({ locale, shell: messages.shell, forms: messages.forms }).replace(/</g, '\\u003c');
  const bodyClass = [bodyClassName, locale === 'ar' ? arabicFont.variable : ''].filter(Boolean).join(' ') || undefined;

  return (
    <html lang={locale} dir={dir} className={locale === 'ar' ? arabicFont.variable : undefined}>
      <head>
        {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} /> : null}
        {preconnect.map((p) => (
          <link key={p.href} rel="preconnect" href={p.href} {...(p.crossOrigin ? { crossOrigin: '' } : {})} />
        ))}
        <link href={fonts} rel="stylesheet" />
        {[...css, '/assets/css/rtl.css'].map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
        <script id="i18n-shell" type="application/json" dangerouslySetInnerHTML={{ __html: shellBlob }} />
      </head>
      <body className={bodyClass}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
        {items.length ? <PageScripts items={items} /> : null}
      </body>
    </html>
  );
}
