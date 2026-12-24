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
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
          SOP-01 · Prosedur pendaftaran perkara &amp; tata kelola administrasi
        </span>
        <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, color: 'var(--ink)', margin: '6px 0 8px', letterSpacing: '-0.02em' }}>
          Buku Induk Registrasi Perkara LKBH STHM
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
          Pencatatan nomor agenda permohonan bantuan hukum masuk dan validasi kelengkapan berkas sebelum diteruskan ke Kepala LKBH untuk tahapan Gelar Kasus.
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
            colors: ['#c99d2b', '#5a7690', '#3b4a2e', '#a35d4b', '#22352b'],
          },
          {
            title: 'Status Arsip Dossier',
            type: 'doughnut',
            labels: ['Sudah Dossier', 'Belum Dossier'],
            values: [archivedCount, Math.max(0, totalRegistered - archivedCount)],
            colors: ['#3b4a2e', '#e2e6df'],
          },
        ]}
        highlights={[
          { label: 'Total Registrasi', value: totalRegistered, accent: '#1e2923' },
          { label: 'Validasi Awal', value: pendingScreening, accent: '#854d0e', href: '/sekretaris/gelar-kasus' },
          { label: 'Verifikasi Akhir', value: pendingVerification, accent: '#991b1b', href: '/sekretaris/dossier' },
        ]}
      />

      {/* Table Buku Induk */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid var(--line)', overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontFamily: 'Space Grotesk, sans-serif', fontSize: 16, fontWeight: 600, color: 'var(--ink)' }}>
              Daftar Nomor Registrasi Perkara Masuk
            </h3>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>Urutan kronologis pendaftaran pemohon bantuan hukum</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link
              href="/sekretaris/dossier"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: 'var(--surface-subtle)', color: 'var(--ink)', border: '1px solid var(--line-strong)', padding: '8px 14px',
                borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: 'none'
              }}
            >
              Verifikasi Akhir &amp; Dossier ({pendingVerification}) <ArrowUpRight size={15} strokeWidth={1.75} />
            </Link>
            <Link
              href="/sekretaris/gelar-kasus"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: 'var(--olive-deep)', color: '#fff', padding: '8px 14px',
                borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: 'none'
              }}
            >
              Validasi Berkas Masuk ({pendingScreening}) <ArrowUpRight size={15} strokeWidth={1.75} />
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
            pendingMode="SEKRETARIS"
            emptyMessage="Belum ada perkara tercatat pada Buku Induk Registrasi."
          />
        </div>
      </div>
    </div>
  );
}
