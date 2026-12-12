import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';

/**
 * POST /api/klinik-hukum/assign-practitioner
 * Penempatan atau pembatalan Mahasiswa Praktikan ke perkara berjalan
 * setelah Petugas & Paralegal ditugaskan, hingga Dossier perkara selesai (isArchived).
 * RBAC: khusus DIVISI_KLINIK_HUKUM
 */
export async function POST(request) {
  const { error } = await requireRole(['DIVISI_KLINIK_HUKUM']);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const caseId = String(body.caseId || '').trim();
  const practitionerId = String(body.practitionerId || '').trim();
  const action = String(body.action || '').trim();

  if (!caseId) {
    return Response.json({ error: 'Pilih perkara terlebih dahulu.' }, { status: 400 });
  }

  if (action === 'CANCEL' || body.practitionerId === null) {
    const updated = await prisma.case.update({
      where: { id: caseId },
      data: { assignedPractitionerId: null },
      select: { id: true, code: true, assignedPractitionerId: true },
    });
    return Response.json({
      case: { ...updated, practitioner: null },
      message: `Penempatan mahasiswa praktikan pada perkara ${updated.code} dibatalkan.`,
    });
  }

  if (!practitionerId) {
    return Response.json(
      { error: 'Pilih perkara dan mahasiswa praktikan terlebih dahulu.' },
      { status: 400 }
    );
  }

  const [caseRecord, practitioner] = await Promise.all([
    prisma.case.findUnique({
      where: { id: caseId },
      select: {
        id: true,
        code: true,
        title: true,
        status: true,
        isArchived: true,
        consultantId: true,
        assignedParalegalId: true,
      },
    }),
    prisma.clinicPractitioner.findUnique({
      where: { id: practitionerId },
    }),
  ]);

  if (!caseRecord) {
    return Response.json({ error: 'Perkara tidak ditemukan.' }, { status: 404 });
  }
  if (caseRecord.isArchived || caseRecord.status === 'DITOLAK') {
    return Response.json(
      { error: 'Dossier perkara ini sudah selesai atau perkara ditolak sehingga tidak dapat didelegasikan lagi.' },
      { status: 400 }
    );
  }
  if (!caseRecord.consultantId || !caseRecord.assignedParalegalId) {
    return Response.json(
      { error: 'Petugas dan Paralegal wajib ditugaskan terlebih dahulu sebelum mendelegasikan mahasiswa praktikan.' },
      { status: 400 }
    );
  }
  if (!practitioner) {
    return Response.json({ error: 'Data mahasiswa praktikan tidak ditemukan.' }, { status: 404 });
  }
  if (!practitioner.ethicsSignedAt) {
    return Response.json(
      { error: 'Mahasiswa Praktikan wajib menyetujui Pakta Kode Etik (6 Larangan Keras) sebelum ditempatkan ke perkara.' },
      { status: 400 }
    );
  }

  const updated = await prisma.case.update({
    where: { id: caseId },
    data: { assignedPractitionerId: practitionerId },
    include: {
      practitioner: { select: { id: true, name: true, nim: true } },
    },
  });

  return Response.json({
    case: updated,
    message: `Mahasiswa Praktikan ${practitioner.name} (${practitioner.nim}) berhasil didelegasikan ke perkara ${updated.code}.`,
  });
}
