import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../lib/roles';

/**
 * POST /api/klinik-hukum/assign-practitioner
 * Penempatan Mahasiswa Praktikan Aktif (SOP-KH-01) ke perkara berjalan
 * oleh Divisi Klinik Hukum (atau Kepala LKBH) untuk membantu Advokat & Paralegal.
 */
export async function POST(request) {
  const { error } = await requireRole(['DIVISI_KLINIK_HUKUM', ...LEADERSHIP_ROLES]);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const caseId = String(body.caseId || '').trim();
  const practitionerId = String(body.practitionerId || '').trim();

  if (!caseId || !practitionerId) {
    return Response.json(
      { error: 'Pilih perkara dan mahasiswa praktikan terlebih dahulu.' },
      { status: 400 }
    );
  }

  const [caseRecord, practitioner] = await Promise.all([
    prisma.case.findUnique({
      where: { id: caseId },
      select: { id: true, code: true, title: true, status: true },
    }),
    prisma.clinicPractitioner.findUnique({
      where: { id: practitionerId },
    }),
  ]);

  if (!caseRecord) {
    return Response.json({ error: 'Perkara tidak ditemukan.' }, { status: 404 });
  }
  if (!['DITUGASKAN', 'PROSES'].includes(caseRecord.status)) {
    return Response.json(
      {
        error:
          'Tahapan terkunci untuk perkara ini: Kepala LKBH STHM harus menetapkan penugasan Petugas/Advokat terlebih dahulu sebelum Divisi Klinik Hukum menempatkan Mahasiswa Praktikan.',
      },
      { status: 400 }
    );
  }
  if (!practitioner) {
    return Response.json({ error: 'Data mahasiswa praktikan tidak ditemukan.' }, { status: 404 });
  }
  if (!['AKTIF', 'TERBEKALI'].includes(practitioner.selectionStatus)) {
    return Response.json(
      { error: 'Hanya Mahasiswa Praktikan berstatus "Selesai Pembekalan CLE" atau "Praktikan Aktif" yang dapat ditempatkan ke perkara.' },
      { status: 400 }
    );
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
    message: `Mahasiswa Praktikan ${practitioner.name} (${practitioner.nim}) berhasil ditempatkan pada perkara ${updated.code}.`,
  });
}
