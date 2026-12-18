import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { saveFileBuffer, validateFileSize } from '../../../../../lib/storage';
import { notifyPengawas } from '../../../../../lib/pengawasNotify';

/**
 * POST /api/cases/:id/surat-tugas
 * Sekretaris mengunggah PDF Surat Perintah / Surat Kuasa yang sudah ditandatangani Ketua STHM secara offline,
 * lalu mengirimkannya ke Kepala LKBH agar akses penugasan terbuka.
 * RBAC: khusus SEKRETARIS
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['SEKRETARIS']);
  if (error) return error;

  const { id: caseId } = await params;

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    select: { id: true, code: true, title: true, sprinNumber: true },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  const formData = await request.formData();
  const file = formData.get('file');
  const docKind = String(formData.get('docKind') || 'SPRIN').toUpperCase();
  const isLegalOpinion = docKind === 'LEGAL_OPINION';

  // Strict per-case workflow guard: untuk Surat Perintah (SPRIN), Gelar Kasus pada perkara ini wajib sudah SELESAI
  if (!isLegalOpinion) {
    const completedGelar = await prisma.caseHearing.findFirst({
      where: { caseId, stage: 'GELAR_KASUS_SELESAI' },
      select: { id: true },
    });
    if (!completedGelar) {
      return Response.json(
        {
          error:
            'Tahapan terkunci khusus untuk perkara ini: Rapat Gelar Kasus belum diselesaikan oleh Kepala LKBH STHM. Selesaikan Gelar Kasus terlebih dahulu sebelum mengunggah Surat Perintah (SPRIN).',
        },
        { status: 400 }
      );
    }
  }

  if (!file || typeof file === 'string') {
    return Response.json(
      { error: isLegalOpinion ? 'File PDF Legal Opinion wajib diunggah.' : 'File PDF Surat Perintah / Surat Kuasa wajib diunggah.' },
      { status: 400 }
    );
  }

  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    return Response.json(
      { error: 'File harus berformat PDF (.pdf) agar dapat dipreview oleh Sekretaris, Kepala LKBH, dan pihak terkait.' },
      { status: 400 }
    );
  }
  const sizeErr = validateFileSize(file, { kind: 'document' });
  if (sizeErr) {
    return Response.json({ error: sizeErr }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replace(/\s+/g, '_');
  const folder = isLegalOpinion ? 'legal-opinion' : 'surat-tugas';
  const fileKey = `cases/${caseId}/${folder}/${Date.now()}-${safeName}`;

  const savedPath = await saveFileBuffer({
    bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
    key: fileKey,
    body: buffer,
    contentType: 'application/pdf',
  });

  if (isLegalOpinion) {
    const doc = await prisma.document.create({
      data: {
        caseId,
        uploaderId: user.id,
        fileUrl: savedPath,
        fileName: `[Legal Opinion Ketua STHM] ${file.name}`,
        fileType: 'application/pdf',
        source: 'EXTERNAL_OFFICIAL',
        isGenerated: false,
      },
      select: { id: true, fileName: true, fileUrl: true, createdAt: true },
    });

    const kepalaUsers = await prisma.user.findMany({
      where: { role: 'KEPALA_LKBH', isActive: true },
      select: { id: true },
    });

    if (kepalaUsers.length > 0) {
      await prisma.notification.createMany({
        data: kepalaUsers.map((k) => ({
          userId: k.id,
          title: `Legal Opinion Bertanda Tangan Masuk [${caseRecord.code}]`,
          body: `${user.name} (Sekretaris) telah mengunggah PDF Legal Opinion "${file.name}" yang sudah ditandatangani Ketua STHM untuk perkara "${caseRecord.title}".`,
        })),
      });
    }

    await notifyPengawas({
      title: `[SOP-03] Legal Opinion Ketua STHM Diunggah [${caseRecord.code}]`,
      body: `Sekretaris mengunggah PDF Legal Opinion (${file.name}) bertanda tangan Ketua STHM untuk perkara "${caseRecord.title}".`,
    });

    return Response.json(
      {
        message: 'PDF Legal Opinion bertanda tangan Ketua STHM berhasil dikirim ke Kepala LKBH.',
        document: { ...doc, createdAt: doc.createdAt.toISOString() },
      },
      { status: 201 }
    );
  }

  const updatedCase = await prisma.case.update({
    where: { id: caseId },
    data: {
      powerOfAttorneyUrl: savedPath,
    },
    select: {
      id: true,
      code: true,
      title: true,
      sprinNumber: true,
      powerOfAttorneyUrl: true,
    },
  });

  // Simpan juga ke daftar dokumen perkara
  await prisma.document.create({
    data: {
      caseId,
      uploaderId: user.id,
      fileUrl: savedPath,
      fileName: `[SPRIN/Kuasa] ${file.name}`,
      fileType: 'application/pdf',
      source: 'EXTERNAL_OFFICIAL',
      isGenerated: false,
    },
  });

  // Notifikasi ke Kepala LKBH bahwa Surat Perintah / Surat Kuasa PDF sudah masuk & akses penugasan terbuka
  const kepalaUsers = await prisma.user.findMany({
    where: { role: 'KEPALA_LKBH', isActive: true },
    select: { id: true },
  });

  if (kepalaUsers.length > 0) {
    await prisma.notification.createMany({
      data: kepalaUsers.map((k) => ({
        userId: k.id,
        title: `Surat Perintah (SPRIN) / Kuasa Masuk [${caseRecord.code}]`,
        body: `${user.name} (Sekretaris) telah mengirim PDF Surat Perintah (SPRIN) "${file.name}" bertanda tangan Ketua STHM. Akses penugasan perkara "${caseRecord.title}" kini terbuka.`,
      })),
    });
  }

  await notifyPengawas({
    title: `[SOP-03] Surat Perintah (SPRIN) Diunggah [${caseRecord.code}]`,
    body: `Sekretaris mengunggah PDF Surat Perintah (SPRIN) (${file.name}) bertanda tangan Ketua STHM untuk perkara "${caseRecord.title}".`,
  });

  return Response.json({
    message: 'PDF Surat Perintah / Surat Kuasa berhasil dikirim ke Kepala LKBH.',
    case: updatedCase,
  }, { status: 201 });
}
