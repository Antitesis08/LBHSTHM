import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import LppmClient from './LppmClient';

export const dynamic = 'force-dynamic';

export default async function LppmPage() {
  const { user } = await requireRole([
    'DIVISI_KLINIK_HUKUM',
    'SEKRETARIS',
    'PARALEGAL',
    'PENGAWAS',
    'PEMBINA',
    ...LEADERSHIP_ROLES,
  ]);

  const [reports, archivedCases] = await Promise.all([
    prisma.clinicLppmReport.findMany({
      include: { case: { select: { id: true, code: true, title: true, dossierNumber: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.case.findMany({
      where: { status: 'SELESAI' },
      select: { id: true, code: true, title: true, dossierNumber: true },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    }),
  ]);

  const canWrite = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', 'PARALEGAL', ...LEADERSHIP_ROLES].includes(user.role);
  const canSync = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', ...LEADERSHIP_ROLES].includes(user.role);

  return <LppmClient initialReports={reports} archivedCases={archivedCases} canWrite={canWrite} canSync={canSync} />;
}
