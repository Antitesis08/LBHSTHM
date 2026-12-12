import PortalShell from '../../src/components/PortalShell';
import { getSessionUser } from '../../lib/auth';

export default async function AdminLayout({ children }) {
  const user = await getSessionUser();

  return (
    <PortalShell role={user?.role || 'KEPALA_LKBH'} userName={user?.name || 'Kepala LKBH'}>
      {children}
    </PortalShell>
  );
}
