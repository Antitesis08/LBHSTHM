import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES, isAdvocateRole } from '../../../../../lib/roles';
import { isAdvocateAssignedToCase } from '../../../../../lib/caseAssignments';
import { validateSafeText } from '../../../../../lib/inputSanitizer';

/**
 * PATCH /api/cases/:id/process
 * Digunakan oleh konsultan untuk memperbarui proses penanganan hukum:
 * - Menyimpan catatan rekomendasi & arahan konsultasi
 * - Memperbarui tahapan beracara (litigationStage)
 * - Menyimpan link Surat Kuasa Khusus
 * - Memperbarui status ke 'PROSES' atau 'SELESAI'
 */
export async function PATCH(request, { params }) {
  const { user, error } = await requireRole([...ADVOCATE_ROLES, ...LEADERSHIP_ROLES]);
  if (error) return error;

  const { id: caseId } = await params;
  const body = await request.json().catch(() => ({}));

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: true,
      caseAdvocates: { include: { consultant: { select: { userId: true } } } },
      client: true,
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  if (isAdvocateRole(user.role) && !isAdvocateAssignedToCase(caseRecord, user.id)) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  const updateData = {};

  if (body.consultationNotes !== undefined) {
    const notesErr = validateSafeText(body.consultationNotes, {
      label: 'Catatan rekomendasi petugas',
      minLength: 20,
    });
    if (notesErr) {
      return Response.json({ error: notesErr }, { status: 400 });
    }
    updateData.consultationNotes = body.consultationNotes.trim();
    // Otomatis ubah status ke PROSES jika sebelumnya DITUGASKAN
    if (caseRecord.status === 'DITUGASKAN') {
      updateData.status = 'PROSES';
    }
  }

  if (body.litigationStage !== undefined) {
    updateData.litigationStage = body.litigationStage;
    if (caseRecord.status === 'DITUGASKAN') {
      updateData.status = 'PROSES';
    }
  }

  if (body.powerOfAttorneyUrl !== undefined) {
    updateData.powerOfAttorneyUrl = body.powerOfAttorneyUrl;
    if (caseRecord.status === 'DITUGASKAN') {
      updateData.status = 'PROSES';
    }
  }

  if (body.status !== undefined) {
    if (body.status === 'SELESAI' && isAdvocateRole(user.role)) {
      return Response.json({
        error: 'Penyelesaian perkara oleh petugas wajib melalui pengunggahan dokumen hasil dan verifikasi Sekretaris LKBH.'
      }, { status: 400 });
    }
    if (!['DITUGASKAN', 'PROSES', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'].includes(body.status)) {
      return Response.json({ error: 'Status tidak valid.' }, { status: 400 });
    }
    updateData.status = body.status;
  }

  const updatedCase = await prisma.case.update({
    where: { id: caseId },
    data: updateData,
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: {
        include: { user: { select: { name: true, email: true } } },
      },
      hearings: { orderBy: { date: 'asc' } },
      documents: { orderBy: { createdAt: 'desc' } },
    },
  });

  // Notifikasi ke klien jika ada arahan konsultasi baru atau kasus selesai
  if (body.consultationNotes && caseRecord.consultationNotes !== body.consultationNotes) {
    await prisma.notification.create({
      data: {
        userId: caseRecord.clientId,
        title: 'Arahan Konsultasi Hukum Baru',
        body: `Petugas ${caseRecord.consultant?.user?.name || 'LBH'} telah memberikan catatan rekomendasi hukum baru untuk perkara Anda.`,
      },
    });
  }

  if (body.status === 'SELESAI') {
    await prisma.notification.create({
      data: {
        userId: caseRecord.clientId,
        title: 'Penanganan Perkara Selesai',
        body: `Penanganan perkara ${caseRecord.code} telah diselesaikan secara tuntas oleh tim hukum LKBH STHM.`,
      },
    });
  }

  return Response.json({ case: updatedCase });
}
