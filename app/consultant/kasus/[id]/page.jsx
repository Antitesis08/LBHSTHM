import { redirect } from 'next/navigation';
import { getSessionUser, requireRole } from '../../../../lib/auth';
import { prisma } from '../../../../lib/prisma';
import { ADVOCATE_ROLES } from '../../../../lib/roles';
import { getCaseAdvocateList, getCasePractitionerList, isAdvocateAssignedToCase } from '../../../../lib/caseAssignments';
import FileActionButtons from '../../../../src/components/FileActionButtons';
import SafePdfIframe from '../../../../src/components/SafePdfIframe';
import PageBreadcrumbs from '../../../../src/components/PageBreadcrumbs';
import CaseDetailClient from './CaseDetailClient';

export default async function ConsultantCaseDetailPage({ params }) {
  // Defense in depth: check role even though middleware already checked
  const { user, error } = await requireRole(ADVOCATE_ROLES);
  if (error) redirect('/unauthorized');

  const { id } = await params;

  // Fetch consultant profile for this user
  const consultantProfile = await prisma.consultantProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  if (!consultantProfile) redirect('/unauthorized');

  // Fetch case data
  const caseData = await prisma.case.findUnique({
    where: { id },
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
      caseAdvocates: {
        include: {
          consultant: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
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

  // Case not found
  if (!caseData) redirect('/unauthorized');

  // Ownership check: consultant (primary or team member) can only access formally assigned cases
  const isAssignedAdvocate =
    isAdvocateAssignedToCase(caseData, user.id) || caseData.consultantId === consultantProfile.id;
  if (
    !isAssignedAdvocate ||
    !['DITUGASKAN', 'PROSES', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'].includes(caseData.status)
  ) {
    redirect('/unauthorized');
  }

  const advocateList = getCaseAdvocateList(caseData);
  const practitionerList = getCasePractitionerList(caseData);

  // Serialize for client component
  const serializedCase = {
    ...caseData,
    createdAt: caseData.createdAt.toISOString(),
    updatedAt: caseData.updatedAt.toISOString(),
    closingSubmittedAt: caseData.closingSubmittedAt ? caseData.closingSubmittedAt.toISOString() : null,
    closingApprovedAt: caseData.closingApprovedAt ? caseData.closingApprovedAt.toISOString() : null,
    advocates: advocateList,
    practitioners: practitionerList,
    consultant: caseData.consultant
      ? {
          name: advocateList.map((a) => a.name).join(', ') || caseData.consultant.user.name,
          type: caseData.consultant.type,
          division: caseData.consultant.division,
        }
      : advocateList[0]
      ? {
          name: advocateList.map((a) => a.name).join(', '),
          type: advocateList[0].type,
          division: advocateList[0].division,
        }
      : null,
    documents: caseData.documents.map((doc) => ({
      ...doc,
      createdAt: doc.createdAt.toISOString(),
    })),
    hearings: (caseData.hearings || []).map((h) => ({
      ...h,
      date: h.date.toISOString(),
      createdAt: h.createdAt.toISOString(),
    })),
  };

  const suratTugasUrl = caseData.powerOfAttorneyUrl
    ? caseData.powerOfAttorneyUrl.startsWith('/') || caseData.powerOfAttorneyUrl.startsWith('http')
      ? caseData.powerOfAttorneyUrl
      : `/${caseData.powerOfAttorneyUrl}`
    : '';

  return (
    <div>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '16px 20px 0' }}>
        <PageBreadcrumbs
          items={[
            { label: 'Dashboard Petugas', href: '/consultant/dashboard' },
            { label: 'Kasus Ditugaskan', href: '/consultant/kasus' },
            { label: caseData.code },
          ]}
          backHref="/consultant/kasus"
          backLabel="Kembali ke Daftar Kasus"
        />
        {practitionerList.length > 0 && (
          <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: '#f0fdfa', border: '1px solid #99f6e4', fontSize: 'var(--fs-sm)', color: 'var(--txt-brand)', fontWeight: 600 }}>
            Mahasiswa Praktikan Klinik Hukum yang Ditempatkan ({practitionerList.length}):{' '}
            <strong>{practitionerList.map((p) => p.name).join(', ')}</strong> — ditugaskan oleh Divisi Klinik Hukum.
          </div>
        )}
      </div>
      {suratTugasUrl && (
        <div
          style={{
            maxWidth: 1100,
            margin: '0 auto 20px',
            background: 'var(--status-success-bg)',
            border: '1.5px solid var(--status-success-border)',
            borderRadius: 12,
            padding: 18,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 'var(--fs-2xs)', fontWeight: 800, color: 'var(--txt-success)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Acuan Resmi Penugasan
              </div>
              <div style={{ fontSize: 'var(--fs-md)', fontWeight: 800, color: 'var(--txt-primary)', marginTop: 2 }}>
                Surat Perintah
              </div>
            </div>
            <FileActionButtons
              fileUrl={suratTugasUrl}
              fileName={`Surat_Perintah_${caseData.sprinNumber || caseData.code}.pdf`}
              previewLabel="Preview Layar Penuh"
              downloadLabel="Unduh PDF"
              variant="green"
            />
          </div>
          <SafePdfIframe
            src={suratTugasUrl}
            title="Preview PDF Surat Perintah"
            style={{ width: '100%', height: 340, border: '1px solid var(--status-success-border)', borderRadius: 8 }}
          />
        </div>
      )}
      <CaseDetailClient caseData={serializedCase} user={user} role="CONSULTANT" />
    </div>
  );
}
