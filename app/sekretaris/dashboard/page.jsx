import { prisma } from '../../../lib/prisma';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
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
      caseAdvocates: {
        include: {
          consultant: { include: { user: { select: { name: true } } } },
        },
      },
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Buku Induk Registrasi Perkara</h1>
          <p className="cust-page-sub">
            Pencatatan nomor agenda permohonan bantuan hukum masuk dan validasi kelengkapan berkas sebelum tahapan Gelar Kasus.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link href="/sekretaris/dossier" className="btn-secondary">
            Verifikasi Akhir ({pendingVerification}) <ArrowUpRight size={15} />
          </Link>
          <Link href="/sekretaris/gelar-kasus" className="btn-primary">
            Validasi Berkas ({pendingScreening}) <ArrowUpRight size={15} />
          </Link>
        </div>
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
            colors: ['#B6914B', '#1D4ED8', '#1F4E42', '#991B1B', '#15803D'],
          },
          {
            title: 'Status Arsip Dossier',
            type: 'doughnut',
            labels: ['Sudah Dossier', 'Belum Dossier'],
            values: [archivedCount, Math.max(0, totalRegistered - archivedCount)],
            colors: ['#1F4E42', '#B6914B'],
          },
        ]}
        highlights={[
          { label: 'Total Registrasi', value: totalRegistered, accent: '#0F2A24' },
          { label: 'Validasi Awal', value: pendingScreening, accent: '#9A6B1E', href: '/sekretaris/gelar-kasus' },
          { label: 'Verifikasi Akhir', value: pendingVerification, accent: '#991B1B', href: '/sekretaris/dossier' },
        ]}
      />

      {/* Table Buku Induk */}
      <div className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            background: 'var(--bg-subtle)',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
              Daftar Nomor Registrasi Perkara Masuk ({totalRegistered})
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
              Urutan kronologis pendaftaran pemohon bantuan hukum LKBH STHM
            </p>
          </div>
        </div>

        <div style={{ padding: 18 }}>
          <GroupedCaseAccordion
            cases={cases.map((c, idx) => {
              const advocateNames = (c.caseAdvocates || [])
                .map((ca) => ca.consultant?.user?.name)
                .filter(Boolean);
              const consultantLabel =
                advocateNames.length > 0
                  ? advocateNames.join(', ')
                  : c.consultant?.user?.name || 'Belum ditugaskan';

              return {
                id: c.id,
                code: c.code,
                title: c.title,
                description: c.description,
                status: c.status,
                registrationNumber: c.registrationNumber || `REG-${100 + idx}/LKBH`,
                isArchived: c.isArchived,
                dossierNumber: c.dossierNumber,
                clinicLppmReport: c.clinicLppmReport || null,
                createdAt: c.createdAt.toISOString(),
                clientName: c.client?.name || 'Pemohon Umum',
                clientEmail: c.client?.email || '',
                consultantName: consultantLabel,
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
              };
            })}
            groupByUser={true}
            pendingMode="SEKRETARIS"
            emptyMessage="Belum ada perkara tercatat pada Buku Induk Registrasi."
          />
        </div>
      </div>
    </div>
  );
}
