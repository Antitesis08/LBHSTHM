import fs from 'fs/promises';
import path from 'path';
import JSZip from 'jszip';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { prisma } from '../../../../../../lib/prisma';
import { requireRole } from '../../../../../../lib/auth';
import { isS3Configured, s3 } from '../../../../../../lib/storage';
import { getLatestAnonymizedDocs } from '../../../../../../lib/dossierHelper';

const ALLOWED_ROLES = [
  'SEKRETARIS',
  'DIVISI_KLINIK_HUKUM',
  'KEPALA_LKBH',
  'PENGAWAS',
  'PEMBINA',
  'PENASIHAT',
  'SUPER_ADMIN',
];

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

const PREVIEWABLE_EXTS = new Set(['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'txt']);
const DOCUMENT_EXTS = new Set(['pdf', 'docx', 'doc', 'txt', 'png', 'jpg', 'jpeg', 'webp', 'gif']);

function getContentType(ext) {
  switch (String(ext || '').toLowerCase()) {
    case 'pdf':
      return 'application/pdf';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'txt':
      return 'text/plain; charset=utf-8';
    case 'docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    default:
      return 'application/octet-stream';
  }
}

function getZipDocsFromCase(caseRecord) {
  const latestAnon = getLatestAnonymizedDocs(caseRecord.documents || []);
  const sourceDocs =
    latestAnon.length > 0
      ? latestAnon
      : (caseRecord.documents || []).filter(
          (d) => !/(ktp|sktm|surat[\s_]*keterangan[\s_]*tidak[\s_]*mampu)/i.test(d.fileName || '')
        );
  return sourceDocs.filter((d) => String(d.fileName || '').toLowerCase().endsWith('.zip'));
}

export async function GET(request, { params }) {
  const { error } = await requireRole(ALLOWED_ROLES);
  if (error) return error;

  const { id: caseId } = await params;
  const searchParams = request.nextUrl?.searchParams || new URL(request.url).searchParams;
  const docIdParam = searchParams.get('docId') || '';
  const entryParam = searchParams.get('entry') || '';
  const downloadFlag = searchParams.get('download') === '1';

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      documents: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Perkara tidak ditemukan.' }, { status: 404 });
  }

  const zipDocs = getZipDocsFromCase(caseRecord);

  // Extract a single file inside one of the case's ZIP documents
  if (docIdParam && entryParam) {
    const targetDoc = zipDocs.find((d) => d.id === docIdParam);
    if (!targetDoc) {
      return Response.json({ error: 'Arsip ZIP tidak ditemukan.' }, { status: 404 });
    }
    const buf = await readStoredBuffer(targetDoc.fileUrl);
    if (!buf) {
      return Response.json({ error: 'Berkas ZIP tidak tersedia di penyimpanan.' }, { status: 404 });
    }

    const zip = await JSZip.loadAsync(buf);
    const zipEntry = zip.file(entryParam);
    if (!zipEntry || zipEntry.dir) {
      return Response.json({ error: 'File di dalam ZIP tidak ditemukan.' }, { status: 404 });
    }

    const entryBuf = await zipEntry.async('nodebuffer');
    const baseName = path.posix.basename(entryParam) || 'Dokumen';
    const safeName = baseName.replace(/[\\/:*?"<>|\r\n]/g, '_') || 'Dokumen';
    const ext = safeName.includes('.') ? safeName.split('.').pop().toLowerCase() : '';
    const disposition = downloadFlag ? 'attachment' : 'inline';

    return new Response(entryBuf, {
      status: 200,
      headers: {
        'Content-Type': getContentType(ext),
        'Content-Disposition': `${disposition}; filename="${safeName}"`,
      },
    });
  }

  // Otherwise list all files inside the latest anonymized ZIP(s)
  const entries = [];
  for (const doc of zipDocs) {
    const buf = await readStoredBuffer(doc.fileUrl);
    if (!buf) continue;
    try {
      const zip = await JSZip.loadAsync(buf);
      for (const [entryPath, zipObj] of Object.entries(zip.files)) {
        if (zipObj.dir) continue;
        if (entryPath.startsWith('__MACOSX/') || path.posix.basename(entryPath).startsWith('._')) continue;

        const fileName = path.posix.basename(entryPath) || entryPath;
        const ext = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : '';
        const uncompressedSize = zipObj._data?.uncompressedSize ?? null;

        entries.push({
          docId: doc.id,
          zipFileName: doc.fileName,
          entryPath,
          fileName,
          ext,
          canPreview: PREVIEWABLE_EXTS.has(ext),
          isDocument: DOCUMENT_EXTS.has(ext),
          size: typeof uncompressedSize === 'number' ? uncompressedSize : null,
        });
      }
    } catch {
      // Skip invalid or corrupted ZIP archives gracefully
    }
  }

  return Response.json({ entries });
}
