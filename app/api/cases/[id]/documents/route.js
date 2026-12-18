import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES, isAdvocateRole } from '../../../../../lib/roles';
import { isAdvocateAssignedToCase, getCaseAdvocateUserIds } from '../../../../../lib/caseAssignments';
import { documentUploadSchema } from '../../../../../lib/validators';
import { saveFileBuffer, validateFileSize } from '../../../../../lib/storage';

const CASE_ADVOCATE_SELECT = {
  include: { consultant: { select: { userId: true, division: true } } },
};

/**
 * POST /api/cases/:id/documents — Upload dokumen ke case
 * RBAC:
 *   CUSTOMER   → hanya case miliknya, source otomatis CLIENT
 *   CONSULTANT → hanya case ditugaskan (>1 advokat didukung), source CONSULTANT_GENERATED | EXTERNAL_OFFICIAL
 *   PARALEGAL  → hanya case ditugaskan kepadanya, source CONSULTANT_GENERATED | EXTERNAL_OFFICIAL
 *   LEADERSHIP → bebas semua
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['CUSTOMER', 'PARALEGAL', ...ADVOCATE_ROLES, ...LEADERSHIP_ROLES]);
  if (error) return error;

  const { id: caseId } = await params;

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: { select: { userId: true, division: true } },
      caseAdvocates: CASE_ADVOCATE_SELECT,
    },
  });
  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  // RBAC: cek kepemilikan
  if (user.role === 'CUSTOMER' && caseRecord.clientId !== user.id) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }
  if (isAdvocateRole(user.role) && !isAdvocateAssignedToCase(caseRecord, user.id)) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }
  if (user.role === 'PARALEGAL' && caseRecord.assignedParalegalId !== user.id) {
    return Response.json({ error: 'Akses ditolak. Anda tidak ditugaskan pada perkara ini.' }, { status: 403 });
  }

  // Parse multipart form data
  const formData = await request.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string') {
    return Response.json({ error: 'File wajib diunggah.' }, { status: 400 });
  }
  const lowerName = (file.name || '').toLowerCase();
  const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
  const isImage =
    (file.type && file.type.startsWith('image/')) ||
    /\.(png|jpe?g|webp)$/i.test(lowerName);
  const isKtpOrSktm = lowerName.includes('[ktp]') || lowerName.includes('[sktm]') || formData.get('allowImage') === 'true';

  if (!isPdf && !(isImage && isKtpOrSktm)) {
    return Response.json(
      { error: 'Dokumen wajib berformat PDF (.pdf). Khusus KTP dan SKTM diperbolehkan berformat gambar (PNG/JPG/WEBP) atau PDF.' },
      { status: 400 }
    );
  }
  const sizeErr = validateFileSize(file, { kind: isImage ? 'image' : 'document' });
  if (sizeErr) {
    return Response.json({ error: sizeErr }, { status: 400 });
  }

  // Validate optional source field from form data
  const sourceRaw = formData.get('source');
  const parsed = documentUploadSchema.safeParse({ source: sourceRaw || undefined });
  if (!parsed.success) {
    return Response.json({ error: 'Source dokumen tidak valid.' }, { status: 400 });
  }

  // Tentukan source berdasarkan role
  let source;
  if (user.role === 'CUSTOMER') {
    source = 'CLIENT';
  } else if (isAdvocateRole(user.role) || user.role === 'PARALEGAL') {
    source = parsed.data.source || 'CONSULTANT_GENERATED';
    if (source === 'CLIENT') {
      return Response.json({ error: 'Tidak dapat mengunggah dokumen atas nama klien.' }, { status: 403 });
    }
  } else {
    source = parsed.data.source || 'CLIENT';
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = file.name.split('.').pop() || 'bin';
  const fileKey = `cases/${caseId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  try {
    const savedPath = await saveFileBuffer({
      bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
      key: fileKey,
      body: buffer,
      contentType: file.type || 'application/octet-stream',
    });

    const document = await prisma.document.create({
      data: {
        caseId,
        uploaderId: user.id,
        fileUrl: savedPath,
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        source,
        isGenerated: false,
      },
      include: { uploader: { select: { id: true, name: true } } },
    });

    const advocateUserIds = getCaseAdvocateUserIds(caseRecord);

    if (user.role === 'CUSTOMER') {
      const recipients = [...advocateUserIds];
      if (['DIAJUKAN', 'MENUNGGU_DOKUMEN'].includes(caseRecord.status)) {
        const sek = await prisma.user.findMany({ where: { role: 'SEKRETARIS', isActive: true }, select: { id: true } });
        sek.forEach((s) => recipients.push(s.id));
      }
      if (recipients.length > 0) {
        await prisma.notification.createMany({
          data: [...new Set(recipients)].map((uid) => ({
            userId: uid,
            title: `Berkas Baru dari Klien [${caseRecord.code}]`,
            body: `${user.name} mengunggah berkas "${file.name}" pada perkara "${caseRecord.title}".`,
          })),
        });
      }
    } else if (isAdvocateRole(user.role)) {
      await prisma.notification.create({
        data: {
          userId: caseRecord.clientId,
          title: `Dokumen Baru dari Advokat [${caseRecord.code}]`,
          body: `${user.name} mengunggah dokumen "${file.name}" pada perkara Anda.`,
        },
      });
    } else if (user.role === 'PARALEGAL') {
      const recipients = [...advocateUserIds];
      if (recipients.length > 0) {
        await prisma.notification.createMany({
          data: recipients.map((uid) => ({
            userId: uid,
            title: `Dokumen Baru dari Paralegal [${caseRecord.code}]`,
            body: `${user.name} (Paralegal) mengunggah dokumen "${file.name}" pada perkara "${caseRecord.title}".`,
          })),
        });
      }
    }

    return Response.json({ document }, { status: 201 });
  } catch (uploadError) {
    console.error('File upload failed:', uploadError);
    return Response.json({ error: 'Gagal mengunggah file ke storage.' }, { status: 500 });
  }
}

/**
 * GET /api/cases/:id/documents — Daftar dokumen case
 */
export async function GET(request, { params }) {
  const { user, error } = await requireRole(['CUSTOMER', 'PARALEGAL', ...ADVOCATE_ROLES, ...LEADERSHIP_ROLES]);
  if (error) return error;

  const { id: caseId } = await params;

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: { select: { userId: true } },
      caseAdvocates: { include: { consultant: { select: { userId: true } } } },
    },
  });
  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  if (user.role === 'CUSTOMER' && caseRecord.clientId !== user.id) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }
  if (isAdvocateRole(user.role) && !isAdvocateAssignedToCase(caseRecord, user.id)) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }
  if (user.role === 'PARALEGAL' && caseRecord.assignedParalegalId !== user.id) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  const where = { caseId };
  if (user.role === 'CUSTOMER') {
    where.source = { in: ['CLIENT', 'CONSULTANT_GENERATED'] };
  }

  const documents = await prisma.document.findMany({
    where,
    include: { uploader: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return Response.json({ documents });
}
