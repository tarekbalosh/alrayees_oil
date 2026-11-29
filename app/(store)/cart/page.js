import Hero from '../../../components/store/Hero';
import CartView from '../../../components/store/CartView';

export const metadata = {
  title: 'Your Cart | Al Rayees SDN BHD',
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <main id="main-content">
      <Hero compact title="Your Cart" crumbs={[{ label: 'Products', href: '/products' }, { label: 'Cart' }]} />
      <CartView />
    </main>
  );
}
