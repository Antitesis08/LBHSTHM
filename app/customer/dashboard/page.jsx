import { redirect } from 'next/navigation';
import Link from 'next/link';
import { FilePlus2 } from 'lucide-react';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import CustomerStatusChart from '../../../src/components/CustomerStatusChart';
import CustomerCasesList from './CustomerCasesList';

export default async function CustomerDashboardPage() {
  const { user, error } = await requireRole(['CUSTOMER']);
  if (error) redirect('/unauthorized');

  const cases = await prisma.case.findMany({
    where: { clientId: user.id },
    include: {
      consultant: { include: { user: { select: { name: true } } } },
      clientRating: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const totalCount = cases.length;
  const activeCount = cases.filter((c) => !['SELESAI', 'DITOLAK', 'MENUNGGU_DOKUMEN'].includes(c.status)).length;
  const actionNeededCount = cases.filter(
    (c) => c.status === 'MENUNGGU_DOKUMEN' || (c.status === 'SELESAI' && !c.clientRating)
  ).length;
  const completedCount = cases.filter((c) => c.status === 'SELESAI').length;
  const completedRatedCount = cases.filter((c) => c.status === 'SELESAI' && Boolean(c.clientRating)).length;
  const rejectedCount = cases.filter((c) => c.status === 'DITOLAK').length;

  const serializedCases = cases.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    status: c.status,
    hasRating: Boolean(c.clientRating),
    createdLabel: new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(c.createdAt)),
    consultant: c.consultant ? { name: c.consultant.user.name, type: c.consultant.type } : null,
  }));

  return (
    <div className="cust-page">
      {/* Header Bar */}
      <div className="cust-header-row">
        <div>
          <p className="cust-eyebrow">Portal Pemohon · Bantuan Hukum Pro Bono</p>
          <h1 className="cust-title">Kasus Saya</h1>
          <p className="cust-subtitle">
            Pantau status permohonan, berkas, dan jadwal pendampingan hukum Anda secara transparan.
          </p>
        </div>
        <Link href="/customer/pengajuan" className="cust-primary-cta">
          <FilePlus2 size={18} strokeWidth={1.75} /> Ajukan Bantuan Hukum
        </Link>
      </div>

      {/* Compact Unified Summary Card: Doughnut Chart (Left) + 4 Mini Stat Tiles (Right) */}
      <CustomerStatusChart
        total={totalCount}
        active={activeCount}
        actionNeeded={actionNeededCount}
        completed={completedCount}
        completedRated={completedRatedCount}
        rejected={rejectedCount}
      />

      {/* Interactive Cases List with Status Filter & Collapse Dropdown */}
      <CustomerCasesList cases={serializedCases} />
    </div>
  );
}
