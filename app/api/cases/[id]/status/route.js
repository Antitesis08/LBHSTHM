import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES, isAdvocateRole } from '../../../../../lib/roles';
import { isAdvocateAssignedToCase } from '../../../../../lib/caseAssignments';
import { validateSafeText } from '../../../../../lib/inputSanitizer';

const VALID_TRANSITIONS = {
  DIAJUKAN: ['DIVERIFIKASI', 'DITUGASKAN', 'DITOLAK'],
  DIVERIFIKASI: ['DITUGASKAN', 'DITOLAK'],
  DITUGASKAN: ['PROSES', 'DITOLAK'],
  PROSES: ['SELESAI', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'DITOLAK'],
  MENUNGGU_DOKUMEN: ['PROSES', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI', 'DITOLAK'],
  MENUNGGU_VERIFIKASI_SEKRETARIS: ['SELESAI', 'PROSES', 'DITOLAK'],
};

const ALLOWED_STATUSES = ['DIVERIFIKASI', 'DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI', 'DITOLAK'];

export async function PATCH(request, { params }) {
  const { user, error } = await requireRole([...LEADERSHIP_ROLES, ...ADVOCATE_ROLES, 'SEKRETARIS']);
  if (error) return error;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  // If only updating registrationNumber (SOP-01 Buku Induk)
  if (body.registrationNumber && !body.status) {
    const updatedCase = await prisma.case.update({
      where: { id },
      data: { registrationNumber: body.registrationNumber },
    });
    return Response.json({ case: updatedCase });
  }

  const status = body.status;

  if (!status || !ALLOWED_STATUSES.includes(status)) {
    return Response.json({ error: 'Status tidak valid.' }, { status: 400 });
  }

  const caseRecord = await prisma.case.findUnique({ 
    where: { id },
    include: {
      consultant: {
        include: { user: true }
      },
      caseAdvocates: {
        include: { consultant: { select: { userId: true } } },
      },
    }
  });
  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  // RBAC: Consultant only can update to PROSES, MENUNGGU_DOKUMEN, SELESAI for assigned cases
  if (isAdvocateRole(user.role)) {
    if (!isAdvocateAssignedToCase(caseRecord, user.id)) {
      return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
    }
    if (!['PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'].includes(status)) {
      return Response.json({ error: 'Petugas hanya dapat memperbarui status pelaksanaan kasus.' }, { status: 403 });
    }
  }

  if (!VALID_TRANSITIONS[caseRecord.status]?.includes(status)) {
    return Response.json({ error: `Transisi dari ${caseRecord.status} ke ${status} tidak diizinkan.` }, { status: 409 });
  }

  if (status === 'DITOLAK') {
    const reason = (body.reason || '').toString().trim();
    const reasonErr = validateSafeText(reason, { label: 'Alasan penolakan', minLength: 10 });
    if (reasonErr) {
      return Response.json({ error: reasonErr }, { status: 400 });
    }
  }

  const updatedCase = await prisma.$transaction(async (tx) => {
    const updateData = {
      status,
      rejectionReason: status === 'DITOLAK' ? (body.reason || '').toString().trim() : null,
    };
    if (body.serviceType) {
      updateData.serviceType = body.serviceType;
    }

    const updated = await tx.case.update({
      where: { id },
      data: updateData,
    });

    if (status === 'DITOLAK') {
      await tx.schedule.deleteMany({ where: { caseId: id } });
    }

    return updated;
  });

  if (status === 'DIVERIFIKASI') {
    await prisma.notification.create({
      data: {
        userId: caseRecord.clientId,
        title: 'Permohonan Disetujui (ACC)',
        body: `Permohonan Anda [${updatedCase.code}] telah disetujui (ACC) hasil rapat LBH STHM. Dokumen Legal Opinion telah diterbitkan.`,
      },
    });
  } else if (status === 'DITUGASKAN' && caseRecord.consultantId) {
    const consultantName = caseRecord.consultant?.user?.name || 'petugas';
    await prisma.notification.create({
      data: {
        userId: caseRecord.clientId,
        title: 'Petugas Ditugaskan',
        body: `Kasus Anda [${updatedCase.code}] telah ditugaskan ke ${consultantName}.`,
      },
    });
  } else if (status === 'DITOLAK') {
    await prisma.notification.create({
      data: {
        userId: caseRecord.clientId,
        title: 'Permohonan Ditolak',
        body: `Permohonan [${updatedCase.code}] belum dapat disetujui. Catatan rapat: ${(body.reason || '').toString().trim()}`,
      },
    });
  }

  return Response.json({ case: updatedCase });
}
