import { redirect } from 'next/navigation';
import OverviewClient from '../../../components/admin/OverviewClient';
import { getAdminSessionFromCookies } from '../../../lib/adminAuth.js';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Overview | Al Rayees Admin',
  robots: { index: false, follow: false },
};

export default async function Page() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect('/admin/login');
  }
  return <OverviewClient />;
}
