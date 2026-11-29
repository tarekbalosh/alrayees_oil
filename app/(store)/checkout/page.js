import Hero from '../../../components/store/Hero';
import CheckoutClient from '../../../components/store/CheckoutClient';

export const metadata = {
  title: 'Checkout | Al Rayees SDN BHD',
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <main id="main-content">
      <Hero compact title="Checkout" subtitle="Secure online checkout powered by Fiuu." crumbs={[{ label: 'Cart', href: '/cart' }, { label: 'Checkout' }]} />
      <CheckoutClient />
    </main>
  );
}
