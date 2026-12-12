import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import { LEADERSHIP_ROLES } from '../../lib/roles';
import PortalShell from '../../src/components/PortalShell';

export default async function KlinikHukumLayout({ children }) {
  const { user, error } = await requireRole([
    'DIVISI_KLINIK_HUKUM',
    'PARALEGAL',
    'CONSULTANT',
    'SEKRETARIS',
    ...LEADERSHIP_ROLES,
  ]);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
