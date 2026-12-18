import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../../lib/roles';
import { notifyPengawas } from '../../../../../lib/pengawasNotify';
import { getCaseAdvocateUserIds } from '../../../../../lib/caseAssignments';

/**
 * POST /api/cases/:id/dossier
 * Verifikasi Akhir & Dossier oleh Sekretaris setelah berkas dianonimisasi Divisi Klinik Hukum:
 * - action: 'APPROVE' (default) -> ACC penyelesaian perkara (SELESAI), terbitkan nomor Dossier, arsipkan & sinkron ke LPPM STHM
 * - action: 'REQUEST_REVISION' -> Kembalikan ke Divisi Klinik Hukum untuk perbaikan anonimisasi/kajian
 * - action: 'RETURN_TO_CONSULTANT' -> Kembalikan ke Petugas (status PROSES) jika berkas penanganan perlu diperbaiki
 * RBAC: SEKRETARIS atau LEADERSHIP_ROLES
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['SEKRETARIS', ...LEADERSHIP_ROLES]);
  if (error) return error;

  const { id: caseId } = await params;
  const body = await request.json().catch(() => ({}));
  const action = String(body.action || 'APPROVE').toUpperCase();

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      client: true,
      consultant: {
        select: {
          userId: true,
          user: { select: { id: true, name: true } },
        },
      },
      caseAdvocates: {
        include: { consultant: { select: { userId: true } } },
      },
      clinicLppmReport: true,
      documents: { where: { isAnonymized: true }, select: { id: true } },
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  if (action === 'RETURN_TO_CONSULTANT') {
    const reviewNotes = String(body.reviewNotes || '').trim();
    if (reviewNotes.length < 5) {
      return Response.json(
        { error: 'Catatan alasan pengembalian ke Petugas wajib diisi (minimal 5 karakter).' },
        { status: 400 }
      );
    }

    const updatedCase = await prisma.case.update({
      where: { id: caseId },
      data: {
        status: 'PROSES',
        closingRejectionReason: reviewNotes,
      },
    });

    if (caseRecord.clinicLppmReport) {
      await prisma.clinicLppmReport.update({
        where: { id: caseRecord.clinicLppmReport.id },
        data: {
          syncStatus: 'PERLU_PERBAIKAN',
          reviewNotes: `[Dikembalikan ke Petugas] ${reviewNotes}`,
          reviewedById: user.id,
          reviewedAt: new Date(),
        },
      });
    }

    const notifications = [];
    getCaseAdvocateUserIds(caseRecord).forEach((uid) => {
      notifications.push({
        userId: uid,
        title: `Perbaikan Berkas Penyelesaian [${caseRecord.code}]`,
        body: `Sekretaris LKBH mengembalikan berkas penyelesaian perkara ${caseRecord.code} ke tahap PROSES: "${reviewNotes}".`,
      });
    });

    const klinikUsers = await prisma.user.findMany({
      where: { role: 'DIVISI_KLINIK_HUKUM', isActive: true },
      select: { id: true },
    });
    klinikUsers.forEach((k) => {
      notifications.push({
        userId: k.id,
        title: `Perkara Dikembalikan ke Petugas [${caseRecord.code}]`,
        body: `Sekretaris mengembalikan perkara ${caseRecord.code} kepada Petugas untuk perbaikan berkas: "${reviewNotes}".`,
      });
    });

    if (notifications.length > 0) {
      await prisma.notification.createMany({ data: notifications });
    }

    await notifyPengawas({
      title: `[SOP-05/06] Berkas Dikembalikan ke Petugas [${caseRecord.code}]`,
      body: `Sekretaris mengembalikan perkara "${caseRecord.title}" ke Petugas untuk perbaikan berkas. Catatan: "${reviewNotes}".`,
    });

    return Response.json({
      case: updatedCase,
      message: `Perkara ${caseRecord.code} dikembalikan ke Petugas (status PROSES) untuk perbaikan berkas.`,
    });
  }

  if (!caseRecord.clinicLppmReport) {
    return Response.json(
      { error: 'Perkara belum dikirimkan dokumen anonimisasi oleh Divisi Klinik Hukum.' },
      { status: 400 }
    );
  }

  if (action === 'REQUEST_REVISION') {
    const reviewNotes = String(body.reviewNotes || '').trim();
    if (reviewNotes.length < 5) {
      return Response.json(
        { error: 'Catatan perbaikan untuk Divisi Klinik Hukum wajib diisi (minimal 5 karakter).' },
        { status: 400 }
      );
    }

    const updatedReport = await prisma.clinicLppmReport.update({
      where: { id: caseRecord.clinicLppmReport.id },
      data: {
        syncStatus: 'PERLU_PERBAIKAN',
        reviewNotes,
        reviewedById: user.id,
        reviewedAt: new Date(),
      },
    });

    const klinikUsers = await prisma.user.findMany({
      where: { role: 'DIVISI_KLINIK_HUKUM', isActive: true },
      select: { id: true },
    });
    if (klinikUsers.length > 0) {
      await prisma.notification.createMany({
        data: klinikUsers.map((k) => ({
          userId: k.id,
          title: `Perbaikan Anonimisasi Dossier [${caseRecord.code}]`,
          body: `Sekretaris meminta perbaikan dokumen anonimisasi perkara ${caseRecord.code}: "${reviewNotes}".`,
        })),
      });
    }

    return Response.json({
      report: updatedReport,
      message: `Permintaan perbaikan untuk perkara ${caseRecord.code} dikembalikan ke Divisi Klinik Hukum.`,
    });
  }

  // APPROVE -> ACC Penyelesaian & Terbitkan Dossier + Masuk Data LPPM
  const dossierNumber = (body.dossierNumber || '').toString().trim();
  if (dossierNumber.length < 5) {
    return Response.json(
      { error: 'Nomor Dossier wajib diisi secara manual oleh Sekretaris (minimal 5 karakter).' },
      { status: 400 }
    );
  }

  const duplicate = await prisma.case.findFirst({
    where: {
      dossierNumber,
      NOT: { id: caseId },
    },
    select: { code: true },
  });
  if (duplicate) {
    return Response.json(
      { error: `Nomor Dossier "${dossierNumber}" sudah digunakan pada perkara ${duplicate.code}.` },
      { status: 409 }
    );
  }

  const now = new Date();
  const [updatedCase, updatedReport] = await prisma.$transaction([
    prisma.case.update({
      where: { id: caseId },
      data: {
        dossierNumber,
        isArchived: true,
        archivedAt: now,
        status: 'SELESAI',
        closingApprovedAt: caseRecord.closingApprovedAt || now,
        closingApprovedById: caseRecord.closingApprovedById || user.id,
        closingRejectionReason: null,
      },
      include: {
        client: { select: { id: true, name: true, email: true } },
        consultant: { select: { division: true, user: { select: { name: true } } } },
        documents: true,
        hearings: true,
      },
    }),
    prisma.clinicLppmReport.update({
      where: { id: caseRecord.clinicLppmReport.id },
      data: {
        syncStatus: 'SYNCED_LPPM',
        syncedAt: now,
        reviewNotes: null,
        reviewedById: user.id,
        reviewedAt: now,
      },
    }),
  ]);

  const klinikUsers = await prisma.user.findMany({
    where: { role: 'DIVISI_KLINIK_HUKUM', isActive: true },
    select: { id: true },
  });

  const approvalNotifs = [
    {
      userId: caseRecord.clientId,
      title: 'Perkara Selesai & Diarsipkan (Dossier Resmi)',
      body: `Penanganan perkara ${caseRecord.code} telah disetujui (ACC) dan resmi diarsipkan ke dalam Buku Induk Dossier LKBH STHM (${dossierNumber}).`,
    },
    ...klinikUsers.map((k) => ({
      userId: k.id,
      title: `Dossier Di-ACC & Masuk LPPM [${caseRecord.code}]`,
      body: `Dokumen anonimisasi perkara ${caseRecord.code} telah di-ACC Sekretaris (${dossierNumber}) dan tersinkron ke data LPPM STHM.`,
    })),
  ];

  getCaseAdvocateUserIds(caseRecord).forEach((uid) => {
    approvalNotifs.push({
      userId: uid,
      title: `Berkas Disetujui (ACC) & Masuk Dossier [${caseRecord.code}]`,
      body: `Perkara ${caseRecord.code} telah resmi disetujui (ACC) dan diarsipkan dalam Dossier (${dossierNumber}).`,
    });
  });

  await prisma.notification.createMany({ data: approvalNotifs });

  await notifyPengawas({
    title: `[SOP-06 Dossier] Perkara Di-ACC & Masuk LPPM [${caseRecord.code}]`,
    body: `Perkara "${caseRecord.title}" telah di-ACC Sekretaris (${dossierNumber}) dan masuk data LPPM STHM.`,
  });

  return Response.json({
    case: updatedCase,
    report: updatedReport,
    dossierNumber,
    message: `Perkara resmi SELESAI, Dossier (${dossierNumber}) di-ACC dan masuk data LPPM STHM.`,
  });
}
