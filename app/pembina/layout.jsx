import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import PortalShell from '../../src/components/PortalShell';

export default async function PembinaLayout({ children }) {
  const { user, error } = await requireRole(['PEMBINA']);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
