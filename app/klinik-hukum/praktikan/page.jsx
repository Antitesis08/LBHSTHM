import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import { getCaseAdvocateList, getCasePractitionerList } from '../../../lib/caseAssignments';
import PraktikanClient from './PraktikanClient';

export const dynamic = 'force-dynamic';

function mergeActiveCasesForPractitioner(p) {
  const map = new Map();
  (p.assignedCases || []).forEach((c) => {
    if (!c.isArchived && c.status !== 'DITOLAK') {
      map.set(c.id, { id: c.id, code: c.code, title: c.title, status: c.status });
    }
  });
  (p.caseAssignments || []).forEach((ca) => {
    const c = ca.case;
    if (c && !c.isArchived && c.status !== 'DITOLAK') {
      map.set(c.id, { id: c.id, code: c.code, title: c.title, status: c.status });
    }
  });
  return Array.from(map.values());
}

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
          select: { id: true, code: true, title: true, status: true, isArchived: true },
        },
        caseAssignments: {
          where: {
            case: { isArchived: false, status: { not: 'DITOLAK' } },
          },
          include: {
            case: {
              select: { id: true, code: true, title: true, status: true, isArchived: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.case.findMany({
      where: {
        isArchived: false,
        status: { in: ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS'] },
        OR: [{ consultantId: { not: null } }, { caseAdvocates: { some: {} } }],
      },
      include: {
        client: { select: { name: true } },
        consultant: { include: { user: { select: { id: true, name: true } } } },
        caseAdvocates: {
          include: {
            consultant: { include: { user: { select: { id: true, name: true } } } },
          },
          orderBy: { createdAt: 'asc' },
        },
        paralegal: { select: { name: true } },
        practitioner: { select: { id: true, name: true, nim: true } },
        casePractitioners: {
          include: {
            practitioner: { select: { id: true, name: true, nim: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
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
        assignedCases: mergeActiveCasesForPractitioner(p),
        briefingDate: p.briefingDate ? p.briefingDate.toISOString() : null,
        ethicsSignedAt: p.ethicsSignedAt ? p.ethicsSignedAt.toISOString() : null,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      }))}
      initialCases={activeCases.map((c) => {
        const advocates = getCaseAdvocateList(c);
        const casePractitioners = getCasePractitionerList(c);
        return {
          id: c.id,
          code: c.code,
          title: c.title,
          status: c.status,
          clientName: c.client?.name || '-',
          advocateName: advocates.map((a) => a.name).join(', ') || '-',
          paralegalName: c.paralegal?.name || 'Belum ditugaskan',
          practitioners: casePractitioners,
        };
      })}
      canManage={canManage}
      canAssign={canAssign}
    />
  );
}
