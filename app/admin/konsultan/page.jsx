import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { LEADERSHIP_ROLES, SYSTEM_ADMIN_ROLES } from '../../../lib/roles';
import PetugasFilterClient from './PetugasFilterClient';

export default async function AdminConsultantsPage() {
  const { user, error } = await requireRole([...SYSTEM_ADMIN_ROLES, ...LEADERSHIP_ROLES]);
  if (error) redirect('/unauthorized');

  const consultants = await prisma.consultantProfile.findMany({
    include: {
      user: { select: { id: true, name: true } },
    },
    orderBy: { user: { name: 'asc' } },
  });

  const serialized = consultants.map((c) => ({
    id: c.id,
    name: c.user.name,
    division: c.division || 'NON_LITIGASI',
    isAvailable: c.isAvailable,
  }));

  return <PetugasFilterClient consultants={serialized} isSuperAdmin={user.role === 'SUPER_ADMIN'} />;
}
