import { requireRole } from '../../lib/auth';
import { redirect } from 'next/navigation';
import PortalShell from '../../src/components/PortalShell';

export default async function SekretarisLayout({ children }) {
  const { user, error } = await requireRole(['SEKRETARIS']);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
