import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { saveFileBuffer, validateFileSize } from '../../../../../lib/storage';

/**
 * POST /api/gelar-kasus/:id/legal-opinion
 * Sekretaris mengunggah file PDF Legal Opinion hasil gelar kasus (sudah ditandatangani Ketua STHM secara offline)
 * lalu mengirimkannya ke Kepala LKBH untuk preview & penyelesaian gelar kasus.
 * RBAC: khusus SEKRETARIS
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['SEKRETARIS']);
  if (error) return error;

  const { id } = await params;
  const hearing = await prisma.caseHearing.findUnique({
    where: { id },
    include: { case: { select: { id: true, code: true, title: true } } },
  });

  if (!hearing || !hearing.stage?.startsWith('GELAR_KASUS')) {
    return Response.json({ error: 'Jadwal gelar kasus tidak ditemukan.' }, { status: 404 });
  }

  const formData = await request.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string') {
    return Response.json({ error: 'File PDF Legal Opinion wajib diunggah.' }, { status: 400 });
  }

  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    return Response.json({ error: 'File Legal Opinion harus berformat PDF agar dapat dipreview oleh Kepala LKBH.' }, { status: 400 });
  }
  const sizeErr = validateFileSize(file, { kind: 'document' });
  if (sizeErr) {
    return Response.json({ error: sizeErr }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replace(/\s+/g, '_');
  const fileKey = `cases/${hearing.caseId}/legal-opinion/${Date.now()}-${safeName}`;

  const savedPath = await saveFileBuffer({
    bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
    key: fileKey,
    body: buffer,
    contentType: 'application/pdf',
  });

  // Simpan juga ke tabel Document perkara
  await prisma.document.create({
    data: {
      caseId: hearing.caseId,
      uploaderId: user.id,
      fileUrl: savedPath,
      fileName: file.name,
      fileType: 'application/pdf',
      source: 'EXTERNAL_OFFICIAL',
      isGenerated: false,
    },
  });

  // Perbarui jadwal gelar kasus: simpan nama & URL PDF di documentName, ubah stage ke GELAR_KASUS_LO_SENT
  const updated = await prisma.caseHearing.update({
    where: { id },
    data: {
      stage: 'GELAR_KASUS_LO_SENT',
      documentName: `${file.name}||${savedPath}`,
    },
  });

  // Kirim notifikasi ke Kepala LKBH untuk preview & penyelesaian gelar kasus
  const kepalaUsers = await prisma.user.findMany({
    where: { role: 'KEPALA_LKBH', isActive: true },
    select: { id: true },
  });

  if (kepalaUsers.length > 0) {
    await prisma.notification.createMany({
      data: kepalaUsers.map((k) => ({
        userId: k.id,
        title: `Legal Opinion Gelar Kasus Masuk [${hearing.case.code}]`,
        body: `${user.name} (Sekretaris) telah mengunggah PDF Legal Opinion "${file.name}" yang telah ditandatangani Ketua STHM. Silakan preview & selesaikan Gelar Kasus.`,
      })),
    });
  }

  return Response.json({
    message: 'PDF Legal Opinion berhasil dikirim ke Kepala LKBH.',
    hearing: updated,
    fileUrl: savedPath,
    fileName: file.name,
  }, { status: 201 });
}
