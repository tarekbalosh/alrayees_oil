import RootShell from '../../components/RootShell';

export const metadata = {
  manifest: '/manifest.json',
  icons: { icon: '/assets/images/favicon_icon.png', apple: '/assets/images/icon-192.png' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#123c29',
};

export default function LegalLayout({ children }) {
  return (
    <RootShell
      lang="en"
      preconnect={[
        { href: 'https://fonts.googleapis.com', crossOrigin: false },
        { href: 'https://fonts.gstatic.com', crossOrigin: true },
      ]}
      fonts="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400&display=swap"
      css={[
        '/assets/css/variables.css',
        '/assets/css/reset.css',
        '/assets/css/nav-footer.css',
        '/assets/css/products.css',
        '/assets/css/legal.css',
      ]}
      scripts={[{ src: '/assets/js/components.js' }, { src: '/assets/js/main.js' }]}
    >
      <div id="legal-root">{children}</div>
    </RootShell>
  );
}
