import { redirect } from 'next/navigation';
import AdminLoginClient from '../../../../components/admin/AdminLoginClient';
import { getAdminSessionFromCookies } from '../../../../lib/adminAuth.js';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin Sign In | Al Rayees SDN BHD',
  robots: { index: false, follow: false },
};

export default async function Page() {
  const session = await getAdminSessionFromCookies();
  if (session) {
    redirect('/admin');
  }
  return <AdminLoginClient />;
}
