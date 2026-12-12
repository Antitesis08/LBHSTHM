import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import StreetLawClient from './StreetLawClient';

export const dynamic = 'force-dynamic';

export default async function StreetLawPage() {
  const { user } = await requireRole([
    'DIVISI_KLINIK_HUKUM',
    'PARALEGAL',
    'SEKRETARIS',
    'CONSULTANT',
    ...LEADERSHIP_ROLES,
  ]);

  const activities = await prisma.clinicStreetLaw.findMany({
    orderBy: { eventDate: 'desc' },
  });

  const canCreate = ['DIVISI_KLINIK_HUKUM', 'PARALEGAL', ...LEADERSHIP_ROLES].includes(user.role);

  return <StreetLawClient initialActivities={activities} canCreate={canCreate} />;
}
