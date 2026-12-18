import { redirect } from 'next/navigation';
import { prisma } from '../../lib/prisma';
import { requireRole } from '../../lib/auth';
import { getLatestAnonymizedDocs } from '../../lib/dossierHelper';
import ArsipDossierClient from './ArsipDossierClient';

const ARSIP_DOSSIER_ROLES = ['SEKRETARIS', 'KEPALA_LKBH', 'PENGAWAS', 'PEMBINA', 'PENASIHAT'];

export const metadata = {
  title: 'Arsip Dossier Perkara | LKBH STHM',
  description: 'Daftar dossier perkara selesai yang tersimpan di database LKBH STHM beserta fitur pratinjau dan unduh.',
};

export default async function ArsipDossierPage() {
  const { error } = await requireRole(ARSIP_DOSSIER_ROLES);
  if (error) redirect('/unauthorized');

  const archivedCases = await prisma.case.findMany({
    where: { isArchived: true },
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: {
        select: {
          division: true,
          user: { select: { name: true } },
        },
      },
      documents: {
        orderBy: { createdAt: 'desc' },
      },
      clinicLppmReport: true,
    },
    orderBy: [{ archivedAt: 'desc' }, { updatedAt: 'desc' }],
  });

  const dossiers = archivedCases.map((c) => {
    const category =
      c.caseCategory ||
      c.consultant?.division ||
      (c.serviceType && c.serviceType !== 'KONSULTASI_HUKUM' ? 'LITIGASI' : 'NON_LITIGASI');
    const categoryLabel = category === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi';

    const rawAnon = getLatestAnonymizedDocs(c.documents || []);
    const fallbackDocs = (c.documents || []).filter(
      (d) => !/(ktp|sktm|surat[\s_]*keterangan[\s_]*tidak[\s_]*mampu)/i.test(d.fileName || '')
    );
    const dossierDocs = (rawAnon.length > 0 ? rawAnon : fallbackDocs).map((d) => ({
      id: d.id,
      fileName: d.fileName,
      fileUrl: d.fileUrl,
      fileType: d.fileType,
      isAnonymized: d.isAnonymized,
      createdAt: d.createdAt.toISOString(),
    }));

    return {
      id: c.id,
      code: c.code,
      title: c.title,
      lawField: c.lawField || '-',
      category,
      categoryLabel,
      dossierNumber: c.dossierNumber || '-',
      archivedAt: c.archivedAt ? c.archivedAt.toISOString() : null,
      updatedAt: c.updatedAt.toISOString(),
      clientName: c.client?.name || '-',
      consultantName: c.consultant?.user?.name || '-',
      closingNotes: c.closingNotes || '',
      anonymizedCode: c.clinicLppmReport?.anonymizedCode || '-',
      policyBriefTitle: c.clinicLppmReport?.policyBriefTitle || '',
      researchSummary: c.clinicLppmReport?.researchSummary || '',
      policyBriefDraft: c.clinicLppmReport?.policyBriefDraft || '',
      syncStatus: c.clinicLppmReport?.syncStatus || '',
      documents: dossierDocs,
    };
  });

  return <ArsipDossierClient dossiers={dossiers} />;
}
