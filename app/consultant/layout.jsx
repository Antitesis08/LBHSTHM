import PortalShell from '../../src/components/PortalShell';
import { getSessionUser } from '../../lib/auth';

export default async function ConsultantLayout({ children }) {
  const user = await getSessionUser();

  return (
    <PortalShell role={user?.role || 'CONSULTANT'} userName={user?.name || 'Konsultan / Advokat'}>
      {children}
    </PortalShell>
  );
}
