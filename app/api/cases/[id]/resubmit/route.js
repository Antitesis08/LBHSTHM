import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';

/**
 * POST /api/cases/:id/resubmit
 * Klien mengirim ulang permohonan setelah mengunggah berkas revisi / kekurangan.
 * Transisi: MENUNGGU_DOKUMEN -> DIAJUKAN, lalu notifikasi ke SEKRETARIS.
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['CUSTOMER']);
  if (error) return error;

  const { id: caseId } = await params;

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: { documents: { select: { id: true } } },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }
  if (caseRecord.clientId !== user.id) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }
  if (caseRecord.status !== 'MENUNGGU_DOKUMEN') {
    return Response.json(
      { error: 'Kasus ini tidak sedang dalam status menunggu revisi berkas.' },
      { status: 400 }
    );
  }
  if (!caseRecord.documents || caseRecord.documents.length === 0) {
    return Response.json(
      { error: 'Unggah minimal satu berkas revisi (PDF) terlebih dahulu sebelum mengirim ulang.' },
      { status: 400 }
    );
  }

  const updatedCase = await prisma.case.update({
    where: { id: caseId },
    data: {
      status: 'DIAJUKAN',
      rejectionReason: null,
    },
  });

  const sekretarisUsers = await prisma.user.findMany({
    where: { role: 'SEKRETARIS', isActive: true },
    select: { id: true },
  });

  if (sekretarisUsers.length > 0) {
    await prisma.notification.createMany({
      data: sekretarisUsers.map((s) => ({
        userId: s.id,
        title: `Revisi Berkas Dikirim Ulang [${caseRecord.code}]`,
        body: `Klien ${user.name} telah mengirim ulang berkas revisi untuk perkara "${caseRecord.title}". Mohon validasi ulang kelengkapan dokumen.`,
      })),
    });
  }

  return Response.json({
    case: updatedCase,
    message: 'Berkas revisi berhasil dikirim ulang ke Sekretaris LKBH untuk divalidasi.',
  });
}
