import { redirect } from 'next/navigation';
import CompanySettingsClient from '../../../../../components/admin/CompanySettingsClient';
import { getAdminSessionFromCookies } from '../../../../../lib/adminAuth.js';
import { getCompanySettings } from '../../../../../lib/companySettings.js';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Company & Contact Information | Al Rayees Admin',
  robots: { index: false, follow: false },
};

export default async function Page() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect('/admin/login');
  }

  const initial = await getCompanySettings();
  return (
    <CompanySettingsClient
      initialSettings={initial.settings}
      initialUpdatedAt={initial.updatedAt}
      initialUpdatedBy={initial.updatedBy}
    />
  );
}
