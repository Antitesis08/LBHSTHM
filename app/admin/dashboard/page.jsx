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
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
          Ikhtisar pimpinan LKBH STHM
        </span>
        <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, margin: '6px 0 4px', color: 'var(--ink)', letterSpacing: '-0.02em' }}>Dashboard Kepala LKBH</h1>
        <p style={{ color: 'var(--muted)', fontSize: 14, margin: 0 }}>Ringkasan perkara dan komposisi petugas aktif LKBH STHM</p>
      </div>

      {/* Chart.js Summary */}
      <DashboardChartSection
        title="Statistik Perkara & Petugas LKBH"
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
            colors: ['#c99d2b', '#5a7690', '#3b4a2e', '#22352b', '#a35d4b'],
          },
          {
            title: 'Petugas per Kategori',
            type: 'doughnut',
            labels: ['Litigasi', 'Non-Litigasi'],
            values: [divisionMap.LITIGASI || 0, divisionMap.NON_LITIGASI || 0],
            colors: ['#22352b', '#c99d2b'],
          },
        ]}
        highlights={[
          { label: 'Total Kasus', value: totalCases, accent: '#1e2923', href: '/admin/kasus' },
          { label: 'Menunggu Proses', value: pendingCount, accent: '#854d0e', href: '/admin/kasus?status=DIAJUKAN' },
          { label: 'Petugas Aktif', value: consultants, accent: '#3b4a2e', href: '/admin/konsultan' },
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
          pendingMode="ADMIN_ASSIGN"
          emptyMessage="Belum ada kasus terdaftar di sistem."
        />
      </div>
    </div>
  );
}
