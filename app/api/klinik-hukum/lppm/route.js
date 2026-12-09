import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../lib/roles';

const ALLOWED_ROLES = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', 'PARALEGAL', 'PENGAWAS', 'PEMBINA', ...LEADERSHIP_ROLES];
const WRITE_ROLES = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', 'PARALEGAL', ...LEADERSHIP_ROLES];

export async function GET() {
  const { error } = await requireRole(ALLOWED_ROLES);
  if (error) return error;

  const reports = await prisma.clinicLppmReport.findMany({
    include: {
      case: { select: { id: true, code: true, title: true, status: true, dossierNumber: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return Response.json({ reports });
}

export async function POST(request) {
  const { user, error } = await requireRole(WRITE_ROLES);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const caseCategory = String(body.caseCategory || '').trim();
  const researchSummary = String(body.researchSummary || '').trim();
  const policyBriefTitle = String(body.policyBriefTitle || '').trim();
  const policyBriefDraft = String(body.policyBriefDraft || '').trim();

  if (!caseCategory || !researchSummary || !policyBriefTitle || !policyBriefDraft) {
    return Response.json(
      { error: 'Kategori perkara, ringkasan riset anonim, judul policy brief, dan draf policy brief wajib diisi.' },
      { status: 400 }
    );
  }

  const anonymizedCode =
    String(body.anonymizedCode || '').trim() ||
    `ANON-LKBH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const report = await prisma.clinicLppmReport.create({
    data: {
      caseId: body.caseId || null,
      anonymizedCode,
      caseCategory,
      researchSummary,
      policyBriefTitle,
      policyBriefDraft,
      syncStatus: body.syncStatus || 'SIAP_LPPM',
      syncedAt: body.syncStatus === 'TERSINKRON' ? new Date() : null,
      createdById: user.id,
    },
    include: {
      case: { select: { id: true, code: true, title: true, status: true, dossierNumber: true } },
    },
  });

  return Response.json({ report }, { status: 201 });
}

export async function PATCH(request) {
  const { error } = await requireRole(['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', ...LEADERSHIP_ROLES]);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  if (!body.id || !body.syncStatus) {
    return Response.json({ error: 'ID laporan dan status sinkronisasi wajib diisi.' }, { status: 400 });
  }

  const report = await prisma.clinicLppmReport.update({
    where: { id: body.id },
    data: {
      syncStatus: body.syncStatus,
      syncedAt: body.syncStatus === 'TERSINKRON' ? new Date() : null,
    },
    include: {
      case: { select: { id: true, code: true, title: true, status: true, dossierNumber: true } },
    },
  });

  return Response.json({ report });
}
