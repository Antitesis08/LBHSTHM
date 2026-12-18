import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { validateSafeText } from '../../../../../lib/inputSanitizer';
import { getCaseAdvocateUserIds } from '../../../../../lib/caseAssignments';

const TARGET_LABELS = {
  PEMBINA: 'Ketua Pembina (Ketua STHM)',
  PENGAWAS: 'Dewan Pengawas',
  PENASIHAT: 'Penasihat LKBH',
  BENDAHARA: 'Bendahara LKBH',
  CONSULTANT: 'Petugas / Advokat',
  DIVISI_KLINIK_HUKUM: 'Divisi Klinik Hukum',
  PARALEGAL: 'Paralegal Tersertifikasi',
};

const BROADCAST_ROLES = [
  'PEMBINA',
  'PENGAWAS',
  'PENASIHAT',
  'BENDAHARA',
  'DIVISI_KLINIK_HUKUM',
];

/**
 * POST /api/cases/:id/distribute-lo
 * Kepala LKBH menyebarkan PDF Legal Opinion resmi (bertanda tangan Ketua STHM)
 * kepada pihak-pihak terkait perkara.
 * RBAC: khusus KEPALA_LKBH
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['KEPALA_LKBH']);
  if (error) return error;

  const { id: caseId } = await params;
  const body = await request.json().catch(() => ({}));
  const { documentId, targets = [], notes = '' } = body;

  if (!Array.isArray(targets) || targets.length === 0) {
    return Response.json({ error: 'Pilih minimal satu penerima sebaran Legal Opinion.' }, { status: 400 });
  }

  const notesErr = validateSafeText(notes, { label: 'Catatan sebaran Legal Opinion', minLength: 5, required: false });
  if (notesErr) {
    return Response.json({ error: notesErr }, { status: 400 });
  }

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: { select: { userId: true } },
      caseAdvocates: { include: { consultant: { select: { userId: true } } } },
      documents: {
        orderBy: { createdAt: 'desc' },
        select: { id: true, fileName: true, fileUrl: true },
      },
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  const loDoc =
    (documentId ? caseRecord.documents.find((d) => d.id === documentId) : null) ||
    caseRecord.documents.find((d) => /legal[\s_]*opinion/i.test(d.fileName || ''));

  if (!loDoc) {
    return Response.json(
      { error: 'Belum ada dokumen PDF Legal Opinion pada perkara ini. Menunggu Sekretaris mengunggah Legal Opinion bertanda tangan Ketua STHM.' },
      { status: 400 }
    );
  }

  const recipientIds = new Set();
  const sentTargetLabels = [];

  if (targets.includes('CONSULTANT')) {
    const advUserIds = getCaseAdvocateUserIds(caseRecord);
    if (advUserIds.length > 0) {
      advUserIds.forEach((uid) => recipientIds.add(uid));
      sentTargetLabels.push(TARGET_LABELS.CONSULTANT);
    }
  }
  if (targets.includes('PARALEGAL') && caseRecord.assignedParalegalId) {
    recipientIds.add(caseRecord.assignedParalegalId);
    sentTargetLabels.push(TARGET_LABELS.PARALEGAL);
  }

  const roleTargets = targets.filter((t) => BROADCAST_ROLES.includes(t));
  if (roleTargets.length > 0) {
    const roleUsers = await prisma.user.findMany({
      where: { role: { in: roleTargets }, isActive: true },
      select: { id: true, role: true },
    });
    const matchedRoles = new Set();
    for (const u of roleUsers) {
      recipientIds.add(u.id);
      matchedRoles.add(u.role);
    }
    for (const r of roleTargets) {
      if (matchedRoles.has(r)) sentTargetLabels.push(TARGET_LABELS[r]);
    }
  }

  if (recipientIds.size === 0) {
    return Response.json(
      { error: 'Tidak ada penerima aktif yang cocok dengan target yang dipilih (pastikan petugas/paralegal sudah ditugaskan bila dipilih).' },
      { status: 400 }
    );
  }

  const cleanNotes = String(notes || '').trim();
  const noteSuffix = cleanNotes ? ` Catatan Kepala LKBH: ${cleanNotes}` : '';

  await prisma.notification.createMany({
    data: Array.from(recipientIds).map((uid) => ({
      userId: uid,
      title: `Legal Opinion Resmi Disebarkan [${caseRecord.code}]`,
      body: `${user.name} (Kepala LKBH STHM) menyebarkan dokumen Legal Opinion "${loDoc.fileName}" untuk perkara "${caseRecord.title}". Silakan preview atau unduh pada detail perkara.${noteSuffix}`,
    })),
  });

  return Response.json({
    message: `Legal Opinion berhasil disebarkan ke ${sentTargetLabels.join(', ')} (${recipientIds.size} penerima).`,
    recipientCount: recipientIds.size,
    sentTargets: sentTargetLabels,
  });
}
