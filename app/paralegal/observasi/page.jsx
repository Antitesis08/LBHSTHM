import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { getCaseAdvocateList } from '../../../lib/caseAssignments';
import ObservasiClient from './ObservasiClient';

export const dynamic = 'force-dynamic';

export default async function ParalegalObservasiPage() {
  const { user, error } = await requireRole(['PARALEGAL', 'DIVISI_KLINIK_HUKUM', 'KEPALA_LKBH']);
  if (error) redirect('/unauthorized');

  const whereClause =
    user.role === 'PARALEGAL'
      ? { assignedParalegalId: user.id }
      : { status: { notIn: ['DIAJUKAN', 'DITOLAK'] } };

  const cases = await prisma.case.findMany({
    where: whereClause,
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: {
        include: { user: { select: { id: true, name: true } } },
      },
      caseAdvocates: {
        include: {
          consultant: {
            include: { user: { select: { id: true, name: true } } },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
      paralegal: { select: { id: true, name: true } },
      documents: {
        include: { uploader: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      hearings: {
        where: { NOT: { stage: { startsWith: 'GELAR_KASUS' } } },
        orderBy: { date: 'asc' },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const serializedCases = cases.map((c) => {
    const advocates = getCaseAdvocateList(c);
    const category =
      c.caseCategory ||
      c.consultant?.division ||
      (c.serviceType && c.serviceType !== 'KONSULTASI_HUKUM' ? 'LITIGASI' : 'NON_LITIGASI');

    return {
      id: c.id,
      code: c.code,
      title: c.title,
      description: c.description,
      status: c.status,
      caseCategory: category,
      clientName: c.client?.name || 'Klien',
      clientEmail: c.client?.email || '',
      advocateNames: advocates.map((a) => a.name).join(', ') || 'Belum ditugaskan',
      documents: (c.documents || []).map((doc) => ({
        ...doc,
        createdAt: doc.createdAt.toISOString(),
      })),
      hearings: (c.hearings || []).map((h) => ({
        ...h,
        date: h.date.toISOString(),
        createdAt: h.createdAt.toISOString(),
      })),
    };
  });

  return <ObservasiClient initialCases={serializedCases} user={user} />;
}
