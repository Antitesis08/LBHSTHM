import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../../lib/roles';
import { notifyPengawas } from '../../../../../lib/pengawasNotify';

function isLitigasiProfile(p) {
  const hay = `${p?.division || ''} ${p?.type || ''} ${(p?.specialization || []).join(' ')}`.toUpperCase();
  return hay.includes('LITIGASI') && !hay.includes('NON_LITIGASI') && !hay.includes('NON-LITIGASI');
}

export async function PATCH(request, { params }) {
  const { error } = await requireRole(LEADERSHIP_ROLES);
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
      } else {
        const cleanedField = String(body.lawField).trim();
        if (cleanedField.length < 2 || cleanedField.length > 100) {
          return Response.json(
            { error: 'Bidang hukum wajib diisi minimal 2 karakter (maksimal 100 karakter).' },
            { status: 400 }
          );
        }
        data.lawField = cleanedField;
      }
    }

    const updatedCase = await prisma.case.update({
      where: { id },
      data,
      select: { id: true, code: true, caseCategory: true, lawField: true },
    });

    return Response.json({ case: updatedCase });
  }

  // Mode 2: Multi-Advokat assignment (`consultantIds` array or fallback single `consultantId`)
  const rawIds = Array.isArray(body.consultantIds)
    ? body.consultantIds
    : body.consultantId
    ? [body.consultantId]
    : [];
  const requestedIds = [...new Set(rawIds.map((v) => String(v || '').trim()).filter(Boolean))];

  if (requestedIds.length === 0) {
    return Response.json({ error: 'Pilih minimal satu Advokat / Petugas pendamping.' }, { status: 400 });
  }

  const caseRecord = await prisma.case.findUnique({ where: { id } });
  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  if (['SELESAI', 'DITOLAK'].includes(caseRecord.status)) {
    return Response.json({ error: 'Kasus sudah selesai atau ditolak, tidak bisa diubah tim advokatnya.' }, { status: 409 });
  }

  // Syarat wajib penugasan: PDF Surat Perintah (SPRIN) bertanda tangan Ketua STHM sudah dikirim Sekretaris
  if (!caseRecord.powerOfAttorneyUrl) {
    return Response.json(
      {
        error:
          'Akses penugasan terkunci. Sekretaris harus mengunggah PDF Surat Perintah (SPRIN) terlebih dahulu di menu Surat Perintah (SPRIN).',
      },
      { status: 400 }
    );
  }

  if (body.attachSuratTugas !== true) {
    return Response.json(
      { error: 'Kepala LKBH wajib mencantumkan file PDF Surat Perintah (SPRIN) sebelum menetapkan penugasan.' },
      { status: 400 }
    );
  }

  const consultantProfiles = await prisma.consultantProfile.findMany({
    where: { id: { in: requestedIds } },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  if (consultantProfiles.length === 0) {
    return Response.json({ error: 'Advokat / Petugas yang dipilih tidak valid.' }, { status: 404 });
  }

  // Preserve requested order while guaranteeing only valid IDs
  const profileMap = new Map(consultantProfiles.map((p) => [p.id, p]));
  const orderedProfiles = requestedIds.map((cid) => profileMap.get(cid)).filter(Boolean);
  const leadProfile = orderedProfiles[0];

  // Optional classification update (atomic with assignment / Edit Petugas)
  const classificationUpdate = {};
  if ('caseCategory' in body && body.caseCategory !== undefined) {
    if (body.caseCategory === null || body.caseCategory === '') {
      classificationUpdate.caseCategory = null;
    } else if (['LITIGASI', 'NON_LITIGASI'].includes(body.caseCategory)) {
      classificationUpdate.caseCategory = body.caseCategory;
    } else {
      return Response.json({ error: 'Kategori petugas tidak valid. Pilih Litigasi atau Non-Litigasi.' }, { status: 400 });
    }
  }
  if ('lawField' in body && body.lawField !== undefined) {
    if (body.lawField === null || body.lawField === '') {
      classificationUpdate.lawField = null;
    } else {
      const cleanedField = String(body.lawField).trim();
      if (cleanedField.length < 2 || cleanedField.length > 100) {
        return Response.json(
          { error: 'Bidang perkara wajib diisi minimal 2 karakter (maksimal 100 karakter).' },
          { status: 400 }
        );
      }
      classificationUpdate.lawField = cleanedField;
    }
  }

  // Validate consultant division matches requested caseCategory (if explicitly set)
  if (classificationUpdate.caseCategory === 'LITIGASI') {
    const mismatch = orderedProfiles.find((p) => !isLitigasiProfile(p));
    if (mismatch) {
      return Response.json(
        {
          error: `Petugas "${mismatch.user?.name || 'terpilih'}" bukan kategori Litigasi. Sesuaikan pilihan petugas dengan kategori Litigasi.`,
        },
        { status: 400 }
      );
    }
  } else if (classificationUpdate.caseCategory === 'NON_LITIGASI') {
    const mismatch = orderedProfiles.find((p) => isLitigasiProfile(p));
    if (mismatch) {
      return Response.json(
        {
          error: `Petugas "${mismatch.user?.name || 'terpilih'}" bukan kategori Non-Litigasi. Sesuaikan pilihan petugas dengan kategori Non-Litigasi.`,
        },
        { status: 400 }
      );
    }
  }

  const currentYear = new Date().getFullYear();
  const sprinSeq = Math.floor(100 + Math.random() * 900);
  const sprinNumber = (body.sprinNumber || '').trim() || caseRecord.sprinNumber || `Sprin/${sprinSeq}/X/${currentYear}/LKBH-STHM`;
  const nextStatus = ['DIAJUKAN', 'DIVERIFIKASI'].includes(caseRecord.status) ? 'DITUGASKAN' : caseRecord.status;

  const updatedCase = await prisma.$transaction(async (tx) => {
    await tx.caseAdvocate.deleteMany({ where: { caseId: id } });
    await tx.caseAdvocate.createMany({
      data: orderedProfiles.map((p) => ({
        caseId: id,
        consultantId: p.id,
      })),
      skipDuplicates: true,
    });

    return tx.case.update({
      where: { id },
      data: {
        consultantId: leadProfile.id,
        status: nextStatus,
        sprinNumber,
        rejectionReason: null,
        ...classificationUpdate,
      },
      include: {
        client: { select: { id: true, name: true, email: true } },
        consultant: { select: { id: true, user: { select: { id: true, name: true, email: true } } } },
        caseAdvocates: {
          include: {
            consultant: { select: { id: true, type: true, division: true, user: { select: { id: true, name: true, email: true } } } },
          },
        },
      },
    });
  });

  if (body.scheduledAt) {
    await prisma.schedule.create({
      data: {
        caseId: id,
        consultantId: leadProfile.id,
        scheduledAt: new Date(body.scheduledAt),
        mode: body.mode || 'online',
      },
    });
  }

  const advocateNames = orderedProfiles.map((p) => p.user?.name || 'Advokat').join(', ');

  // Notifikasi ke Klien & seluruh Advokat yang ditugaskan
  const notifications = [
    {
      userId: updatedCase.clientId,
      title: 'Advokat Pendamping Ditugaskan',
      body: `Perkara ${updatedCase.code} telah ditugaskan kepada tim advokat: ${advocateNames}.`,
    },
    ...orderedProfiles.map((p) => ({
      userId: p.userId,
      title: `Penugasan Baru & Surat Perintah (SPRIN) [${updatedCase.code}]`,
      body: `Anda ditugaskan bersama tim (${advocateNames}) pada perkara ${updatedCase.code}. Surat Perintah (SPRIN) (${sprinNumber}) telah dilampirkan pada halaman detail kasus Anda.`,
    })),
  ];

  // Notifikasi otomatis ke Divisi Klinik Hukum agar segera mendelegasikan Mahasiswa Praktikan
  const klinikUsers = await prisma.user.findMany({
    where: { role: 'DIVISI_KLINIK_HUKUM', isActive: true },
    select: { id: true },
  });

  klinikUsers.forEach((ku) => {
    notifications.push({
      userId: ku.id,
      title: `Tugaskan Mahasiswa Praktikan — Perkara Berjalan [${updatedCase.code}]`,
      body: `Advokat (${advocateNames}) telah ditugaskan pada perkara "${updatedCase.title}" dan perkara kini berjalan. Silakan delegasikan mahasiswa praktikan (dapat lebih dari 1 mahasiswa) melalui menu Praktikan.`,
    });
  });

  await prisma.notification.createMany({ data: notifications });

  await notifyPengawas({
    title: `[SOP-03] Penugasan Tim Advokat [${updatedCase.code}]`,
    body: `Perkara ${updatedCase.code} ditugaskan kepada: ${advocateNames}.`,
  });

  return Response.json({ case: updatedCase, advocates: orderedProfiles });
}
