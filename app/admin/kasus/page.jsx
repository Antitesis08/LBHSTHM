import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

export default async function AdminCasesPage({ searchParams }) {
  const { error } = await requireRole(LEADERSHIP_ROLES);
  if (error) redirect('/unauthorized');

  const statusFilter = (await searchParams)?.status || 'ALL';
  const cases = await prisma.case.findMany({
    include: {
      client: { select: { name: true, email: true } },
      consultant: { select: { id: true, user: { select: { name: true } } } },
      caseAdvocates: {
        include: { consultant: { select: { user: { select: { name: true } } } } },
        orderBy: { createdAt: 'asc' },
      },
      _count: { select: { documents: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const serializedCases = cases.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    description: c.description,
    status: c.status,
    serviceType: c.serviceType,
    sprinNumber: c.sprinNumber,
    bagkNumber: c.bagkNumber,
    isArchived: c.isArchived,
    dossierNumber: c.dossierNumber,
    createdAt: c.createdAt.toISOString(),
    clientName: c.client?.name || 'Pemohon Umum',
    clientEmail: c.client?.email || '',
    consultantName:
      (c.caseAdvocates || []).length > 0
        ? c.caseAdvocates.map((ca) => ca.consultant?.user?.name).filter(Boolean).join(', ')
        : c.consultant?.user?.name || 'Belum ditugaskan',
    documentsCount: c._count.documents,
    actionHref: `/admin/kasus/${c.id}`,
    actionLabel: 'Buka & Kelola Perkara',
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Manajemen Perkara</h1>
          <p className="cust-page-sub">
            Klik nama pemohon untuk membuka daftar perkaranya, lalu klik Detail untuk meninjau atau menugaskan tim.
          </p>
        </div>
      </div>

      <GroupedCaseAccordion
        cases={serializedCases}
        groupByUser={true}
        pendingMode="ADMIN_ASSIGN"
        initialStatus={statusFilter || 'ALL'}
        emptyMessage="Belum ada perkara yang sesuai filter."
      />
    </div>
  );
}
