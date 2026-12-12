import { prisma } from '../../../lib/prisma';
import Link from 'next/link';
import { BookOpen, FileCheck, Clock, CheckCircle2, AlertCircle, ArrowUpRight } from 'lucide-react';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';

function isReadyForSekretarisVerification(c) {
  return (
    c.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS' &&
    !c.isArchived &&
    Boolean(c.clinicLppmReport) &&
    !['PERLU_PERBAIKAN', 'REVISION_REQUIRED'].includes(c.clinicLppmReport.syncStatus || '')
  );
}

export default async function SekretarisDashboardPage() {
  const cases = await prisma.case.findMany({
    include: {
      client: { select: { id: true, name: true, email: true, phone: true } },
      documents: { select: { id: true, fileName: true, source: true } },
      consultant: { include: { user: { select: { name: true } } } },
      clinicLppmReport: { select: { syncStatus: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const totalRegistered = cases.length;
  const pendingScreening = cases.filter((c) => c.status === 'DIAJUKAN').length;
  const verifiedScreening = cases.filter((c) => c.status === 'DIVERIFIKASI').length;
  const activeCases = cases.filter((c) => ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN'].includes(c.status)).length;
  const pendingVerification = cases.filter(isReadyForSekretarisVerification).length;
  const archivedCount = cases.filter((c) => c.isArchived).length;

  return (
    <div>
      {/* Title */}
      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          SOP-01: Prosedur Pendaftaran Perkara & Tata Kelola Administrasi
        </span>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a', margin: '4px 0 8px' }}>
          Buku Induk Registrasi Perkara LKBH STHM
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: '#64748b' }}>
          Pencatatan resmi nomor agenda permohonan bantuan hukum masuk dan validasi kelengkapan berkas sebelum diteruskan ke Kepala LKBH untuk tahapan Gelar Kasus.
        </p>
      </div>

      {/* Chart.js Administrasi */}
      <DashboardChartSection
        title="Statistik Registrasi & Pengarsipan Perkara"
        charts={[
          {
            title: 'Tahapan Administrasi Perkara',
            type: 'bar',
            labels: ['Validasi Awal', 'Tervalidasi', 'Penanganan', 'Verifikasi Akhir', 'Dossier'],
            values: [pendingScreening, verifiedScreening, activeCases, pendingVerification, archivedCount],
            colors: ['#f59e0b', '#3b82f6', '#0ea5e9', '#c2410c', '#16a34a'],
          },
          {
            title: 'Status Arsip Dossier',
            type: 'doughnut',
            labels: ['Sudah Dossier', 'Belum Dossier'],
            values: [archivedCount, Math.max(0, totalRegistered - archivedCount)],
            colors: ['#16a34a', '#e2e8f0'],
          },
        ]}
        highlights={[
          { label: 'Total Registrasi', value: totalRegistered, accent: '#0f172a' },
          { label: 'Validasi Awal', value: pendingScreening, accent: '#b45309', href: '/sekretaris/gelar-kasus' },
          { label: 'Verifikasi Akhir', value: pendingVerification, accent: '#c2410c', href: '/sekretaris/dossier' },
        ]}
      />

      {/* Table Buku Induk */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
              Daftar Nomor Registrasi Perkara Masuk
            </h3>
            <span style={{ fontSize: 12, color: '#64748b' }}>Urutan kronologis pendaftaran pemohon bantuan hukum</span>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link
              href="/sekretaris/dossier"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: '#c2410c', color: '#fff', padding: '8px 14px',
                borderRadius: 6, fontSize: 13, fontWeight: 600, textDecoration: 'none'
              }}
            >
              Verifikasi Akhir &amp; Dossier ({pendingVerification}) <ArrowUpRight size={15} />
            </Link>
            <Link
              href="/sekretaris/gelar-kasus"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: '#16a34a', color: '#fff', padding: '8px 14px',
                borderRadius: 6, fontSize: 13, fontWeight: 600, textDecoration: 'none'
              }}
            >
              Validasi Berkas Masuk ({pendingScreening}) <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>

        <div style={{ padding: 18 }}>
          <GroupedCaseAccordion
            cases={cases.map((c, idx) => ({
              id: c.id,
              code: c.code,
              title: c.title,
              description: c.description,
              status: c.status,
              registrationNumber: c.registrationNumber || `REG-${100 + idx}/LKBH`,
              isArchived: c.isArchived,
              dossierNumber: c.dossierNumber,
              createdAt: c.createdAt.toISOString(),
              clientName: c.client?.name || 'Pemohon Umum',
              clientEmail: c.client?.email || '',
              consultantName: c.consultant?.user?.name || 'Belum ditugaskan',
              documentsCount: c.documents.length,
              actionHref: isReadyForSekretarisVerification(c)
                ? '/sekretaris/dossier'
                : c.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS'
                ? null
                : c.isArchived || c.status === 'SELESAI'
                ? '/sekretaris/dossier'
                : '/sekretaris/gelar-kasus',
              actionLabel: isReadyForSekretarisVerification(c)
                ? 'Verifikasi Akhir & Dossier'
                : c.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS'
                ? null
                : c.isArchived || c.status === 'SELESAI'
                ? 'Buka Dossier'
                : 'Validasi Berkas',
            }))}
            groupByUser={true}
            emptyMessage="Belum ada perkara tercatat pada Buku Induk Registrasi."
          />
        </div>
      </div>
    </div>
  );
}
