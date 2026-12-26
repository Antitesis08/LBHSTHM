import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

export default async function AdminDashboardPage() {
  const { error } = await requireRole(LEADERSHIP_ROLES);
  if (error) redirect('/unauthorized');

  const [cases, consultants, statusGroups, divisionGroups] = await Promise.all([
    prisma.case.findMany({
      include: {
        client: { select: { name: true, email: true } },
        consultant: { include: { user: { select: { name: true } } } },
        caseAdvocates: {
          include: { consultant: { select: { user: { select: { name: true } } } } },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { documents: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Clean Page Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Dashboard Kepala LKBH</h1>
          <p className="cust-page-sub">
            Ikhtisar perkara, status penanganan, dan komposisi petugas aktif LKBH STHM.
          </p>
        </div>
        <Link href="/admin/kasus" className="btn-primary">
          Manajemen Perkara <ArrowRight size={15} />
        </Link>
      </div>

      {/* Chart.js Summary (Forest Cream Palette) */}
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
            colors: ['#B6914B', '#1D4ED8', '#1F4E42', '#15803D', '#991B1B'],
          },
          {
            title: 'Petugas per Kategori',
            type: 'doughnut',
            labels: ['Litigasi', 'Non-Litigasi'],
            values: [divisionMap.LITIGASI || 0, divisionMap.NON_LITIGASI || 0],
            colors: ['#1F4E42', '#B6914B'],
          },
        ]}
        highlights={[
          { label: 'Total Kasus', value: totalCases, accent: '#1F4E42', href: '/admin/kasus' },
          { label: 'Menunggu Proses', value: pendingCount, accent: '#854D0E', href: '/admin/kasus?status=DIAJUKAN' },
          { label: 'Petugas Aktif', value: consultants, accent: '#15803D', href: '/admin/konsultan' },
        ]}
      />

      {/* Recent cases grouped by user */}
      <section className="ui-card" style={{ padding: 20 }}>
        <div
          style={{
            marginBottom: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <h2 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, margin: 0, color: 'var(--txt-primary)' }}>
              Daftar Perkara Terbaru (Per Pemohon)
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
              Klik Detail pada perkara untuk melihat ringkasan atau membuka halaman penugasan tim.
            </p>
          </div>
          <Link
            href="/admin/kasus"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 'var(--fs-sm)',
              color: 'var(--txt-brand)',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Lihat semua <ArrowRight size={14} />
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
            consultantName:
              (c.caseAdvocates || []).length > 0
                ? c.caseAdvocates.map((ca) => ca.consultant?.user?.name).filter(Boolean).join(', ')
                : c.consultant?.user?.name || 'Belum ditugaskan',
            documentsCount: c._count.documents,
            actionHref: `/admin/kasus/${c.id}`,
            actionLabel: 'Buka Perkara',
          }))}
          groupByUser={true}
          pendingMode="ADMIN_ASSIGN"
          emptyMessage="Belum ada kasus terdaftar di sistem."
        />
      </section>
    </div>
  );
}
