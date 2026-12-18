import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { getCasePractitionerList } from '../../../../lib/caseAssignments';

/**
 * POST /api/klinik-hukum/assign-practitioner
 * Penempatan atau pelepasan lebih dari 1 Mahasiswa Praktikan (>1) ke perkara berjalan
 * setelah Advokat/Petugas ditugaskan, hingga Dossier perkara selesai (isArchived).
 * RBAC: khusus DIVISI_KLINIK_HUKUM
 */
export async function POST(request) {
  const { error } = await requireRole(['DIVISI_KLINIK_HUKUM']);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const caseId = String(body.caseId || '').trim();
  const action = String(body.action || '').trim().toUpperCase();
  const singlePractitionerId = String(body.practitionerId || '').trim();
  const rawList = Array.isArray(body.practitionerIds)
    ? body.practitionerIds
    : singlePractitionerId
    ? [singlePractitionerId]
    : [];
  const requestedIds = [...new Set(rawList.map((v) => String(v || '').trim()).filter(Boolean))];

  if (!caseId) {
    return Response.json({ error: 'Pilih perkara terlebih dahulu.' }, { status: 400 });
  }

  // Batalkan semua mahasiswa praktikan pada perkara ini
  if (action === 'CANCEL' || body.practitionerId === null) {
    const updated = await prisma.$transaction(async (tx) => {
      await tx.casePractitioner.deleteMany({ where: { caseId } });
      return tx.case.update({
        where: { id: caseId },
        data: { assignedPractitionerId: null },
        select: { id: true, code: true, assignedPractitionerId: true },
      });
    });
    return Response.json({
      case: { ...updated, practitioners: [] },
      practitioners: [],
      message: `Seluruh penugasan mahasiswa praktikan pada perkara ${updated.code} dibatalkan.`,
    });
  }

  // Lepas 1 mahasiswa praktikan tertentu dari perkara
  if (action === 'REMOVE') {
    if (!singlePractitionerId) {
      return Response.json({ error: 'ID mahasiswa praktikan wajib disertakan.' }, { status: 400 });
    }
    const updatedCase = await prisma.$transaction(async (tx) => {
      await tx.casePractitioner.deleteMany({
        where: { caseId, practitionerId: singlePractitionerId },
      });
      const remaining = await tx.casePractitioner.findMany({
        where: { caseId },
        orderBy: { createdAt: 'asc' },
      });
      const nextPrimaryId = remaining[0]?.practitionerId || null;
      return tx.case.update({
        where: { id: caseId },
        data: { assignedPractitionerId: nextPrimaryId },
        include: {
          practitioner: { select: { id: true, name: true, nim: true } },
          casePractitioners: {
            include: { practitioner: { select: { id: true, name: true, nim: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });
    });
    const practitioners = getCasePractitionerList(updatedCase);
    return Response.json({
      case: { ...updatedCase, practitioners },
      practitioners,
      message: `Mahasiswa praktikan dilepas dari perkara ${updatedCase.code}.`,
    });
  }

  // Tambah 1 atau lebih mahasiswa praktikan
  if (requestedIds.length === 0) {
    return Response.json(
      { error: 'Pilih minimal satu mahasiswa praktikan terlebih dahulu.' },
      { status: 400 }
    );
  }

  const [caseRecord, practitioners] = await Promise.all([
    prisma.case.findUnique({
      where: { id: caseId },
      include: {
        caseAdvocates: { select: { id: true } },
      },
    }),
    prisma.clinicPractitioner.findMany({
      where: { id: { in: requestedIds } },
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
  const hasAdvocate = Boolean(caseRecord.consultantId) || (caseRecord.caseAdvocates || []).length > 0;
  if (!hasAdvocate) {
    return Response.json(
      { error: 'Advokat / Petugas wajib ditugaskan terlebih dahulu sebelum mendelegasikan mahasiswa praktikan.' },
      { status: 400 }
    );
  }
  if (practitioners.length === 0) {
    return Response.json({ error: 'Data mahasiswa praktikan tidak ditemukan.' }, { status: 404 });
  }

  const uncertified = practitioners.find((p) => !p.ethicsSignedAt);
  if (uncertified) {
    return Response.json(
      { error: `Mahasiswa Praktikan ${uncertified.name} wajib menyetujui Pakta Kode Etik sebelum ditempatkan ke perkara.` },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    // Jika kasus sebelumnya hanya memakai assignedPractitionerId lama, ikut migrasikan agar tidak hilang
    if (caseRecord.assignedPractitionerId) {
      await tx.casePractitioner.createMany({
        data: [{ caseId, practitionerId: caseRecord.assignedPractitionerId }],
        skipDuplicates: true,
      });
    }

    await tx.casePractitioner.createMany({
      data: practitioners.map((p) => ({ caseId, practitionerId: p.id })),
      skipDuplicates: true,
    });

    const firstId = caseRecord.assignedPractitionerId || practitioners[0].id;
    return tx.case.update({
      where: { id: caseId },
      data: { assignedPractitionerId: firstId },
      include: {
        practitioner: { select: { id: true, name: true, nim: true } },
        casePractitioners: {
          include: { practitioner: { select: { id: true, name: true, nim: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  });

  const finalList = getCasePractitionerList(updated);
  const names = practitioners.map((p) => `${p.name} (${p.nim})`).join(', ');

  return Response.json({
    case: { ...updated, practitioners: finalList },
    practitioners: finalList,
    message: `${practitioners.length} Mahasiswa Praktikan (${names}) berhasil didelegasikan ke perkara ${updated.code}.`,
  });
}
