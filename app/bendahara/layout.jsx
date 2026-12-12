import { requireRole } from '../../lib/auth';
import { LEADERSHIP_ROLES } from '../../lib/roles';
import { redirect } from 'next/navigation';
import PortalShell from '../../src/components/PortalShell';

export default async function BendaharaLayout({ children }) {
  const { user, error } = await requireRole(['BENDAHARA', 'PEMBINA', ...LEADERSHIP_ROLES]);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
