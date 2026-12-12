import path from 'path';
import JSZip from 'jszip';
import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../lib/roles';
import { saveFileBuffer, validateFileSize } from '../../../../lib/storage';

const ALLOWED_ZIP_ENTRY_EXTS = new Set(['pdf', 'docx', 'doc', 'txt', 'png', 'jpg', 'jpeg', 'webp']);

const ALLOWED_ROLES = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', 'PENGAWAS', 'PEMBINA', ...LEADERSHIP_ROLES];
const WRITE_ROLES = ['DIVISI_KLINIK_HUKUM', 'SEKRETARIS', ...LEADERSHIP_ROLES];

export async function GET() {
  const { error } = await requireRole(ALLOWED_ROLES);
  if (error) return error;

  const reports = await prisma.clinicLppmReport.findMany({
    include: {
      case: {
        select: {
          id: true,
          code: true,
          title: true,
          status: true,
          dossierNumber: true,
          caseCategory: true,
          isArchived: true,
          consultant: { select: { division: true } },
          documents: {
            where: { isAnonymized: true },
            orderBy: { createdAt: 'desc' },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  return Response.json({ reports });
}

export async function POST(request) {
  const { user, error } = await requireRole(WRITE_ROLES);
  if (error) return error;

  const contentType = request.headers.get('content-type') || '';
  let caseId = '';
  let anonymizedCode = '';
  let caseCategory = '';
  let researchSummary = '';
  let policyBriefTitle = '';
  let policyBriefDraft = '';
  let uploadedFiles = [];

  if (contentType.includes('multipart/form-data')) {
    const fd = await request.formData();
    caseId = String(fd.get('caseId') || '').trim();
    anonymizedCode = String(fd.get('anonymizedCode') || '').trim();
    caseCategory = String(fd.get('caseCategory') || '').trim();
    researchSummary = String(fd.get('researchSummary') || '').trim();
    policyBriefTitle = String(fd.get('policyBriefTitle') || '').trim();
    policyBriefDraft = String(fd.get('policyBriefDraft') || '').trim();
    uploadedFiles = [...fd.getAll('files'), ...fd.getAll('file')].filter(
      (f) => f && typeof f !== 'string' && f.size > 0
    );
  } else {
    const body = await request.json().catch(() => ({}));
    caseId = String(body.caseId || '').trim();
    anonymizedCode = String(body.anonymizedCode || '').trim();
    caseCategory = String(body.caseCategory || '').trim();
    researchSummary = String(body.researchSummary || '').trim();
    policyBriefTitle = String(body.policyBriefTitle || '').trim();
    policyBriefDraft = String(body.policyBriefDraft || '').trim();
  }

  if (!caseId) {
    return Response.json({ error: 'Pilih kasus selesai terlebih dahulu.' }, { status: 400 });
  }
  if (!researchSummary || !policyBriefTitle || !policyBriefDraft) {
    return Response.json(
      { error: 'Ringkasan riset anonim, judul kajian, dan draf kajian/policy brief wajib diisi.' },
      { status: 400 }
    );
  }

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: { select: { division: true } },
      clinicLppmReport: { select: { syncStatus: true } },
      documents: { where: { isAnonymized: true }, select: { id: true } },
    },
  });
  if (!caseRecord) {
    return Response.json({ error: 'Perkara tidak ditemukan.' }, { status: 404 });
  }
  if (!['MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'].includes(caseRecord.status)) {
    return Response.json({ error: 'Hanya perkara yang sudah diajukan selesai yang dapat dikirim ke Dossier Anonimisasi.' }, { status: 400 });
  }
  if (
    caseRecord.isArchived ||
    ['MENUNGGU_VERIFIKASI_SEKRETARIS', 'SYNCED_LPPM', 'TERSINKRON'].includes(
      caseRecord.clinicLppmReport?.syncStatus || ''
    )
  ) {
    return Response.json(
      { error: 'Dokumen anonimisasi sudah dikirim ke Sekretaris dan terkunci dari pengiriman ulang.' },
      { status: 409 }
    );
  }

  if (uploadedFiles.length === 0 && (caseRecord.documents || []).length === 0) {
    return Response.json(
      { error: 'Wajib mengunggah minimal satu dokumen hasil anonimisasi sebelum dikirim ke Sekretaris.' },
      { status: 400 }
    );
  }

  for (const f of uploadedFiles) {
    const lowerName = String(f.name || '').toLowerCase();
    if (!/\.(pdf|docx|zip)$/.test(lowerName)) {
      return Response.json(
        { error: `Berkas "${f.name}" harus berformat PDF, DOCX, atau ZIP.` },
        { status: 400 }
      );
    }
    const sizeErr = validateFileSize(f, { kind: 'document' });
    if (sizeErr) {
      return Response.json({ error: `${f.name}: ${sizeErr}` }, { status: 400 });
    }
    if (lowerName.endsWith('.zip')) {
      let zip;
      try {
        const zipBuf = Buffer.from(await f.arrayBuffer());
        zip = await JSZip.loadAsync(zipBuf);
      } catch {
        return Response.json(
          { error: `Arsip ZIP "${f.name}" rusak atau tidak dapat dibuka.` },
          { status: 400 }
        );
      }
      const entryNames = Object.entries(zip.files)
        .filter(([entryPath, obj]) => {
          if (obj.dir) return false;
          const base = path.posix.basename(entryPath);
          return !entryPath.startsWith('__MACOSX/') && !base.startsWith('._');
        })
        .map(([entryPath]) => entryPath);

      if (entryNames.length === 0) {
        return Response.json(
          { error: `Arsip ZIP "${f.name}" kosong dan tidak berisi berkas dokumen.` },
          { status: 400 }
        );
      }

      const invalidEntry = entryNames.find((entryPath) => {
        const base = path.posix.basename(entryPath);
        const entryExt = base.includes('.') ? base.split('.').pop().toLowerCase() : '';
        return !ALLOWED_ZIP_ENTRY_EXTS.has(entryExt);
      });

      if (invalidEntry) {
        return Response.json(
          {
            error: `Arsip ZIP "${f.name}" berisi berkas yang bukan dokumen perkara ("${path.posix.basename(invalidEntry)}"). Pastikan isi ZIP hanya dokumen perkara hasil anonimisasi (PDF atau DOCX).`,
          },
          { status: 400 }
        );
      }
    }
  }

  if (uploadedFiles.length > 0) {
    await prisma.document.deleteMany({
      where: { caseId, isAnonymized: true },
    });
  }

  for (const f of uploadedFiles) {
    const buf = Buffer.from(await f.arrayBuffer());
    const ext = (f.name.split('.').pop() || 'pdf').toLowerCase();
    const resolvedContentType =
      ext === 'zip'
        ? 'application/zip'
        : ext === 'docx'
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'application/pdf';
    const fileKey = `cases/${caseId}/anonymized/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const savedUrl = await saveFileBuffer({
      bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
      key: fileKey,
      body: buf,
      contentType: f.type || resolvedContentType,
    });

    await prisma.document.create({
      data: {
        caseId,
        uploaderId: user.id,
        fileUrl: savedUrl,
        fileName: `[Anonim] ${f.name}`,
        fileType: f.type || resolvedContentType,
        source: 'EXTERNAL_OFFICIAL',
        isGenerated: false,
        isAnonymized: true,
      },
    });
  }

  const resolvedDivision =
    caseRecord.caseCategory ||
    caseRecord.consultant?.division ||
    (caseRecord.serviceType && caseRecord.serviceType !== 'KONSULTASI_HUKUM' ? 'LITIGASI' : 'NON_LITIGASI');
  const finalCategory = caseCategory || (resolvedDivision === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi');

  const finalCode =
    anonymizedCode ||
    `ANON-LKBH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const report = await prisma.clinicLppmReport.upsert({
    where: { caseId },
    update: {
      caseCategory: finalCategory,
      researchSummary,
      policyBriefTitle,
      policyBriefDraft,
      syncStatus: 'MENUNGGU_VERIFIKASI_SEKRETARIS',
      reviewNotes: null,
      reviewedById: null,
      reviewedAt: null,
      syncedAt: null,
    },
    create: {
      caseId,
      anonymizedCode: finalCode,
      caseCategory: finalCategory,
      researchSummary,
      policyBriefTitle,
      policyBriefDraft,
      syncStatus: 'MENUNGGU_VERIFIKASI_SEKRETARIS',
      createdById: user.id,
    },
    include: {
      case: {
        select: {
          id: true,
          code: true,
          title: true,
          status: true,
          dossierNumber: true,
          caseCategory: true,
          isArchived: true,
          consultant: { select: { division: true } },
          documents: {
            where: { isAnonymized: true },
            orderBy: { createdAt: 'desc' },
          },
        },
      },
    },
  });

  const sekUsers = await prisma.user.findMany({
    where: { role: 'SEKRETARIS', isActive: true },
    select: { id: true },
  });
  if (sekUsers.length > 0) {
    await prisma.notification.createMany({
      data: sekUsers.map((s) => ({
        userId: s.id,
        title: `Verifikasi Dossier Anonim [${caseRecord.code}]`,
        body: `Divisi Klinik Hukum mengirimkan dokumen anonimisasi perkara ${caseRecord.code} untuk dicek dan di-ACC menjadi Dossier & data LPPM.`,
      })),
    });
  }

  return Response.json({
    report,
    message: `Dokumen anonimisasi perkara ${caseRecord.code} berhasil dikirim ke Sekretaris untuk verifikasi.`,
  }, { status: 201 });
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
      syncedAt: ['TERSINKRON', 'SYNCED_LPPM'].includes(body.syncStatus) ? new Date() : null,
    },
    include: {
      case: {
        select: {
          id: true,
          code: true,
          title: true,
          status: true,
          dossierNumber: true,
          caseCategory: true,
          isArchived: true,
          consultant: { select: { division: true } },
          documents: { where: { isAnonymized: true }, orderBy: { createdAt: 'desc' } },
        },
      },
    },
  });

  return Response.json({ report });
}
