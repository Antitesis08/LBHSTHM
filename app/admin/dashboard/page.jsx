import { redirect } from 'next/navigation';
import Link from 'next/link';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

function statusBadge(status) {
  const map = {
    DIAJUKAN: { label: 'Diajukan', bg: '#fef3c7', color: '#92400e' },
    DIVERIFIKASI: { label: 'Diverifikasi', bg: '#dbeafe', color: '#1e40af' },
    DITUGASKAN: { label: 'Ditugaskan', bg: '#dcfce7', color: '#166534' },
    PROSES: { label: 'Proses', bg: '#dbeafe', color: '#1e40af' },
    MENUNGGU_DOKUMEN: { label: 'Menunggu Dokumen', bg: '#fef3c7', color: '#92400e' },
    SELESAI: { label: 'Selesai', bg: '#dcfce7', color: '#166534' },
    DITOLAK: { label: 'Ditolak', bg: '#fee2e2', color: '#991b1b' },
  };
  return map[status] || { label: status, bg: '#f3f4f6', color: '#374151' };
}

export default async function AdminDashboardPage() {
  const { user, error } = await requireRole(LEADERSHIP_ROLES);
  if (error) redirect('/unauthorized');

  const [cases, users, consultants, statusGroups, divisionGroups] = await Promise.all([
    prisma.case.findMany({
      include: {
        client: { select: { name: true, email: true } },
        consultant: { include: { user: { select: { name: true } } } },
        _count: { select: { documents: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.user.count(),
    prisma.consultantProfile.count(),
    prisma.case.groupBy({ by: ['status'], _count: { id: true } }),
    prisma.consultantProfile.groupBy({ by: ['division'], _count: { id: true } }),
  ]);

  const statusMap = Object.fromEntries(statusGroups.map((g) => [g.status, g._count.id]));
  const divisionMap = Object.fromEntries(divisionGroups.map((g) => [g.division, g._count.id]));
  const pendingCount = statusMap.DIAJUKAN || 0;
  const totalCases = statusGroups.reduce((sum, g) => sum + g._count.id, 0);
  const inProgressCount =
    (statusMap.DITUGASKAN || 0) +
    (statusMap.PROSES || 0) +
    (statusMap.MENUNGGU_DOKUMEN || 0) +
    (statusMap.MENUNGGU_VERIFIKASI_SEKRETARIS || 0);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Dashboard Admin</h1>
        <p style={{ color: '#657068', fontSize: 14 }}>Ringkasan sistem LBH STHM.</p>
      </div>

      {/* Chart.js Summary */}
      <DashboardChartSection
        title="Statistik Perkara & Konsultan LKBH"
        charts={[
          {
            title: 'Status Perkara',
            type: 'bar',
            labels: ['Diajukan', 'Diverifikasi', 'Ditugaskan/Proses', 'Selesai', 'Ditolak'],
            values: [
              statusMap.DIAJUKAN || 0,
              statusMap.DIVERIFIKASI || 0,
              inProgressCount,
              statusMap.SELESAI || 0,
              statusMap.DITOLAK || 0,
            ],
            colors: ['#f59e0b', '#3b82f6', '#0ea5e9', '#16a34a', '#dc2626'],
          },
          {
            title: 'Konsultan per Kategori',
            type: 'doughnut',
            labels: ['Litigasi', 'Non-Litigasi'],
            values: [divisionMap.LITIGASI || 0, divisionMap.NON_LITIGASI || 0],
            colors: ['#4338ca', '#0f766e'],
          },
        ]}
        highlights={[
          { label: 'Total Kasus', value: totalCases, accent: '#3b4a2e', href: '/admin/kasus' },
          { label: 'Menunggu Proses', value: pendingCount, accent: '#92400e', href: '/admin/kasus?status=DIAJUKAN' },
          { label: 'Konsultan Aktif', value: consultants, accent: '#166534', href: '/admin/konsultan' },
        ]}
      />

      {/* Recent cases grouped by user */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 18 }}>
        <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Daftar Perkara Terbaru (Per Pengguna)</h2>
          <Link href="/admin/kasus" style={{ fontSize: 13, color: 'var(--primary, #3b4a2e)', fontWeight: 600, textDecoration: 'none' }}>
            Lihat semua →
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
            isArchived: c.isArchived,
            dossierNumber: c.dossierNumber,
            createdAt: c.createdAt.toISOString(),
            clientName: c.client?.name || 'Pemohon Umum',
            clientEmail: c.client?.email || '',
            consultantName: c.consultant?.user?.name || 'Belum ditugaskan',
            documentsCount: c._count.documents,
            actionHref: `/admin/kasus/${c.id}`,
            actionLabel: 'Buka Perkara',
          }))}
          groupByUser={true}
          emptyMessage="Belum ada kasus terdaftar di sistem."
        />
      </div>
    </div>
  );
}
