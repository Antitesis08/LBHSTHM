import { redirect } from 'next/navigation';
import Link from 'next/link';
import { FilePlus2 } from 'lucide-react';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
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
  const submittedCount = cases.filter((c) => c.status === 'DIAJUKAN').length;
  const verifiedCount = cases.filter((c) => c.status === 'DIVERIFIKASI').length;
  const inProgressCount = cases.filter((c) =>
    ['DITUGASKAN', 'PROSES', 'MENUNGGU_VERIFIKASI_SEKRETARIS'].includes(c.status)
  ).length;
  const revisionCount = cases.filter((c) => c.status === 'MENUNGGU_DOKUMEN').length;
  const completedCount = cases.filter((c) => c.status === 'SELESAI').length;
  const rejectedCount = cases.filter((c) => c.status === 'DITOLAK').length;

  const activeCount = submittedCount + verifiedCount + inProgressCount;
  const actionNeededCount = cases.filter(
    (c) => c.status === 'MENUNGGU_DOKUMEN' || (c.status === 'SELESAI' && !c.clientRating)
  ).length;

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
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Clean Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Kasus Saya</h1>
          <p className="cust-page-sub">
            Pantau status permohonan, berkas, dan jadwal pendampingan hukum pro bono Anda secara transparan.
          </p>
        </div>
        <Link href="/customer/pengajuan" className="btn-primary">
          <FilePlus2 size={17} strokeWidth={1.85} /> Ajukan Bantuan Hukum
        </Link>
      </div>

      {/* Unified 3-Panel DashboardChartSection */}
      <DashboardChartSection
        title="Statistik Permohonan Bantuan Hukum"
        style={{ marginBottom: 0 }}
        charts={[
          {
            title: 'Tahapan Perkara Saya',
            type: 'bar',
            labels: ['Diajukan', 'Diverifikasi', 'Diproses', 'Revisi', 'Selesai', 'Ditolak'],
            values: [submittedCount, verifiedCount, inProgressCount, revisionCount, completedCount, rejectedCount],
            colors: ['#B6914B', '#1D4ED8', '#1F4E42', '#991B1B', '#15803D', '#64746C'],
          },
          {
            title: 'Status Penyelesaian',
            type: 'doughnut',
            labels: ['Sedang Berjalan', 'Perlu Tindak Lanjut', 'Selesai'],
            values: [activeCount, actionNeededCount, completedCount],
            colors: ['#1F4E42', '#991B1B', '#15803D'],
          },
        ]}
        highlights={[
          { label: 'Total Perkara', value: totalCount, accent: '#0F2A24' },
          { label: 'Sedang Diproses', value: activeCount, accent: '#1F4E42' },
          {
            label: 'Perlu Tindak Lanjut',
            value: actionNeededCount,
            accent: actionNeededCount > 0 ? '#991B1B' : '#166534',
            href: actionNeededCount > 0 && completedCount > 0 ? '/customer/rating' : undefined,
          },
        ]}
      />

      {/* Spotlight Timeline 7-Node + Interactive Cases Table */}
      <CustomerCasesList cases={serializedCases} />
    </div>
  );
}
