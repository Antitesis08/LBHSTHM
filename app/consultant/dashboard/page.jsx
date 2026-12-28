import { redirect } from 'next/navigation';
import Link from 'next/link';
import { UserCircle, ArrowRight, Wallet } from 'lucide-react';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { ADVOCATE_ROLES } from '../../../lib/roles';
import { advocateCaseWhere } from '../../../lib/caseAssignments';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

export default async function ConsultantDashboardPage() {
  const { user, error } = await requireRole(ADVOCATE_ROLES);
  if (error) redirect('/unauthorized');

  const consultantProfile = await prisma.consultantProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  if (!consultantProfile) redirect('/unauthorized');

  const [cases, fundings] = await Promise.all([
    prisma.case.findMany({
      where: {
        ...advocateCaseWhere(consultantProfile.id),
        status: { in: ['DITUGASKAN', 'PROSES', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'] },
      },
      include: {
        client: { select: { name: true, email: true } },
        _count: { select: { documents: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.caseFunding.findMany({
      where: { recipientId: user.id },
      select: { amount: true, status: true },
    }),
  ]);

  const totalFundingReceived = fundings.reduce((s, f) => s + Number(f.amount || 0), 0);
  const pendingFundingCount = fundings.filter((f) => ['DISALURKAN', 'PERLU_REVISI'].includes(f.status)).length;
  const formatRupiah = (val) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

  const countByStatus = {
    active: cases.filter((c) => ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN'].includes(c.status)).length,
    waitingReview: cases.filter((c) => c.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS').length,
    completed: cases.filter((c) => c.status === 'SELESAI').length,
    total: cases.length,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Clean Page Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Dashboard Petugas</h1>
          <p className="cust-page-sub">
            Ringkasan perkara yang ditugaskan kepada <strong>{user.name}</strong>.
          </p>
        </div>
        <Link href="/consultant/profil" className="btn-primary">
          <UserCircle size={16} /> Edit Profil
        </Link>
      </div>

      {/* Chart.js Summary (Forest Cream Palette) */}
      <DashboardChartSection
        title="Ringkasan Penanganan Kasus Anda"
        charts={[
          {
            title: 'Status Kasus Ditugaskan',
            type: 'doughnut',
            labels: ['Aktif / Proses', 'Verifikasi Akhir', 'Selesai / Tuntas'],
            values: [countByStatus.active, countByStatus.waitingReview, countByStatus.completed],
            colors: ['#1F4E42', '#B6914B', '#15803D'],
          },
        ]}
        highlights={[
          { label: 'Total Ditugaskan', value: countByStatus.total, accent: '#1F4E42', href: '/consultant/kasus' },
          { label: 'Sedang Aktif', value: countByStatus.active, accent: '#1D4ED8' },
          { label: 'Selesai / Tuntas', value: countByStatus.completed, accent: '#15803D' },
        ]}
      />

      {/* Ringkasan Pembiayaan Perkara Diterima */}
      <section
        className="ui-card"
        style={{
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
          borderLeft: '4px solid var(--status-success-solid)',
          background: 'var(--status-success-bg)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, background: 'var(--brand-primary)', color: '#fde047', display: 'grid', placeItems: 'center' }}>
            <Wallet size={20} />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--txt-primary)' }}>
              Pembiayaan Perkara Diterima ({fundings.length} Penyaluran)
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--txt-brand)', marginTop: 2 }}>
              Total diterima: <strong>{formatRupiah(totalFundingReceived)}</strong>
              {pendingFundingCount > 0 ? ` · ${pendingFundingCount} perlu laporan / revisi pengeluaran` : ''}
            </div>
          </div>
        </div>
        <Link
          href="/consultant/pembiayaan"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '9px 15px',
            borderRadius: 8,
            background: 'var(--brand-primary)',
            color: 'var(--txt-on-dark)',
            textDecoration: 'none',
            fontSize: 13.5,
            fontWeight: 700,
          }}
        >
          Lihat Kuitansi &amp; Lapor Pengeluaran <ArrowRight size={14} />
        </Link>
      </section>

      {/* Cases grouped by client */}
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
              Kasus Ditugaskan (Per Klien)
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
              Klik Detail pada perkara untuk melihat ringkasan atau membuka workspace penanganan.
            </p>
          </div>
          <Link
            href="/consultant/kasus"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 'var(--fs-sm)',
              fontWeight: 600,
              color: 'var(--txt-brand)',
              textDecoration: 'none',
            }}
          >
            Buka Daftar Lengkap Penugasan <ArrowRight size={14} />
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
          pendingMode="CONSULTANT"
          emptyMessage="Belum ada kasus yang ditugaskan kepada Anda."
        />
      </section>
    </div>
  );
}
