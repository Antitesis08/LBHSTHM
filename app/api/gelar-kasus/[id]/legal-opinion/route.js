import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { saveFileBuffer, validateFileSize } from '../../../../../lib/storage';

/**
 * POST /api/gelar-kasus/:id/legal-opinion
 * Tahap 1 (SEKRETARIS): Mengunggah Draf PDF Legal Opinion hasil gelar kasus -> dikirim ke Kepala LKBH
 *   untuk dimintakan tanda tangan Ketua STHM / Pembina STHM secara offline.
 * Tahap 2 (KEPALA_LKBH): Mengunggah PDF Legal Opinion yang sudah ditandatangani Ketua STHM secara offline
 *   -> siap disebarkan ke seluruh pengguna LKBH dan menyelesaikan Gelar Kasus.
 * RBAC: SEKRETARIS | KEPALA_LKBH
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['SEKRETARIS', 'KEPALA_LKBH']);
  if (error) return error;

  const { id } = await params;
  const hearing = await prisma.caseHearing.findUnique({
    where: { id },
    include: { case: { select: { id: true, code: true, title: true } } },
  });

  if (!hearing || !hearing.stage?.startsWith('GELAR_KASUS')) {
    return Response.json({ error: 'Jadwal gelar kasus tidak ditemukan.' }, { status: 404 });
  }

  if (hearing.stage === 'GELAR_KASUS_SELESAI') {
    return Response.json(
      { error: 'Gelar Kasus ini sudah selesai dan Legal Opinion telah disebarkan.' },
      { status: 400 }
    );
  }

  const formData = await request.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string') {
    return Response.json({ error: 'File PDF Legal Opinion wajib diunggah.' }, { status: 400 });
  }

  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    return Response.json(
      { error: 'File Legal Opinion harus berformat PDF (.pdf) agar dapat dipreview dan diunduh.' },
      { status: 400 }
    );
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

  const isKepalaUpload = user.role === 'KEPALA_LKBH';

  // Simpan juga ke tabel Document perkara
  await prisma.document.create({
    data: {
      caseId: hearing.caseId,
      uploaderId: user.id,
      fileUrl: savedPath,
      fileName: isKepalaUpload
        ? `[Legal Opinion Ketua STHM] ${file.name}`
        : `[Draf Legal Opinion] ${file.name}`,
      fileType: 'application/pdf',
      source: 'EXTERNAL_OFFICIAL',
      isGenerated: false,
    },
  });

  const nextStage = isKepalaUpload ? 'GELAR_KASUS_LO_SIGNED' : 'GELAR_KASUS_LO_SENT';

  const updated = await prisma.caseHearing.update({
    where: { id },
    data: {
      stage: nextStage,
      documentName: `${file.name}||${savedPath}`,
    },
  });

  if (!isKepalaUpload) {
    // Kirim notifikasi ke Kepala LKBH untuk unduh/cetak & minta tanda tangan Ketua STHM secara offline
    const kepalaUsers = await prisma.user.findMany({
      where: { role: 'KEPALA_LKBH', isActive: true },
      select: { id: true },
    });

    if (kepalaUsers.length > 0) {
      await prisma.notification.createMany({
        data: kepalaUsers.map((k) => ({
          userId: k.id,
          title: `Draf Legal Opinion Gelar Kasus Masuk [${hearing.case.code}]`,
          body: `${user.name} (Sekretaris) telah mengunggah Draf Legal Opinion "${file.name}". Silakan unduh/cetak untuk meminta tanda tangan Ketua STHM / Pembina STHM secara offline, lalu unggah versi bertanda tangan untuk disebarkan ke seluruh pengguna LKBH.`,
        })),
      });
    }

    return Response.json(
      {
        message: 'Draf Legal Opinion berhasil dikirim ke Kepala LKBH untuk dimintakan tanda tangan Ketua STHM secara offline.',
        hearing: updated,
        fileUrl: savedPath,
        fileName: file.name,
      },
      { status: 201 }
    );
  }

  return Response.json(
    {
      message:
        'PDF Legal Opinion bertanda tangan Ketua STHM berhasil diunggah. Silakan sebarkan ke seluruh pengguna LKBH untuk menyelesaikan Gelar Kasus.',
      hearing: updated,
      fileUrl: savedPath,
      fileName: file.name,
    },
    { status: 201 }
  );
}
