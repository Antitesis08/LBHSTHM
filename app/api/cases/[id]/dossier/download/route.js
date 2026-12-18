import fs from 'fs/promises';
import path from 'path';
import JSZip from 'jszip';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { prisma } from '../../../../../../lib/prisma';
import { requireRole } from '../../../../../../lib/auth';
import { isS3Configured, s3 } from '../../../../../../lib/storage';
import { getLatestAnonymizedDocs } from '../../../../../../lib/dossierHelper';

const ALLOWED_ZIP_ROLES = ['SEKRETARIS', 'DIVISI_KLINIK_HUKUM', 'KEPALA_LKBH', 'PENGAWAS', 'PEMBINA', 'PENASIHAT', 'SUPER_ADMIN'];

function resolveZipFilename(rawParam, defaultName) {
  const cleaned = String(rawParam || '')
    .replace(/[\\/:*?"<>|\r\n]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .trim();
  if (!cleaned) return defaultName;
  return cleaned.toLowerCase().endsWith('.zip') ? cleaned : `${cleaned}.zip`;
}

async function readStoredBuffer(fileUrl) {
  if (!fileUrl) return null;
  if (fileUrl.startsWith('/uploads/')) {
    const cleanRel = fileUrl.replace(/^\/+/, '');
    const fullPath = path.join(process.cwd(), 'public', cleanRel);
    return await fs.readFile(fullPath).catch(() => null);
  }
  if (isS3Configured && !fileUrl.startsWith('http')) {
    try {
      const cmd = new GetObjectCommand({
        Bucket: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
        Key: fileUrl,
      });
      const resp = await s3.send(cmd);
      const bytes = await resp.Body?.transformToByteArray();
      return bytes ? Buffer.from(bytes) : null;
    } catch {
      return null;
    }
  }
  return null;
}

export async function GET(request, { params }) {
  const { error } = await requireRole(ALLOWED_ZIP_ROLES);
  if (error) return error;

  const { id: caseId } = await params;
  const searchParams = request.nextUrl?.searchParams || new URL(request.url).searchParams;
  const downloadType = searchParams.get('type') || 'dossier';
  const requestedFilename = searchParams.get('filename') || '';

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: { select: { division: true } },
      documents: { orderBy: { createdAt: 'asc' } },
      clinicLppmReport: true,
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Perkara tidak ditemukan.' }, { status: 404 });
  }

  if (downloadType === 'raw') {
    const rawDocs = (caseRecord.documents || []).filter(
      (d) => !d.isAnonymized && !/(ktp|sktm|surat[\s_]*keterangan[\s_]*tidak[\s_]*mampu)/i.test(d.fileName || '')
    );
    if (rawDocs.length === 0) {
      return Response.json(
        { error: 'Tidak ada berkas perkara non-KTP/SKTM yang siap diunduh.' },
        { status: 404 }
      );
    }

    const zip = new JSZip();
    const usedNames = new Set();
    for (let i = 0; i < rawDocs.length; i++) {
      const d = rawDocs[i];
      const buf = await readStoredBuffer(d.fileUrl);
      if (!buf) continue;
      let safeName = (d.fileName || `dokumen-${i + 1}.pdf`).replace(/[\\/:*?"<>|]/g, '_');
      if (usedNames.has(safeName)) {
        safeName = `${i + 1}_${safeName}`;
      }
      usedNames.add(safeName);
      zip.file(safeName, buf);
    }

    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
    const codeSafe = (caseRecord.code || caseId).replace(/[^a-zA-Z0-9._-]/g, '_');
    const rawZipName = resolveZipFilename(requestedFilename, `Berkas_Perkara_${codeSafe}.zip`);
    return new Response(zipBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${rawZipName}"`,
      },
    });
  }

  const isSynced =
    caseRecord.isArchived ||
    ['SYNCED_LPPM', 'TERSINKRON'].includes(caseRecord.clinicLppmReport?.syncStatus || '');

  if (!isSynced) {
    return Response.json(
      { error: 'Dossier belum selesai diverifikasi / diterbitkan oleh Sekretaris.' },
      { status: 400 }
    );
  }

  const category =
    caseRecord.caseCategory ||
    caseRecord.consultant?.division ||
    (caseRecord.serviceType && caseRecord.serviceType !== 'KONSULTASI_HUKUM' ? 'LITIGASI' : 'NON_LITIGASI');
  const categoryLabel = category === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi';

  const anonymizedDocs = getLatestAnonymizedDocs(caseRecord.documents || []);
  const docsToZip =
    anonymizedDocs.length > 0
      ? anonymizedDocs
      : (caseRecord.documents || []).filter(
          (d) => !/(ktp|sktm|surat[\s_]*keterangan[\s_]*tidak[\s_]*mampu)/i.test(d.fileName || '')
        );

  const zip = new JSZip();

  const summaryLines = [
    'DOSSIER ARSIP PERKARA ANONIM — LKBH STHM',
    '==========================================',
    `Kode Perkara    : ${caseRecord.code}`,
    `Nomor Dossier   : ${caseRecord.dossierNumber || '-'}`,
    `Kode Anonim     : ${caseRecord.clinicLppmReport?.anonymizedCode || '-'}`,
    `Kategori        : ${categoryLabel}`,
    `Bidang Hukum    : ${caseRecord.lawField || '-'}`,
    `Judul Perkara   : ${caseRecord.title}`,
    `Tanggal Arsip   : ${caseRecord.archivedAt ? caseRecord.archivedAt.toISOString() : '-'}`,
    '',
    'RINGKASAN RISET ANONIM (LPPM STHM)',
    '------------------------------------------',
    caseRecord.clinicLppmReport?.researchSummary || '-',
    '',
    `POLICY BRIEF: ${caseRecord.clinicLppmReport?.policyBriefTitle || '-'}`,
    '------------------------------------------',
    caseRecord.clinicLppmReport?.policyBriefDraft || '-',
  ];

  zip.file('ringkasan-dossier-lppm.txt', summaryLines.join('\n'));

  const usedNames = new Set(['ringkasan-dossier-lppm.txt']);
  for (let i = 0; i < docsToZip.length; i++) {
    const d = docsToZip[i];
    const buf = await readStoredBuffer(d.fileUrl);
    if (!buf) continue;
    let safeName = (d.fileName || `dokumen-${i + 1}.pdf`).replace(/[\\/:*?"<>|]/g, '_');
    if (usedNames.has(safeName)) {
      safeName = `${i + 1}_${safeName}`;
    }
    usedNames.add(safeName);
    zip.file(safeName, buf);
  }

  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
  const defaultDossierZip = `Dossier_${(caseRecord.code || caseId).replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`;
  const zipFilename = resolveZipFilename(requestedFilename, defaultDossierZip);

  return new Response(zipBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${zipFilename}"`,
    },
  });
}
