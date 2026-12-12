import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

const STAGE_LABELS = {
  DIAJUKAN: '1. Pengajuan',
  MENUNGGU_DOKUMEN: '1b. Perbaikan Dokumen',
  DIVERIFIKASI: '2. Terverifikasi Sekretaris',
  DITUGASKAN: '3. Ditugaskan',
  PROSES: '4. Penanganan Berjalan',
  MENUNGGU_VERIFIKASI_SEKRETARIS: '5. Verifikasi Akhir',
  SELESAI: '6. Selesai',
  DITOLAK: 'Ditolak',
};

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
    <div>
      <div
        style={{
          background: 'linear-gradient(135deg, #1e3a8a 0%, #1e293b 100%)',
          color: '#fff',
          borderRadius: 12,
          padding: '24px 28px',
          marginBottom: 24,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#fbbf24', marginBottom: 6 }}>
          Ketua Pembina (Ketua STHM Ex-Officio) — AD Pasal 21 Ayat 1
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 6px' }}>Dashboard Pengawasan Ketua Pembina</h1>
        <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1', maxWidth: 740 }}>
          Pengawasan read-only atas alur proses perkara dari pengajuan hingga arsip dossier, pemantauan arus kas lembaga, serta penerimaan file laporan resmi dari Dewan Pengawas.
        </p>
      </div>

      <DashboardChartSection
        title="Ringkasan Pengawasan Perkara & Keuangan"
        charts={[
          {
            title: 'Progres Perkara',
            type: 'doughnut',
            labels: ['Berjalan', 'Selesai (Belum Dossier)', 'Arsip Dossier'],
            values: [ongoingCases, unarchivedCompleted, archivedCases],
            colors: ['#f59e0b', '#22c55e', '#1d4ed8'],
          },
          {
            title: 'Arus Kas Lembaga (Rp)',
            type: 'bar',
            labels: ['Pemasukan', 'Pengeluaran'],
            values: [totalIncome, totalExpense],
            colors: ['#16a34a', '#dc2626'],
          },
        ]}
        highlights={[
          { label: 'Total Perkara', value: totalCases, accent: '#0f172a' },
          { label: 'Saldo Kas', value: formatRupiah(totalIncome - totalExpense), accent: '#15803d', href: '/bendahara/dashboard' },
          { label: 'Laporan Pengawas', value: `${incomingReportsCount} File`, accent: '#1e3a8a', href: '/pembina/laporan' },
        ]}
      />

      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <Link href="/pembina/laporan" style={{ padding: '10px 16px', background: '#1e3a8a', borderRadius: 8, textDecoration: 'none', color: '#fff', fontSize: 13, fontWeight: 600 }}>
          Buka File Laporan Masuk dari Pengawas ({incomingReportsCount})
        </Link>
        <Link href="/bendahara/dashboard" style={{ padding: '10px 16px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: 8, textDecoration: 'none', color: '#0f172a', fontSize: 13, fontWeight: 600 }}>
          Pantau Keuangan LKBH (Read-Only)
        </Link>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
        <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>
          Pengawasan Progres Perkara (Pengajuan → Dossier) — Read-Only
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
          emptyMessage="Belum ada data perkara."
        />
      </div>
    </div>
  );
}
