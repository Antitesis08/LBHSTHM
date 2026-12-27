import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import { ALL_ROLES } from '../../lib/roles';
import PortalShell from '../../src/components/PortalShell';

const SPRIN_ALLOWED_ROLES = ALL_ROLES.filter((r) =>
  ['SEKRETARIS', 'KEPALA_LKBH', 'PEMBINA', 'PENGAWAS', 'PENASIHAT', 'SUPER_ADMIN'].includes(r)
);

export default async function SuratPerintahLayout({ children }) {
  const { user, error } = await requireRole(SPRIN_ALLOWED_ROLES);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
