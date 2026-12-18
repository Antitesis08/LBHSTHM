import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import PortalShell from '../../src/components/PortalShell';

export default async function PengawasLayout({ children }) {
  const { user, error } = await requireRole(['PENGAWAS', 'PENASIHAT']);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
