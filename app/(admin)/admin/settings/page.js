import { redirect } from 'next/navigation';
import SettingsClient from '../../../../components/admin/SettingsClient';
import { getAdminSessionFromCookies } from '../../../../lib/adminAuth.js';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Settings | Al Rayees Admin',
  robots: { index: false, follow: false },
};

export default async function Page() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect('/admin/login');
  }
  return <SettingsClient />;
}
