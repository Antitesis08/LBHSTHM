import { redirect } from 'next/navigation';
import Link from 'next/link';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { ADVOCATE_ROLES } from '../../../lib/roles';
import { advocateCaseWhere } from '../../../lib/caseAssignments';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

const SERVICE_LABELS = {
  KONSULTASI_HUKUM: 'Konsultasi Hukum',
  PENDAMPINGAN_HUKUM: 'Pendampingan Hukum',
  LEGAL_OPINION: 'Legal Opinion',
  MEDIASI: 'Mediasi',
  PENDAFTARAN_HKI: 'Pendaftaran HKI',
  PRO_BONO: 'Pro Bono',
};

function statusBadge(status) {
  const map = {
    DIAJUKAN: { label: 'Diajukan', bg: '#fef3c7', color: '#92400e' },
    DIVERIFIKASI: { label: 'Diverifikasi', bg: '#dbeafe', color: '#1e40af' },
    DITUGASKAN: { label: 'Ditugaskan', bg: '#dcfce7', color: '#166534' },
    PROSES: { label: 'Proses', bg: '#dbeafe', color: '#1e40af' },
    MENUNGGU_DOKUMEN: { label: 'Menunggu Dokumen', bg: '#fef3c7', color: '#92400e' },
    MENUNGGU_VERIFIKASI_SEKRETARIS: { label: 'Verifikasi Berkas', bg: '#fff7ed', color: '#c2410c' },
    SELESAI: { label: 'Selesai', bg: '#dcfce7', color: '#166534' },
    DITOLAK: { label: 'Ditolak', bg: '#fee2e2', color: '#991b1b' },
  };
  return map[status] || { label: status, bg: '#f3f4f6', color: '#374151' };
}

export default async function ConsultantDashboardPage() {
  const { user, error } = await requireRole(ADVOCATE_ROLES);
  if (error) redirect('/unauthorized');

  // Find this user's consultant profile
  const consultantProfile = await prisma.consultantProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  if (!consultantProfile) redirect('/unauthorized');

  const cases = await prisma.case.findMany({
    where: {
      ...advocateCaseWhere(consultantProfile.id),
      status: { in: ['DITUGASKAN', 'PROSES', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'] },
    },
    include: {
      client: { select: { name: true, email: true } },
      _count: { select: { documents: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const countByStatus = {
    active: cases.filter((c) => ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN'].includes(c.status)).length,
    waitingReview: cases.filter((c) => c.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS').length,
    completed: cases.filter((c) => c.status === 'SELESAI').length,
    total: cases.length,
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, margin: '0 0 4px', color: 'var(--ink)', letterSpacing: '-0.02em' }}>Dashboard Petugas</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, margin: 0 }}>Ringkasan perkara yang ditugaskan kepada {user.name}</p>
        </div>
        <Link
          href="/consultant/profil"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '10px 18px', borderRadius: 8, fontWeight: 600, fontSize: 14,
            background: 'var(--olive-deep)', color: '#fff', textDecoration: 'none',
          }}
        >
          Edit Profil
        </Link>
      </div>

      {/* Chart.js Summary */}
      <DashboardChartSection
        title="Ringkasan Penanganan Kasus Anda"
        charts={[
          {
            title: 'Status Kasus Ditugaskan',
            type: 'doughnut',
            labels: ['Aktif / Proses', 'Verifikasi Akhir', 'Selesai / Tuntas'],
            values: [countByStatus.active, countByStatus.waitingReview, countByStatus.completed],
            colors: ['#5a7690', '#c99d2b', '#3b4a2e'],
          },
        ]}
        highlights={[
          { label: 'Total Ditugaskan', value: countByStatus.total, accent: '#3b4a2e', href: '/consultant/kasus' },
          { label: 'Sedang Aktif', value: countByStatus.active, accent: '#1e40af' },
          { label: 'Selesai / Tuntas', value: countByStatus.completed, accent: '#166534' },
        ]}
      />

      {/* Cases grouped by client */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 18 }}>
        <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Kasus Ditugaskan (Per Klien)</h2>
          <Link
            href="/consultant/kasus"
            style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary, #3b4a2e)', textDecoration: 'none' }}
          >
            Buka Daftar Lengkap Penugasan &rarr;
          </Link>
        </div>
        <GroupedCaseAccordion
          cases={cases.map((c) => ({
            id: c.id,
            code: c.code,
            title: c.title,
            description: c.description,
            status: c.status,
            sprinNumber: c.sprinNumber,
            createdAt: c.createdAt.toISOString(),
            clientName: c.client?.name || 'Klien',
            clientEmail: c.client?.email || '',
            consultantName: user.name,
            documentsCount: c._count.documents,
            actionHref: `/consultant/kasus/${c.id}`,
            actionLabel: 'Buka Workspace Kasus',
          }))}
          groupByUser={true}
          emptyMessage="Belum ada kasus yang ditugaskan kepada Anda."
        />
      </div>
    </div>
  );
}
