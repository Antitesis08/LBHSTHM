import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import PortalShell from '../../src/components/PortalShell';

const ARSIP_DOSSIER_ROLES = ['SEKRETARIS', 'KEPALA_LKBH', 'PENGAWAS', 'PEMBINA', 'PENASIHAT'];

export default async function ArsipDossierLayout({ children }) {
  const { user, error } = await requireRole(ARSIP_DOSSIER_ROLES);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
