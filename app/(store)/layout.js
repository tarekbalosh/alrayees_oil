import RootShell from '../../components/RootShell';
import CartProvider from '../../components/store/CartProvider';

// Storefront shell: same head, fonts, CSS and nav/footer scripts as the existing pages,
// plus store.css and the client-side cart provider.
// Note: #nav-placeholder is intentionally omitted here so components.js inserts the navbar
// outside React's #store-root container instead of replacing a React-managed node via outerHTML.
export const metadata = {
  manifest: '/manifest.json',
  icons: { icon: '/assets/images/favicon_icon.png', apple: '/assets/images/icon-192.png' },
  other: { google: 'notranslate' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#123c29',
};

export default function Layout({ children }) {
  return (
    <RootShell
      lang="en"
      preconnect={[{ href: 'https://fonts.googleapis.com', crossOrigin: false }, { href: 'https://fonts.gstatic.com', crossOrigin: true }]}
      fonts="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400&display=swap"
      css={['/assets/css/variables.css', '/assets/css/reset.css', '/assets/css/nav-footer.css', '/assets/css/products.css', '/assets/css/store.css']}
      scripts={[{ src: '/assets/js/components.js' }, { src: '/assets/js/main.js' }]}
    >
      <div id="store-root" translate="no" className="notranslate">
        <CartProvider>{children}</CartProvider>
      </div>
    </RootShell>
  );
}
