import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import { getLatestAnonymizedDocs } from '../../../lib/dossierHelper';
import LppmClient from './LppmClient';

export const dynamic = 'force-dynamic';

function isKtpOrSktm(fileName = '') {
  return /(ktp|sktm|surat[\s_]*keterangan[\s_]*tidak[\s_]*mampu)/i.test(String(fileName));
}

function resolveCategoryLabel(c) {
  const cat =
    c?.caseCategory ||
    c?.consultant?.division ||
    (c?.serviceType && c.serviceType !== 'KONSULTASI_HUKUM' ? 'LITIGASI' : 'NON_LITIGASI');
  return cat === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi';
}

export default async function LppmPage() {
  const { user } = await requireRole([
    'DIVISI_KLINIK_HUKUM',
    'SEKRETARIS',
    'PENGAWAS',
    'PEMBINA',
    ...LEADERSHIP_ROLES,
  ]);

  const [reports, finishedCases] = await Promise.all([
    prisma.clinicLppmReport.findMany({
      include: {
        case: {
          select: {
            id: true,
            code: true,
            title: true,
            dossierNumber: true,
            caseCategory: true,
            isArchived: true,
            serviceType: true,
            consultant: { select: { division: true } },
            documents: {
              where: { isAnonymized: true },
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.case.findMany({
      where: { status: { in: ['MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'] } },
      include: {
        client: { select: { id: true, name: true, email: true } },
        consultant: { select: { division: true } },
        documents: { orderBy: { createdAt: 'desc' } },
        clinicLppmReport: true,
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    }),
  ]);

  const serializedCases = finishedCases.map((c) => {
    const rawDocuments = (c.documents || [])
      .filter((d) => !d.isAnonymized && !isKtpOrSktm(d.fileName))
      .map((d) => ({
        id: d.id,
        fileName: d.fileName,
        fileUrl: d.fileUrl,
        fileType: d.fileType,
        createdAt: d.createdAt.toISOString(),
      }));
    const anonymizedDocuments = getLatestAnonymizedDocs(c.documents || []).map((d) => ({
      id: d.id,
      fileName: d.fileName,
      fileUrl: d.fileUrl,
      fileType: d.fileType,
      createdAt: d.createdAt.toISOString(),
    }));

    return {
      id: c.id,
      code: c.code,
      title: c.title,
      client: c.client || null,
      dossierNumber: c.dossierNumber,
      isArchived: c.isArchived,
      categoryLabel: resolveCategoryLabel(c),
      rawDocuments,
      anonymizedDocuments,
      report: c.clinicLppmReport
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
    };
  });

  const serializedReports = reports.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    syncedAt: r.syncedAt ? r.syncedAt.toISOString() : null,
    reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
    case: r.case
      ? {
          ...r.case,
          categoryLabel: resolveCategoryLabel(r.case),
          documents: getLatestAnonymizedDocs(r.case.documents || []).map((d) => ({
            ...d,
            createdAt: d.createdAt.toISOString(),
          })),
        }
      : null,
  }));

  const canWrite = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', ...LEADERSHIP_ROLES].includes(user.role);

  return (
    <LppmClient
      initialReports={serializedReports}
      finishedCases={serializedCases}
      canWrite={canWrite}
    />
  );
}
