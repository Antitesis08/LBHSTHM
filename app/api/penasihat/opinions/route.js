import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { ROLE_LABELS } from '../../../../lib/roles';
import { saveFileBuffer, validateFileSize } from '../../../../lib/storage';

export const ALLOWED_RECIPIENT_ROLES = [
  'KEPALA_LKBH',
  'SEKRETARIS',
  'BENDAHARA',
  'CONSULTANT',
  'DIVISI_KLINIK_HUKUM',
  'PARALEGAL',
  'PENGAWAS',
  'SUPER_ADMIN',
];

function parseTargetIds(raw = '') {
  if (!raw) return [];
  return String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * GET /api/penasihat/opinions
 * Daftar Masukan & Nasihat (beserta lampiran Legal Opinion jika ada) dari Penasihat LKBH.
 * RBAC: PENASIHAT (riwayat yang dikirim) atau setiap role LKBH penerima (kecuali CUSTOMER & PEMBINA).
 */
export async function GET() {
  const { user, error } = await requireRole(['PENASIHAT', ...ALLOWED_RECIPIENT_ROLES]);
  if (error) return error;

  const allOpinions = await prisma.auditReport.findMany({
    where: {
      sender: { role: 'PENASIHAT' },
      ...(user.role === 'PENASIHAT' ? { senderId: user.id } : {}),
    },
    include: { sender: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });

  if (user.role === 'PENASIHAT') {
    return Response.json({ opinions: allOpinions });
  }

  const visible = allOpinions.filter((op) => {
    const ids = parseTargetIds(op.targetUserIds);
    if (ids.length > 0) return ids.includes(user.id);
    if (user.role === 'KEPALA_LKBH' && op.sentToKepala) return true;
    return false;
  });

  return Response.json({ opinions: visible });
}

/**
 * POST /api/penasihat/opinions
 * Penasihat mengirim masukan, nasihat, dan/atau dokumen PDF Legal Opinion kepada
 * setiap role yang ada di LKBH KECUALI Klien (CUSTOMER) dan Ketua STHM / Pembina (PEMBINA).
 * RBAC: khusus PENASIHAT
 */
export async function POST(request) {
  const { user, error } = await requireRole(['PENASIHAT']);
  if (error) return error;

  const formData = await request.formData();
  const title = (formData.get('title') || '').toString().trim();
  const notes = (formData.get('notes') || '').toString().trim();
  const targetUserIdsRaw = (formData.get('targetUserIds') || '').toString().trim();
  const file = formData.get('file');

  if (title.length < 4) {
    return Response.json({ error: 'Judul / perihal masukan minimal 4 karakter.' }, { status: 400 });
  }

  const hasFile = Boolean(file && typeof file !== 'string' && file.size > 0);
  if (!hasFile && notes.length < 10) {
    return Response.json(
      { error: 'Isi masukan & nasihat minimal 10 karakter (atau unggah file PDF lampiran).' },
      { status: 400 }
    );
  }

  let requestedIds = [];
  if (targetUserIdsRaw) {
    try {
      const parsed = JSON.parse(targetUserIdsRaw);
      if (Array.isArray(parsed)) requestedIds = parsed.map((v) => String(v || '').trim()).filter(Boolean);
    } catch {
      requestedIds = parseTargetIds(targetUserIdsRaw);
    }
  }
  requestedIds = [...new Set(requestedIds)];

  if (requestedIds.length === 0) {
    return Response.json(
      { error: 'Pilih minimal satu pejabat / petugas LKBH sebagai penerima masukan & nasihat.' },
      { status: 400 }
    );
  }

  const recipients = await prisma.user.findMany({
    where: {
      id: { in: requestedIds },
      isActive: true,
      role: { in: ALLOWED_RECIPIENT_ROLES },
    },
    select: { id: true, name: true, email: true, role: true },
  });

  if (recipients.length === 0) {
    return Response.json(
      { error: 'Penerima yang dipilih tidak valid (Penasihat hanya dapat mengirim ke peran internal LKBH selain Klien dan Ketua STHM).' },
      { status: 400 }
    );
  }

  let savedPath = null;
  let savedFileName = null;
  let savedFileType = null;

  if (hasFile) {
    const isPdf = file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return Response.json(
        { error: 'Lampiran dokumen wajib berformat PDF (.pdf).' },
        { status: 400 }
      );
    }
    const sizeErr = validateFileSize(file, { kind: 'document' });
    if (sizeErr) {
      return Response.json({ error: sizeErr }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/\s+/g, '_');
    const fileKey = `penasihat-opinions/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;

    savedPath = await saveFileBuffer({
      bucketName: process.env.S3_BUCKET_NAME || 'lbh-sthm-docs',
      key: fileKey,
      body: buffer,
      contentType: 'application/pdf',
    });
    savedFileName = file.name;
    savedFileType = 'application/pdf';
  }

  const uniqueRoles = [...new Set(recipients.map((r) => r.role))];
  const targetUserIdsStr = recipients.map((r) => r.id).join(',');

  const opinion = await prisma.auditReport.create({
    data: {
      title,
      notes: notes || null,
      fileUrl: savedPath,
      fileName: savedFileName,
      fileType: savedFileType,
      senderId: user.id,
      sentToPembina: false,
      sentToKepala: uniqueRoles.includes('KEPALA_LKBH'),
      targetRole: uniqueRoles.join(','),
      targetUserIds: targetUserIdsStr,
    },
    include: { sender: { select: { id: true, name: true, email: true } } },
  });

  await prisma.notification.createMany({
    data: recipients.map((r) => ({
      userId: r.id,
      title: `Masukan & Nasihat Penasihat LKBH: ${title}`,
      body: `${user.name} (Dewan Penasihat LKBH) mengirimkan masukan/nasihat kepada Anda (${ROLE_LABELS[r.role] || r.role})${savedFileName ? ` beserta lampiran "${savedFileName}"` : ''}. Lihat di menu Masukan Penasihat.`,
    })),
  });

  return Response.json(
    {
      opinion,
      recipientCount: recipients.length,
      message: `Masukan & nasihat berhasil dikirim kepada ${recipients.length} pengguna LKBH.`,
    },
    { status: 201 }
  );
}
