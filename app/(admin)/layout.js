import RootShell from '../../components/RootShell';

export const metadata = {
  title: 'Admin Dashboard | Al Rayees SDN BHD',
  description: 'Storefront administration — products, inventory, orders and analytics.',
  robots: { index: false, follow: false },
  icons: { icon: '/assets/images/favicon_icon.png', apple: '/assets/images/icon-192.png' },
  other: { google: 'notranslate' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0a2419',
};

export default function AdminLayout({ children }) {
  return (
    <RootShell
      lang="en"
      bodyClassName="adm-body"
      preconnect={[
        { href: 'https://fonts.googleapis.com', crossOrigin: false },
        { href: 'https://fonts.gstatic.com', crossOrigin: true },
      ]}
      fonts="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap"
      css={['/assets/css/variables.css', '/assets/css/reset.css', '/assets/css/admin.css?v=20261129-3']}
      scripts={[]}
    >
      <div id="admin-root" translate="no" className="notranslate">
        {children}
      </div>
    </RootShell>
  );
}
