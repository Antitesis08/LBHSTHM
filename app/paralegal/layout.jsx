import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import { LEADERSHIP_ROLES } from '../../lib/roles';
import PortalShell from '../../src/components/PortalShell';

export default async function ParalegalLayout({ children }) {
  const { user, error } = await requireRole(['PARALEGAL', 'DIVISI_KLINIK_HUKUM', ...LEADERSHIP_ROLES]);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
