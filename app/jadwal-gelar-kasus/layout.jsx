import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import { ALL_ROLES } from '../../lib/roles';
import PortalShell from '../../src/components/PortalShell';

const INTERNAL_OFFICIAL_ROLES = ALL_ROLES.filter((r) => !['CUSTOMER', 'SUPER_ADMIN'].includes(r));

export default async function JadwalGelarKasusLayout({ children }) {
  const { user, error } = await requireRole(INTERNAL_OFFICIAL_ROLES);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
