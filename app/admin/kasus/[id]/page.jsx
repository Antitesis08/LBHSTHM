import { redirect } from 'next/navigation';
import { FolderArchive } from 'lucide-react';
import { requireRole } from '../../../../lib/auth';
import { prisma } from '../../../../lib/prisma';
import { LEADERSHIP_ROLES } from '../../../../lib/roles';
import PageBreadcrumbs from '../../../../src/components/PageBreadcrumbs';
import AdminCaseActions from './AdminCaseActions';
import AdminCaseTabsClient from './AdminCaseTabsClient';

async function getConsultants() {
  return prisma.consultantProfile.findMany({
    select: { id: true, type: true, division: true, specialization: true, user: { select: { id: true, name: true } } },
    orderBy: { user: { name: 'asc' } },
  });
}

async function getParalegals() {
  return prisma.user.findMany({
    where: { role: 'PARALEGAL' },
    select: { id: true, name: true, email: true },
    orderBy: { name: 'asc' },
  });
}

function getStatusBadge(status) {
  switch (status) {
    case 'DIAJUKAN':
      return { label: 'Diajukan', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' };
    case 'DIVERIFIKASI':
      return { label: 'Diverifikasi', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' };
    case 'DITUGASKAN':
      return { label: 'Ditugaskan', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' };
    case 'PROSES':
      return { label: 'Sedang Diproses', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' };
    case 'MENUNGGU_DOKUMEN':
      return { label: 'Perlu Revisi Berkas', bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' };
    case 'MENUNGGU_VERIFIKASI_SEKRETARIS':
      return { label: 'Verifikasi Sekretariat', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' };
    case 'SELESAI':
      return { label: 'Selesai', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' };
    case 'DITOLAK':
      return { label: 'Ditolak', bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' };
    default:
      return { label: status || '-', bg: 'var(--bg-subtle)', color: 'var(--txt-secondary)', border: 'var(--border-strong)' };
  }
}

export default async function AdminCaseDetailPage({ params }) {
  const { error } = await requireRole(LEADERSHIP_ROLES);
  if (error) redirect('/unauthorized');

  const { id } = await params;
  const caseData = await prisma.case.findUnique({
    where: { id },
    include: {
      client: { select: { id: true, name: true, email: true, phone: true } },
      consultant: { select: { id: true, type: true, user: { select: { id: true, name: true } } } },
      caseAdvocates: {
        include: {
          consultant: {
            select: { id: true, type: true, division: true, user: { select: { id: true, name: true } } },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
      paralegal: { select: { id: true, name: true, email: true } },
      practitioner: { select: { id: true, name: true, nim: true, selectionStatus: true } },
      casePractitioners: {
        include: {
          practitioner: { select: { id: true, name: true, nim: true, selectionStatus: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      documents: {
        include: { uploader: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      hearings: {
        orderBy: { date: 'asc' },
      },
    },
  });

  if (!caseData) redirect('/unauthorized');
  const consultants = await getConsultants();
  const paralegals = await getParalegals();
  const badge = getStatusBadge(caseData.status);

  const advocateNames =
    (caseData.caseAdvocates || []).length > 0
      ? caseData.caseAdvocates.map((ca) => ca.consultant?.user?.name || '-').join(', ')
      : caseData.consultant
      ? caseData.consultant.user.name
      : 'Belum ditugaskan';
  const hasAdvocate = Boolean(caseData.consultant || (caseData.caseAdvocates || []).length > 0);

  const serializedDocs = caseData.documents.map((doc) => ({
    ...doc,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
  }));

  const serializedHearings = (caseData.hearings || []).map((h) => ({
    ...h,
    date: h.date instanceof Date ? h.date.toISOString() : h.date,
  }));

  const serializedCaseData = {
    ...caseData,
    createdAt: caseData.createdAt instanceof Date ? caseData.createdAt.toISOString() : caseData.createdAt,
    updatedAt: caseData.updatedAt instanceof Date ? caseData.updatedAt.toISOString() : caseData.updatedAt,
    archivedAt: caseData.archivedAt instanceof Date ? caseData.archivedAt.toISOString() : caseData.archivedAt,
    closingSubmittedAt:
      caseData.closingSubmittedAt instanceof Date ? caseData.closingSubmittedAt.toISOString() : caseData.closingSubmittedAt,
    closingApprovedAt:
      caseData.closingApprovedAt instanceof Date ? caseData.closingApprovedAt.toISOString() : caseData.closingApprovedAt,
    sprinSubmittedAt:
      caseData.sprinSubmittedAt instanceof Date ? caseData.sprinSubmittedAt.toISOString() : caseData.sprinSubmittedAt,
    sprinApprovedAt:
      caseData.sprinApprovedAt instanceof Date ? caseData.sprinApprovedAt.toISOString() : caseData.sprinApprovedAt,
    sprinFinalAt:
      caseData.sprinFinalAt instanceof Date ? caseData.sprinFinalAt.toISOString() : caseData.sprinFinalAt,
    documents: serializedDocs,
    hearings: serializedHearings,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Kepala', href: '/admin/dashboard' },
          { label: 'Manajemen Perkara', href: '/admin/kasus' },
          { label: caseData.code },
        ]}
        backHref="/admin/kasus"
        backLabel="Kembali ke Manajemen Perkara"
      />

      {/* Unified Compact Header Card */}
      <div className="ui-card ui-card-accent-forest" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ flex: '1 1 420px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <span className="cust-case-code" style={{ fontSize: 'var(--fs-sm)' }}>
                {caseData.code}
              </span>
              <span
                style={{
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 600,
                  padding: '3px 10px',
                  borderRadius: 6,
                  background: badge.bg,
                  color: badge.color,
                  border: `1px solid ${badge.border}`,
                }}
              >
                {badge.label}
              </span>
              {caseData.sprinNumber && (
                <span
                  style={{
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 600,
                    padding: '3px 10px',
                    borderRadius: 6,
                    background: 'var(--bg-subtle)',
                    color: 'var(--txt-secondary)',
                    border: '1px solid var(--card-border)',
                  }}
                >
                  SPRIN: {caseData.sprinNumber}
                </span>
              )}
            </div>

            <h1 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, margin: '0 0 6px', color: 'var(--txt-primary)', lineHeight: 1.35 }}>
              {caseData.title}
            </h1>

            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
              Pemohon: <strong style={{ color: 'var(--txt-primary)' }}>{caseData.client?.name || '-'}</strong>
              {caseData.client?.email ? ` · ${caseData.client.email}` : ''}
              {caseData.client?.phone ? ` · ${caseData.client.phone}` : ''}
            </div>
          </div>

          {caseData.isArchived && (
            <a
              href={`/api/cases/${caseData.id}/dossier/download`}
              className="btn-primary"
              style={{ flexShrink: 0 }}
            >
              <FolderArchive size={15} /> Unduh Dossier (ZIP)
            </a>
          )}
        </div>
      </div>

      {/* HERO SPOTLIGHT (FULL-WIDTH): Tugas Pokok Kepala LKBH (Langkah 1, 2, 3) */}
      <AdminCaseActions caseData={serializedCaseData} consultants={consultants} paralegals={paralegals} />

      {/* SUPPORTING INFO: Tabbed Berkas & Dokumen | Kronologi & Info | Supervisi Petugas */}
      <AdminCaseTabsClient
        caseData={{
          serviceType: caseData.serviceType,
          isProBono: caseData.isProBono,
          caseCategory: caseData.caseCategory,
          lawField: caseData.lawField,
          litigationStage: caseData.litigationStage,
          description: caseData.description,
          rejectionReason: caseData.rejectionReason,
          consultationNotes: caseData.consultationNotes,
        }}
        documents={serializedDocs}
        hearings={serializedHearings}
        advocateNames={advocateNames}
        hasAdvocate={hasAdvocate}
      />
    </div>
  );
}
