import { redirect } from 'next/navigation';
import InventoryClient from '../../../../components/admin/InventoryClient';
import { getAdminSessionFromCookies } from '../../../../lib/adminAuth.js';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Inventory | Al Rayees Admin',
  robots: { index: false, follow: false },
};

export default async function Page() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect('/admin/login');
  }
  return <InventoryClient />;
}
