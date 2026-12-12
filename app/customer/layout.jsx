import PortalShell from '../../src/components/PortalShell';
import { getSessionUser } from '../../lib/auth';

export default async function CustomerLayout({ children }) {
  const user = await getSessionUser();

  return (
    <PortalShell role="CUSTOMER" userName={user?.name || 'Klien'}>
      {children}
    </PortalShell>
  );
}
