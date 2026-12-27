import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { saveFileBuffer, validateFileSize } from '../../../../../lib/storage';
import { notifyPengawas } from '../../../../../lib/pengawasNotify';

function sanitizeFileName(rawName = '', fallback = 'SPRIN.pdf') {
  const cleaned = String(rawName || '')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, ' ');
  if (!cleaned) return fallback;
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
}

function isPdfFile(file) {
  if (!file || typeof file === 'string') return false;
  const mime = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  return mime === 'application/pdf' || name.endsWith('.pdf');
}

function serializeCase(record) {
  if (!record) return null;
  return {
    ...record,
    sprinSubmittedAt:
      record.sprinSubmittedAt instanceof Date ? record.sprinSubmittedAt.toISOString() : record.sprinSubmittedAt || null,
    sprinApprovedAt:
      record.sprinApprovedAt instanceof Date ? record.sprinApprovedAt.toISOString() : record.sprinApprovedAt || null,
    sprinFinalAt:
      record.sprinFinalAt instanceof Date ? record.sprinFinalAt.toISOString() : record.sprinFinalAt || null,
    updatedAt: record.updatedAt instanceof Date ? record.updatedAt.toISOString() : record.updatedAt || null,
  };
}

const CASE_SELECT = {
  id: true,
  code: true,
  title: true,
  status: true,
  sprinNumber: true,
  powerOfAttorneyUrl: true,
  sprinStatus: true,
  sprinDraftUrl: true,
  sprinDraftName: true,
  sprinRevisionNotes: true,
  sprinSubmittedAt: true,
  sprinApprovedAt: true,
  sprinFinalAt: true,
  updatedAt: true,
};

