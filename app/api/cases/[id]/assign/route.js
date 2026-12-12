import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../../lib/roles';
import { notifyPengawas } from '../../../../../lib/pengawasNotify';

export async function PATCH(request, { params }) {
  const { user, error } = await requireRole(LEADERSHIP_ROLES);
  if (error) return error;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  // Mode 1: Update / cancel caseCategory (LITIGASI | NON_LITIGASI) or lawField (PIDANA | PERDATA)
  if (body.action === 'UPDATE_CLASSIFICATION') {
    const caseRecord = await prisma.case.findUnique({ where: { id } });
    if (!caseRecord) {
      return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
    }
    if (['SELESAI', 'DITOLAK'].includes(caseRecord.status)) {
      return Response.json({ error: 'Kasus sudah selesai atau ditolak.' }, { status: 409 });
    }

    const data = {};
    if ('caseCategory' in body) {
      if (body.caseCategory === null || body.caseCategory === '') {
        data.caseCategory = null;
      } else if (['LITIGASI', 'NON_LITIGASI'].includes(body.caseCategory)) {
        data.caseCategory = body.caseCategory;
      } else {
        return Response.json({ error: 'Kategori kasus tidak valid.' }, { status: 400 });
      }
    }
    if ('lawField' in body) {
      if (body.lawField === null || body.lawField === '') {
        data.lawField = null;
      } else if (['PIDANA', 'PERDATA'].includes(body.lawField)) {
        data.lawField = body.lawField;
      } else {
        return Response.json({ error: 'Bidang hukum tidak valid.' }, { status: 400 });
      }
    }

    const updatedCase = await prisma.case.update({
      where: { id },
      data,
      select: { id: true, code: true, caseCategory: true, lawField: true },
    });

    return Response.json({ case: updatedCase });
  }

  const consultantId = (body.consultantId || '').toString().trim();

  if (!consultantId) {
    return Response.json({ error: 'Konsultan wajib dipilih.' }, { status: 400 });
  }

  const caseRecord = await prisma.case.findUnique({ where: { id } });
  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  if (['SELESAI', 'DITOLAK'].includes(caseRecord.status)) {
    return Response.json({ error: 'Kasus sudah selesai atau ditolak, tidak bisa diganti konsultannya.' }, { status: 409 });
  }

  // Syarat wajib penugasan: PDF Surat Perintah / Surat Kuasa bertanda tangan Ketua STHM sudah dikirim Sekretaris
  if (!caseRecord.powerOfAttorneyUrl) {
    return Response.json(
      {
        error:
          'Akses penugasan terkunci. Sekretaris harus mengunggah PDF Surat Perintah / Surat Kuasa (bertanda tangan Ketua STHM) terlebih dahulu di menu Surat Tugas (SPRIN).',
      },
      { status: 400 }
    );
  }

  if (body.attachSuratTugas !== true) {
    return Response.json(
      { error: 'Kepala LKBH wajib mencantumkan file PDF Surat Perintah / Surat Kuasa sebelum menetapkan penugasan.' },
      { status: 400 }
    );
  }

  const consultantProfile = await prisma.consultantProfile.findUnique({ where: { id: consultantId } });
  if (!consultantProfile) {
    return Response.json({ error: 'Konsultan tidak valid.' }, { status: 404 });
  }

  const currentYear = new Date().getFullYear();
  const sprinSeq = Math.floor(100 + Math.random() * 900);
  const sprinNumber = (body.sprinNumber || '').trim() || caseRecord.sprinNumber || `Sprin/${sprinSeq}/X/${currentYear}/LKBH-STHM`;

  const updatedCase = await prisma.case.update({
    where: { id },
    data: {
      consultantId,
      status: 'DITUGASKAN',
      sprinNumber,
      rejectionReason: null,
    },
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: { select: { id: true, user: { select: { id: true, name: true, email: true } } } },
    },
  });

  if (body.scheduledAt) {
    await prisma.schedule.create({
      data: {
        caseId: id,
        scheduledAt: new Date(body.scheduledAt),
        mode: body.mode || 'online',
      },
    });
  }

  await prisma.notification.createMany({
    data: [
      {
        userId: updatedCase.clientId,
        title: 'Kasus ditugaskan',
        body: `Kasus ${updatedCase.code} telah ditugaskan ke ${updatedCase.consultant?.user?.name || 'konsultan'}.`,
      },
      {
        userId: consultantProfile.userId,
        title: `Penugasan Baru & Surat Tugas [${updatedCase.code}]`,
        body: `Anda ditugaskan pada perkara ${updatedCase.code}. Surat Perintah / Surat Kuasa (${sprinNumber}) telah dilampirkan dan dapat dipreview pada halaman detail kasus Anda sebagai acuan tugas.`,
      },
    ],
  });

  await notifyPengawas({
    title: `[SOP-03] Penugasan Konsultan [${updatedCase.code}]`,
    body: `Perkara ${updatedCase.code} ditugaskan kepada ${updatedCase.consultant?.user?.name || 'konsultan'}.`,
  });

  return Response.json({ case: updatedCase });
}
