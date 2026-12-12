import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../lib/roles';
import PortalShell from '../../src/components/PortalShell';

export default async function SuperAdminLayout({ children }) {
  const { user, error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name} maxWidth={1220}>
      {children}
    </PortalShell>
  );
}
