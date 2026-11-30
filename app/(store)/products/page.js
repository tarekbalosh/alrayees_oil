import Hero from '../../../components/store/Hero';
import ShopClient from '../../../components/store/ShopClient';
import { getActiveProducts } from '../../../lib/products.js';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Shop Products | Al Rayees SDN BHD',
  description: 'Browse and order vegetable oils, grains, foodstuffs, agricultural inputs and metal scrap from Al Rayees SDN BHD for export worldwide.',
  alternates: { canonical: 'https://www.alrayeesmy.com/products' },
};

export default async function Page() {
  const products = await getActiveProducts();
  return (
    <main id="main-content">
      <Hero
        title="Shop Our Products"
        subtitle="Vegetable oils (per liter), grains, agricultural inputs and metal scrap (per metric ton) for international markets."
        crumbs={[{ label: 'Products' }]}
      />
      <ShopClient initialProducts={products} />
    </main>
  );
}
