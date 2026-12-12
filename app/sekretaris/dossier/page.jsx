import { prisma } from '../../../lib/prisma';
import { getLatestAnonymizedDocs } from '../../../lib/dossierHelper';
import DossierClient from './DossierClient';

export default async function DossierPage() {
  const cases = await prisma.case.findMany({
    where: {
      status: { in: ['MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'] },
      OR: [
        { isArchived: true },
        {
          clinicLppmReport: {
            is: {
              syncStatus: { notIn: ['PERLU_PERBAIKAN', 'REVISION_REQUIRED'] },
            },
          },
        },
      ],
    },
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: { select: { division: true, user: { select: { name: true } } } },
      documents: { orderBy: { createdAt: 'desc' } },
      hearings: true,
      clinicLppmReport: true,
    },
    orderBy: { updatedAt: 'desc' },
  });

  const serializedCases = cases.map((c) => {
    const cat =
      c.caseCategory ||
      c.consultant?.division ||
      (c.serviceType && c.serviceType !== 'KONSULTASI_HUKUM' ? 'LITIGASI' : 'NON_LITIGASI');
    return {
      ...c,
      categoryLabel: cat === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi',
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      archivedAt: c.archivedAt ? c.archivedAt.toISOString() : null,
      isAnonymized: Boolean(c.clinicLppmReport),
      anonymizedCode: c.clinicLppmReport?.anonymizedCode || null,
      lppmReport: c.clinicLppmReport
        ? {
            id: c.clinicLppmReport.id,
            anonymizedCode: c.clinicLppmReport.anonymizedCode,
            caseCategory: c.clinicLppmReport.caseCategory,
            researchSummary: c.clinicLppmReport.researchSummary,
            policyBriefTitle: c.clinicLppmReport.policyBriefTitle,
            policyBriefDraft: c.clinicLppmReport.policyBriefDraft,
            syncStatus: c.clinicLppmReport.syncStatus,
            reviewNotes: c.clinicLppmReport.reviewNotes,
          }
        : null,
      anonymizedDocuments: getLatestAnonymizedDocs(c.documents || []).map((d) => ({
        ...d,
        createdAt: d.createdAt.toISOString(),
      })),
      documents: c.documents
        .filter((d) => !d.isAnonymized)
        .map((d) => ({ ...d, createdAt: d.createdAt.toISOString() })),
      hearings: c.hearings.map((h) => ({
        ...h,
        date: h.date.toISOString(),
      })),
    };
  });

  return <DossierClient cases={serializedCases} />;
}
