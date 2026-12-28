import { redirect } from 'next/navigation';
import { requireRole } from '../../lib/auth';
import { prisma } from '../../lib/prisma';
import SuratPerintahClient from './SuratPerintahClient';

const SPRIN_ALLOWED_ROLES = ['SEKRETARIS', 'KEPALA_LKBH', 'PEMBINA', 'PENGAWAS', 'PENASIHAT', 'SUPER_ADMIN'];

export default async function SuratPerintahPage() {
  const { user, error } = await requireRole(SPRIN_ALLOWED_ROLES);
  if (error) redirect('/unauthorized');

  const cases = await prisma.case.findMany({
    where: {
      status: {
        in: ['DIVERIFIKASI', 'DITUGASKAN', 'PROSES', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'],
      },
    },
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: {
        select: {
          id: true,
          user: { select: { name: true } },
        },
      },
      caseAdvocates: {
        include: {
          consultant: {
            select: {
              id: true,
              user: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
      hearings: {
        where: { stage: 'GELAR_KASUS_SELESAI' },
        select: { id: true, date: true },
        orderBy: { date: 'desc' },
        take: 1,
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const serializedCases = cases.map((c) => {
    const advocateNames =
      (c.caseAdvocates || []).length > 0
        ? c.caseAdvocates.map((ca) => ca.consultant?.user?.name).filter(Boolean)
        : c.consultant?.user?.name
        ? [c.consultant.user.name]
        : [];

    const effectiveSprinStatus = c.powerOfAttorneyUrl
      ? 'FINAL_TERBIT'
      : c.sprinStatus || 'BELUM_DIAJUKAN';

    return {
      id: c.id,
      code: c.code,
      title: c.title,
      status: c.status,
      caseCategory: c.caseCategory,
      lawField: c.lawField,
      clientName: c.client?.name || 'Pemohon Umum',
      clientEmail: c.client?.email || '',
      advocateNames,
      hasCompletedGelarKasus: Boolean(c.hearings?.length),
      gelarKasusDate: c.hearings?.[0]?.date ? c.hearings[0].date.toISOString() : null,
      sprinNumber: c.sprinNumber || '',
      sprinStatus: effectiveSprinStatus,
      sprinDraftUrl: c.sprinDraftUrl || '',
      sprinDraftName: c.sprinDraftName || '',
      sprinRevisionNotes: c.sprinRevisionNotes || '',
      powerOfAttorneyUrl: c.powerOfAttorneyUrl || '',
      sprinSubmittedAt: c.sprinSubmittedAt ? c.sprinSubmittedAt.toISOString() : null,
      sprinApprovedAt: c.sprinApprovedAt ? c.sprinApprovedAt.toISOString() : null,
      sprinFinalAt: c.sprinFinalAt ? c.sprinFinalAt.toISOString() : null,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    };
  });

  return <SuratPerintahClient initialCases={serializedCases} role={user.role} />;
}
