import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import OrdersClient from '../../../../components/admin/OrdersClient';
import { getAdminSessionFromCookies } from '../../../../lib/adminAuth.js';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Orders | Al Rayees Admin',
  robots: { index: false, follow: false },
};

export default async function Page() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect('/admin/login');
  }
  return (
    <Suspense fallback={null}>
      <OrdersClient />
    </Suspense>
  );
}
