import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES, OVERSIGHT_ROLES, SYSTEM_ADMIN_ROLES } from '../../../lib/roles';

export async function GET() {
  const { user, error } = await requireRole([
    'CUSTOMER',
    'SEKRETARIS',
    ...SYSTEM_ADMIN_ROLES,
    ...LEADERSHIP_ROLES,
    ...OVERSIGHT_ROLES,
  ]);
  if (error) return error;

  const where = user.role === 'CUSTOMER' ? { clientId: user.id } : {};
  const ratings = await prisma.clientRating.findMany({
    where,
    include: {
      case: { select: { id: true, code: true, title: true, status: true } },
      client: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const avg =
    ratings.length > 0
      ? Number((ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(2))
      : 0;

  return Response.json({ ratings, average: avg, total: ratings.length });
}

export async function POST(request) {
  const { user, error } = await requireRole(['CUSTOMER']);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const caseId = String(body.caseId || '').trim();
  const rating = Number(body.rating);
  const comment = String(body.comment || '').trim();

  if (!caseId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return Response.json(
      { error: 'Pilih perkara dan berikan nilai rating antara 1 hingga 5 bintang.' },
      { status: 400 }
    );
  }

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    select: { id: true, clientId: true },
  });
  if (!caseRecord || caseRecord.clientId !== user.id) {
    return Response.json({ error: 'Perkara tidak ditemukan atau bukan milik Anda.' }, { status: 403 });
  }

  const saved = await prisma.clientRating.upsert({
    where: { caseId },
    create: {
      caseId,
      clientId: user.id,
      rating,
      comment: comment || null,
    },
    update: {
      rating,
      comment: comment || null,
    },
    include: {
      case: { select: { id: true, code: true, title: true, status: true } },
    },
  });

  // Kirim notifikasi ke Super Admin saat rating kepuasan klien masuk
  const superAdmins = await prisma.user.findMany({
    where: { role: 'SUPER_ADMIN', isActive: true },
    select: { id: true },
  });
  if (superAdmins.length > 0) {
    await prisma.notification.createMany({
      data: superAdmins.map((sa) => ({
        userId: sa.id,
        title: `Rating Kepuasan Baru [${saved.case?.code || caseId}]`,
        body: `${user.name} memberikan rating ${rating}/5 bintang.${comment ? ` Komentar: "${comment.slice(0, 120)}"` : ''}`,
      })),
    });
  }

  return Response.json({ rating: saved }, { status: 201 });
}
