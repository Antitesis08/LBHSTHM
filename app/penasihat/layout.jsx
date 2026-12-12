import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import PortalShell from '../../src/components/PortalShell';

export default async function PenasihatLayout({ children }) {
  const { user, error } = await requireRole(['PENASIHAT']);
  if (error) redirect('/unauthorized');

  return (
    <PortalShell role={user.role} userName={user.name}>
      {children}
    </PortalShell>
  );
}
