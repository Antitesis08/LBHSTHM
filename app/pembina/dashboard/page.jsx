import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FileCheck2, Wallet } from 'lucide-react';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

export default async function PembinaDashboardPage() {
  const { error } = await requireRole(['PEMBINA']);
  if (error) redirect('/unauthorized');

  const [cases, incomingReportsCount, financialRecords] = await Promise.all([
    prisma.case.findMany({
      include: {
        client: { select: { name: true, email: true } },
        consultant: { include: { user: { select: { name: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.auditReport.count({ where: { sentToPembina: true } }),
    prisma.financialRecord.findMany({ select: { type: true, amount: true } }),
  ]);

  const totalCases = cases.length;
  const completedCases = cases.filter((c) => c.status === 'SELESAI').length;
  const archivedCases = cases.filter((c) => c.isArchived).length;
  const ongoingCases = Math.max(0, totalCases - completedCases);
  const unarchivedCompleted = Math.max(0, completedCases - archivedCases);

  let totalIncome = 0;
  let totalExpense = 0;
  financialRecords.forEach((r) => {
    if (r.type === 'INCOME') totalIncome += r.amount;
    else if (r.type === 'EXPENSE') totalExpense += r.amount;
  });

  const formatRupiah = (val) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

  return (
    <div className="cust-page">
      {/* Clean Header Bar with Forest Cream CTA Actions */}
      <div className="cust-header-row">
        <div>
          <p className="cust-eyebrow">Ketua Pembina (Ketua STHM Ex-Officio) · AD Pasal 21 Ayat 1</p>
          <h1 className="cust-title">Dashboard Ketua Pembina</h1>
          <p className="cust-subtitle">
            Pengawasan progres perkara, arus kas lembaga, dan laporan resmi dari Dewan Pengawas.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link href="/pembina/laporan" className="cust-primary-cta">
            <FileCheck2 size={17} strokeWidth={1.8} /> Laporan Pengawas ({incomingReportsCount})
          </Link>
          <Link href="/bendahara/dashboard" className="cust-secondary-cta">
            <Wallet size={17} strokeWidth={1.8} /> Keuangan LKBH
          </Link>
        </div>
      </div>

      {/* Ringkasan Pengawasan Perkara & Keuangan */}
      <DashboardChartSection
        title="Ringkasan Pengawasan Perkara & Keuangan"
        style={{ marginBottom: 0 }}
        charts={[
          {
            title: 'Progres Perkara',
            type: 'doughnut',
            labels: ['Berjalan', 'Selesai (Belum Dossier)', 'Arsip Dossier'],
            values: [ongoingCases, unarchivedCompleted, archivedCases],
            colors: ['#C59A3B', '#52806A', '#0F2A24'],
          },
          {
            title: 'Arus Kas Lembaga (Rp)',
            type: 'bar',
            labels: ['Pemasukan', 'Pengeluaran'],
            values: [totalIncome, totalExpense],
            colors: ['#1F4E42', '#B91C1C'],
          },
        ]}
        highlights={[
          { label: 'Total Perkara', value: totalCases, accent: '#0F2A24' },
          { label: 'Saldo Kas', value: formatRupiah(totalIncome - totalExpense), accent: '#1F4E42', href: '/bendahara/dashboard' },
          { label: 'Laporan Pengawas', value: `${incomingReportsCount} File`, accent: '#8A671F', href: '/pembina/laporan' },
        ]}
      />

      {/* Daftar Pengawasan Progres Perkara */}
      <section className="ui-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <h2 style={{ fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, margin: 0, color: 'var(--txt-primary)' }}>
            Pengawasan Progres Perkara ({totalCases})
          </h2>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
            Klik tombol Detail pada baris perkara untuk melihat rincian lengkap
          </span>
        </div>

        <GroupedCaseAccordion
          cases={cases.map((c) => ({
            id: c.id,
            code: c.code,
            title: c.title,
            description: c.description,
            status: c.status,
            registrationNumber: c.registrationNumber,
            bagkNumber: c.bagkNumber,
            sprinNumber: c.sprinNumber,
            isArchived: c.isArchived,
            dossierNumber: c.dossierNumber || c.dossierCode || null,
            createdAt: c.createdAt.toISOString(),
            clientName: c.client?.name || 'Pemohon Umum',
            clientEmail: c.client?.email || '',
            consultantName: c.consultant?.user?.name || 'Belum ditugaskan',
          }))}
          groupByUser={true}
          pendingMode="NONE"
          emptyMessage="Belum ada data perkara."
        />
      </section>
    </div>
  );
}
