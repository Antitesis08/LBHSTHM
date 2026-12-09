import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../lib/roles';

const ALLOWED_ROLES = ['DIVISI_KLINIK_HUKUM', 'PARALEGAL', 'CONSULTANT', 'SEKRETARIS', ...LEADERSHIP_ROLES];
const EVALUATOR_ROLES = ['DIVISI_KLINIK_HUKUM', 'CONSULTANT', ...LEADERSHIP_ROLES];

export async function GET() {
  const { error } = await requireRole(ALLOWED_ROLES);
  if (error) return error;

  const drafts = await prisma.clinicDraft.findMany({
    include: {
      case: { select: { id: true, code: true, title: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return Response.json({ drafts });
}

export async function POST(request) {
  const { user, error } = await requireRole(ALLOWED_ROLES);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const title = String(body.title || '').trim();
  const content = String(body.content || '').trim();
  const draftType = String(body.draftType || 'LEGAL_OPINION').toUpperCase();

  if (!title || content.length < 15) {
    return Response.json(
      { error: 'Judul draf dan isi/ringkasan draf (minimal 15 karakter) wajib diisi.' },
      { status: 400 }
    );
  }

  const draft = await prisma.clinicDraft.create({
    data: {
      caseId: body.caseId || null,
      authorId: user.id,
      authorName: user.name,
      draftType,
      title,
      content,
      status: 'MENUNGGU_EVALUASI',
    },
    include: {
      case: { select: { id: true, code: true, title: true } },
    },
  });

  return Response.json({ draft }, { status: 201 });
}

export async function PATCH(request) {
  const { user, error } = await requireRole(EVALUATOR_ROLES);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const { id, status, evaluationNotes } = body;
  if (!id || !status) {
    return Response.json({ error: 'ID draf dan status evaluasi wajib diisi.' }, { status: 400 });
  }

  const draft = await prisma.clinicDraft.update({
    where: { id },
    data: {
      status,
      evaluatorName: user.name,
      evaluationNotes: String(evaluationNotes || '').trim() || null,
    },
    include: {
      case: { select: { id: true, code: true, title: true } },
    },
  });

  return Response.json({ draft });
}
