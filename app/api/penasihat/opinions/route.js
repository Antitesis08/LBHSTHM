import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { saveFileBuffer } from '../../../../lib/storage';
import { validateSafeText } from '../../../../lib/inputSanitizer';

/**
 * GET /api/penasihat/opinions
 * Daftar Legal Opinion / Saran Pendapat Hukum dari Penasihat LKBH kepada Ketua/Kepala LKBH
 * RBAC: PENASIHAT (miliknya sendiri) atau KEPALA_LKBH (semua yang dikirim ke Kepala LKBH)
 */
export async function GET() {
  const { user, error } = await requireRole(['PENASIHAT', 'KEPALA_LKBH']);
  if (error) return error;

  const where =
    user.role === 'PENASIHAT'
      ? { senderId: user.id, sentToKepala: true }
      : { sentToKepala: true, sender: { role: 'PENASIHAT' } };

  const opinions = await prisma.auditReport.findMany({
    where,
    include: { sender: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return Response.json({ opinions });
}

/**
 * POST /api/penasihat/opinions
 * Penasihat mengunggah dokumen PDF berisi Legal Opinion / Saran Pendapat Hukum ke Ketua/Kepala LKBH
 * RBAC: khusus PENASIHAT
 */
export async function POST(request) {
  const { user, error } = await requireRole(['PENASIHAT']);
  if (error) return error;

  const formData = await request.formData();
  const title = (formData.get('title') || '').toString().trim();
  const notes = (formData.get('notes') || '').toString().trim();
  const file = formData.get('file');

  const titleErr = validateSafeText(title, { label: 'Judul Legal Opinion', minLength: 5 });
  if (titleErr) {
    return Response.json({ error: titleErr }, { status: 400 });
  }
  const notesErr = validateSafeText(notes, { label: 'Catatan saran pendapat hukum', minLength: 10, required: false });
  if (notesErr) {
    return Response.json({ error: notesErr }, { status: 400 });
  }
  if (!file || typeof file === 'string') {
    return Response.json({ error: 'Dokumen PDF Legal Opinion wajib diunggah.' }, { status: 400 });
  }
  const isPdf = file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    return Response.json(
      { error: 'Ketentuan sistem: dokumen Legal Opinion wajib berformat PDF (.pdf).' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const fileKey = `penasihat-opinions/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.pdf`;

  const savedPath = await saveFileBuffer({
    bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
    key: fileKey,
    body: buffer,
    contentType: 'application/pdf',
  });

  const opinion = await prisma.auditReport.create({
    data: {
      title,
      notes: notes || null,
      fileUrl: savedPath,
      fileName: file.name,
      fileType: 'application/pdf',
      senderId: user.id,
      sentToPembina: false,
      sentToKepala: true,
    },
    include: { sender: { select: { id: true, name: true, email: true } } },
  });

  const kepalaUsers = await prisma.user.findMany({
    where: { role: 'KEPALA_LKBH', isActive: true },
    select: { id: true },
  });

  if (kepalaUsers.length > 0) {
    await prisma.notification.createMany({
      data: kepalaUsers.map((k) => ({
        userId: k.id,
        title: `Legal Opinion Baru dari Penasihat: ${title}`,
        body: `${user.name} (Penasihat LKBH) mengirimkan saran pendapat hukum / Legal Opinion "${file.name}".`,
      })),
    });
  }

  return Response.json({ opinion }, { status: 201 });
}
