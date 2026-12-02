const createNextIntlPlugin = require('next-intl/plugin');
const withNextIntl = createNextIntlPlugin('./i18n/request.js');

/** @type {import('next').NextConfig} */
const pages = [
  'about',
  'contact',
  'agricultural-inputs',
  'grains-foodstuffs',
  'vegetable-oils',
  'success',
];

const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.public.blob.vercel-storage.com',
      },
    ],
  },
  experimental: {
    // Allow 10MB image uploads + multipart/form-data overhead through proxy.js.
    proxyClientMaxBodySize: '12mb',
  },
  // Old static URLs keep working: /about.html -> /about (301), /index.html -> /
  // (query strings such as ?product=... are preserved by Next.js).
  async redirects() {
    return [
      { source: '/index.html', destination: '/', statusCode: 301 },
      ...pages.map((p) => ({ source: `/${p}.html`, destination: `/${p}`, statusCode: 301 })),
    ];
  },
};

module.exports = withNextIntl(nextConfig);
