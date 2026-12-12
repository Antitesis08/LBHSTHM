import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import PraktikanClient from './PraktikanClient';

export const dynamic = 'force-dynamic';

export default async function PraktikanPage() {
  const { user } = await requireRole([
    'DIVISI_KLINIK_HUKUM',
    'SEKRETARIS',
    'CONSULTANT',
    'PARALEGAL',
    ...LEADERSHIP_ROLES,
  ]);

  const [practitioners, activeCases] = await Promise.all([
    prisma.clinicPractitioner.findMany({
      include: {
        assignedCases: {
          where: { isArchived: false, status: { not: 'DITOLAK' } },
          select: { id: true, code: true, title: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.case.findMany({
      where: {
        isArchived: false,
        status: { not: 'DITOLAK' },
        consultantId: { not: null },
        assignedParalegalId: { not: null },
      },
      include: {
        client: { select: { name: true } },
        consultant: { include: { user: { select: { name: true } } } },
        paralegal: { select: { name: true } },
        practitioner: { select: { id: true, name: true, nim: true } },
      },
      orderBy: { updatedAt: 'desc' },
    }),
  ]);

  const canManage = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', ...LEADERSHIP_ROLES].includes(user.role);
  const canAssign = user.role === 'DIVISI_KLINIK_HUKUM';

  return (
    <PraktikanClient
      initialPractitioners={practitioners.map((p) => ({
        ...p,
        briefingDate: p.briefingDate ? p.briefingDate.toISOString() : null,
        ethicsSignedAt: p.ethicsSignedAt ? p.ethicsSignedAt.toISOString() : null,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      }))}
      initialCases={activeCases.map((c) => ({
        id: c.id,
        code: c.code,
        title: c.title,
        status: c.status,
        clientName: c.client?.name || '-',
        advocateName: c.consultant?.user?.name || '-',
        paralegalName: c.paralegal?.name || 'Belum ditugaskan',
        practitioner: c.practitioner || null,
      }))}
      canManage={canManage}
      canAssign={canAssign}
    />
  );
}
