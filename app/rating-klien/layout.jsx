import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import PortalShell from '../../src/components/PortalShell';

const ALLOWED_ROLES = ['SUPER_ADMIN', 'SEKRETARIS', 'PEMBINA', 'KEPALA_LKBH', 'PENGAWAS', 'PENASIHAT'];

export default async function RatingKlienLayout({ children }) {
  const { user, error } = await requireRole(ALLOWED_ROLES);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
