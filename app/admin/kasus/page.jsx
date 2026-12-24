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
    consultantName: c.consultant?.user?.name || 'Belum ditugaskan',
    documentsCount: c._count.documents,
    actionHref: `/admin/kasus/${c.id}`,
    actionLabel: 'Buka & Kelola Perkara',
  }));

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 24 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>Manajemen Kasus</h1>
      <p style={{ color: '#657068', marginBottom: 18, fontSize: 14 }}>
        Klik nama pengguna untuk membuka daftar perkaranya, lalu klik perkara untuk melihat detail & tombol kelola.
      </p>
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