/**
 * POST /api/cases/:id/sprin
 * Alur persetujuan & penerbitan Surat Perintah (SPRIN):
 * 1. SUBMIT_DRAFT      (SEKRETARIS)  -> MENUNGGU_ACC_KEPALA
 * 2. REQUEST_REVISION  (KEPALA_LKBH) -> PERLU_REVISI
 * 3. APPROVE_DRAFT     (KEPALA_LKBH) -> MENUNGGU_TTD_STHM
 * 4. UPLOAD_FINAL      (KEPALA_LKBH) -> FINAL_TERBIT (mengisi powerOfAttorneyUrl & membuka Card 2 Penugasan)
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['SEKRETARIS', 'KEPALA_LKBH']);
  if (error) return error;

  const { id: caseId } = await params;

  const existingCase = await prisma.case.findUnique({
    where: { id: caseId },
    select: {
      ...CASE_SELECT,
      hearings: {
        where: { stage: 'GELAR_KASUS_SELESAI' },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!existingCase) {
    return Response.json({ error: 'Perkara tidak ditemukan.' }, { status: 404 });
  }

  const contentType = String(request.headers.get('content-type') || '').toLowerCase();
  let action = '';
  let sprinNumber = '';
  let revisionNotes = '';
  let customFileName = '';
  let file = null;

  try {
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      action = String(formData.get('action') || '').trim().toUpperCase();
      sprinNumber = String(formData.get('sprinNumber') || '').trim();
      revisionNotes = String(formData.get('revisionNotes') || '').trim();
      customFileName = String(formData.get('customFileName') || '').trim();
      const rawFile = formData.get('file');
      if (rawFile && typeof rawFile !== 'string') {
        file = rawFile;
      }
    } else {
      const body = await request.json();
      action = String(body?.action || '').trim().toUpperCase();
      sprinNumber = String(body?.sprinNumber || '').trim();
      revisionNotes = String(body?.revisionNotes || '').trim();
      customFileName = String(body?.customFileName || '').trim();
    }
  } catch {
    return Response.json({ error: 'Data permintaan tidak valid.' }, { status: 400 });
  }

  // 1. SEKRETARIS: Ajukan atau Kirim Ulang Draf SPRIN
  if (action === 'SUBMIT_DRAFT') {
    if (user.role !== 'SEKRETARIS') {
      return Response.json({ error: 'Hanya Sekretaris yang dapat mengajukan draf SPRIN.' }, { status: 403 });
    }

    if (!existingCase.hearings?.length) {
      return Response.json(
        {
          error:
            'Rapat Gelar Kasus pada perkara ini belum diselesaikan. Selesaikan Gelar Kasus terlebih dahulu sebelum mengajukan draf SPRIN.',
        },
        { status: 400 }
      );
    }

    if (['MENUNGGU_TTD_STHM', 'FINAL_TERBIT'].includes(existingCase.sprinStatus)) {
      return Response.json(
        {
          error: 'Draf SPRIN sudah disetujui Kepala LKBH dan tidak dapat diubah kembali dari tahap pengajuan draf.',
        },
        { status: 400 }
      );
    }

    if (sprinNumber.length < 3 || sprinNumber.length > 120) {
      return Response.json(
        { error: 'Nomor SPRIN wajib diisi dengan panjang antara 3 hingga 120 karakter.' },
        { status: 400 }
      );
    }

    if (/['";<>\\()]/.test(sprinNumber)) {
      return Response.json(
        { error: 'Nomor SPRIN mengandung karakter yang tidak diperbolehkan.' },
        { status: 400 }
      );
    }

    let draftUrl = existingCase.sprinDraftUrl;
    let draftName = existingCase.sprinDraftName;

    if (!file && !draftUrl) {
      return Response.json(
        { error: 'Berkas Draf SPRIN berformat PDF wajib diunggah.' },
        { status: 400 }
      );
    }

    if (file) {
      if (!isPdfFile(file)) {
        return Response.json(
          { error: 'Draf SPRIN wajib berformat PDF (.pdf) agar dapat ditinjau langsung.' },
          { status: 400 }
        );
      }
      const sizeErr = validateFileSize(file, { kind: 'document' });
      if (sizeErr) {
        return Response.json({ error: sizeErr }, { status: 400 });
      }

      const finalDraftName = sanitizeFileName(customFileName || file.name, `Draf_SPRIN_${existingCase.code}.pdf`);
      const safeStorageName = finalDraftName.replace(/\s+/g, '_');
      const buffer = Buffer.from(await file.arrayBuffer());
      draftUrl = await saveFileBuffer({
        bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
        key: `cases/${caseId}/sprin-draft/${Date.now()}-${safeStorageName}`,
        body: buffer,
        contentType: 'application/pdf',
      });
      draftName = finalDraftName;
    } else if (customFileName) {
      draftName = sanitizeFileName(customFileName, existingCase.sprinDraftName || `Draf_SPRIN_${existingCase.code}.pdf`);
    }

    const updated = await prisma.case.update({
      where: { id: caseId },
      data: {
        sprinNumber,
        sprinDraftUrl: draftUrl,
        sprinDraftName: draftName,
        sprinStatus: 'MENUNGGU_ACC_KEPALA',
        sprinRevisionNotes: null,
        sprinSubmittedAt: new Date(),
      },
      select: CASE_SELECT,
    });

    const kepalaUsers = await prisma.user.findMany({
      where: { role: 'KEPALA_LKBH', isActive: true },
      select: { id: true },
    });

    if (kepalaUsers.length > 0) {
      const isResubmit = existingCase.sprinStatus === 'PERLU_REVISI';
      await prisma.notification.createMany({
        data: kepalaUsers.map((k) => ({
          userId: k.id,
          title: isResubmit
            ? `Revisi Draf SPRIN Masuk [${existingCase.code}]`
            : `Draf SPRIN Menunggu Persetujuan [${existingCase.code}]`,
          body: `${user.name} telah ${isResubmit ? 'mengirim ulang revisi' : 'mengajukan'} draf SPRIN Nomor ${sprinNumber} untuk perkara "${existingCase.title}". Silakan tinjau pada menu Surat Perintah.`,
        })),
      });
    }

    return Response.json(
      {
        message: 'Draf SPRIN berhasil dikirim ke Kepala LKBH untuk ditinjau.',
        case: serializeCase(updated),
      },
      { status: 200 }
    );
  }

  // 2. KEPALA LKBH: Minta Revisi Draf SPRIN
  if (action === 'REQUEST_REVISION') {
    if (user.role !== 'KEPALA_LKBH') {
      return Response.json({ error: 'Hanya Kepala LKBH yang dapat meminta revisi draf SPRIN.' }, { status: 403 });
    }

    if (existingCase.sprinStatus !== 'MENUNGGU_ACC_KEPALA') {
      return Response.json(
        { error: 'Revisi hanya dapat diminta saat draf SPRIN berstatus menunggu persetujuan Kepala LKBH.' },
        { status: 400 }
      );
    }

    if (revisionNotes.length < 10) {
      return Response.json(
        { error: 'Catatan revisi wajib diisi minimal 10 karakter.' },
        { status: 400 }
      );
    }

    const updated = await prisma.case.update({
      where: { id: caseId },
      data: {
        sprinStatus: 'PERLU_REVISI',
        sprinRevisionNotes: revisionNotes,
      },
      select: CASE_SELECT,
    });

    const sekretarisUsers = await prisma.user.findMany({
      where: { role: 'SEKRETARIS', isActive: true },
      select: { id: true },
    });

    if (sekretarisUsers.length > 0) {
      await prisma.notification.createMany({
        data: sekretarisUsers.map((s) => ({
          userId: s.id,
          title: `Draf SPRIN Perlu Revisi [${existingCase.code}]`,
          body: `${user.name} meminta revisi draf SPRIN perkara "${existingCase.title}". Catatan: ${revisionNotes}`,
        })),
      });
    }

    return Response.json(
      {
        message: 'Draf SPRIN berhasil dikembalikan ke Sekretaris untuk direvisi.',
        case: serializeCase(updated),
      },
      { status: 200 }
    );
  }

  // 3. KEPALA LKBH: Setujui (ACC) Draf SPRIN
  if (action === 'APPROVE_DRAFT') {
    if (user.role !== 'KEPALA_LKBH') {
      return Response.json({ error: 'Hanya Kepala LKBH yang dapat menyetujui draf SPRIN.' }, { status: 403 });
    }

    if (existingCase.sprinStatus !== 'MENUNGGU_ACC_KEPALA' || !existingCase.sprinDraftUrl) {
      return Response.json(
        { error: 'Draf SPRIN belum tersedia atau tidak berada pada tahap menunggu persetujuan Kepala LKBH.' },
        { status: 400 }
      );
    }

    const updated = await prisma.case.update({
      where: { id: caseId },
      data: {
        sprinStatus: 'MENUNGGU_TTD_STHM',
        sprinApprovedAt: new Date(),
        sprinRevisionNotes: null,
      },
      select: CASE_SELECT,
    });

    const sekretarisUsers = await prisma.user.findMany({
      where: { role: 'SEKRETARIS', isActive: true },
      select: { id: true },
    });

    if (sekretarisUsers.length > 0) {
      await prisma.notification.createMany({
        data: sekretarisUsers.map((s) => ({
          userId: s.id,
          title: `Draf SPRIN Disetujui Kepala LKBH [${existingCase.code}]`,
          body: `${user.name} menyetujui draf SPRIN Nomor ${existingCase.sprinNumber || '-'} untuk perkara "${existingCase.title}". Saat ini menunggu tanda tangan basah Ketua STHM dan pengunggahan berkas final.`,
        })),
      });
    }

    return Response.json(
      {
        message: 'Draf SPRIN disetujui. Silakan cetak draf untuk tanda tangan basah Ketua STHM, lalu unggah berkas finalnya.',
        case: serializeCase(updated),
      },
      { status: 200 }
    );
  }

  // 4. KEPALA LKBH: Unggah PDF SPRIN Final Bertanda Tangan Basah Ketua STHM
  if (action === 'UPLOAD_FINAL') {
    if (user.role !== 'KEPALA_LKBH') {
      return Response.json(
        { error: 'Hanya Kepala LKBH yang dapat mengunggah PDF SPRIN final bertanda tangan Ketua STHM.' },
        { status: 403 }
      );
    }

    if (!['MENUNGGU_TTD_STHM', 'FINAL_TERBIT'].includes(existingCase.sprinStatus)) {
      return Response.json(
        { error: 'Unggah SPRIN final hanya dapat dilakukan setelah draf SPRIN disetujui Kepala LKBH.' },
        { status: 400 }
      );
    }

    if (!file) {
      return Response.json(
        { error: 'Berkas PDF SPRIN final bertanda tangan Ketua STHM wajib diunggah.' },
        { status: 400 }
      );
    }

    if (!isPdfFile(file)) {
      return Response.json(
        { error: 'SPRIN final wajib berformat PDF (.pdf) agar dapat ditinjau langsung.' },
        { status: 400 }
      );
    }

    const sizeErr = validateFileSize(file, { kind: 'document' });
    if (sizeErr) {
      return Response.json({ error: sizeErr }, { status: 400 });
    }

    const finalFileName = sanitizeFileName(
      customFileName || file.name,
      `SPRIN_Final_${existingCase.code}.pdf`
    );
    const safeStorageName = finalFileName.replace(/\s+/g, '_');
    const buffer = Buffer.from(await file.arrayBuffer());

    const savedPath = await saveFileBuffer({
      bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
      key: `cases/${caseId}/surat-tugas/${Date.now()}-${safeStorageName}`,
      body: buffer,
      contentType: 'application/pdf',
    });

    const updated = await prisma.case.update({
      where: { id: caseId },
      data: {
        powerOfAttorneyUrl: savedPath,
        sprinStatus: 'FINAL_TERBIT',
        sprinFinalAt: new Date(),
      },
      select: CASE_SELECT,
    });

    await prisma.document.create({
      data: {
        caseId,
        uploaderId: user.id,
        fileUrl: savedPath,
        fileName: `[SPRIN] ${finalFileName}`,
        fileType: 'application/pdf',
        source: 'EXTERNAL_OFFICIAL',
        isGenerated: false,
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
          title: `SPRIN Final Terbit [${existingCase.code}]`,
          body: `${user.name} telah mengunggah SPRIN final Nomor ${existingCase.sprinNumber || '-'} bertanda tangan Ketua STHM untuk perkara "${existingCase.title}". Penugasan di Manajemen Perkara kini terbuka.`,
        })),
      });
    }

    await notifyPengawas({
      title: `[SOP-03] SPRIN Final Terbit [${existingCase.code}]`,
      body: `Kepala LKBH mengunggah SPRIN final Nomor ${existingCase.sprinNumber || '-'} (${finalFileName}) bertanda tangan Ketua STHM untuk perkara "${existingCase.title}".`,
    });

    return Response.json(
      {
        message: 'SPRIN final berhasil diunggah dan otomatis terhubung ke Penugasan di Manajemen Perkara.',
        case: serializeCase(updated),
      },
      { status: 201 }
    );
  }

  return Response.json({ error: 'Tindakan SPRIN tidak dikenali.' }, { status: 400 });
}
