import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { notifyPengawas } from '../../../../../lib/pengawasNotify';
import { validateSafeText } from '../../../../../lib/inputSanitizer';
import { formatRevisionReason } from '../../../../../lib/docRevisionHelper';

/**
 * POST /api/cases/:id/validate-docs
 * Validasi kelengkapan & kesesuaian berkas permohonan klien oleh SEKRETARIS
 * - decision = 'VALID': status DIVERIFIKASI, kirim notifikasi ke KEPALA_LKBH (penentuan Litigasi/Non-Litigasi dilakukan setelah Gelar Kasus)
 * - decision = 'INVALID': status MENUNGGU_DOKUMEN, kirim pesan kekurangan/kesalahan dokumen ke Klien
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['SEKRETARIS']);
  if (error) return error;

  const { id: caseId } = await params;
  const body = await request.json().catch(() => ({}));
  const { decision, notes, flaggedFiles } = body;

  if (!['VALID', 'INVALID'].includes(decision)) {
    return Response.json({ error: 'Keputusan validasi harus VALID atau INVALID.' }, { status: 400 });
  }

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: { client: { select: { id: true, name: true, email: true } } },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  if (decision === 'INVALID') {
    const notesErr = validateSafeText(notes, { label: 'Pesan kekurangan dokumen', minLength: 10 });
    if (notesErr) {
      return Response.json({ error: notesErr }, { status: 400 });
    }
  }

  if (decision === 'VALID') {
    if (!caseRecord.invitationNumber || caseRecord.invitationNumber.trim().length < 5) {
      return Response.json(
        { error: 'Wajib menyimpan Nomor Surat Undangan Gelar Kasus terlebih dahulu sebelum melakukan ACC dokumen.' },
        { status: 400 }
      );
    }
    if (Array.isArray(flaggedFiles) && flaggedFiles.length > 0) {
      return Response.json(
        { error: 'Tidak dapat mengirim ke Ketua LKBH karena masih ada berkas yang dicentang perlu revisi/kurang.' },
        { status: 400 }
      );
    }
    const updatedCase = await prisma.case.update({
      where: { id: caseId },
      data: {
        status: 'DIVERIFIKASI',
        rejectionReason: null,
        registrationNumber: caseRecord.registrationNumber || `REG-${Date.now().toString().slice(-4)}/LKBH-STHM/${new Date().getFullYear()}`,
      },
    });

    // Notifikasi ke Kepala LKBH agar memutuskan apakah diadakan Gelar Kasus (BAGK)
    const kepalaUsers = await prisma.user.findMany({
      where: { role: 'KEPALA_LKBH', isActive: true },
      select: { id: true },
    });

    if (kepalaUsers.length > 0) {
      await prisma.notification.createMany({
        data: kepalaUsers.map((k) => ({
          userId: k.id,
          title: `Berkas Tervalidasi Sekretaris [${caseRecord.code}]`,
          body: `Berkas permohonan "${caseRecord.title}" dinyatakan lengkap dan sesuai oleh Sekretaris. Menunggu keputusan ACC & Agenda Gelar Kasus dari Kepala LKBH.`,
        })),
      });
    }

    // Notifikasi ke Klien
    await prisma.notification.create({
      data: {
        userId: caseRecord.clientId,
        title: `Berkas Permohonan Sesuai [${caseRecord.code}]`,
        body: `Dokumen Anda telah divalidasi Sekretaris dan diteruskan ke Kepala LKBH STHM untuk keputusan gelar kasus.`,
      },
    });

    // Notifikasi ke Dewan Pengawas (SOP-01 Administrasi Sesuai)
    await notifyPengawas({
      title: `[SOP-01 Sesuai] Validasi Administrasi [${caseRecord.code}]`,
      body: `Sekretaris menyatakan berkas "${caseRecord.title}" SESUAI dan meneruskannya ke Kepala LKBH untuk tahapan Gelar Kasus.`,
    });

    return Response.json({ case: updatedCase, message: 'Berkas dinyatakan sesuai dan dikirim ke Kepala LKBH.' });
  }

  // decision === 'INVALID'
  const reason = (notes || '').trim();
  if (!reason) {
    return Response.json({ error: 'Pesan kekurangan atau kesalahan dokumen wajib diisi agar klien mengetahuinya.' }, { status: 400 });
  }

  const cleanFlagged = Array.isArray(flaggedFiles)
    ? flaggedFiles.map((f) => String(f || '').trim()).filter(Boolean)
    : [];
  const storedReason = formatRevisionReason(cleanFlagged, reason);
  const filesSummary = cleanFlagged.length > 0 ? ` Berkas yang perlu direvisi/dilengkapi: ${cleanFlagged.join(', ')}.` : '';

  const updatedCase = await prisma.case.update({
    where: { id: caseId },
    data: {
      status: 'MENUNGGU_DOKUMEN',
      rejectionReason: storedReason,
    },
  });

  await prisma.notification.create({
    data: {
      userId: caseRecord.clientId,
      title: `Data / Berkas Pengajuan Tidak Sesuai [${caseRecord.code}]`,
      body: `Sekretaris mengembalikan permohonan Anda untuk direvisi.${filesSummary} Catatan Sekretaris: ${reason}`,
    },
  });

  // Notifikasi ke Dewan Pengawas (SOP-01 Administrasi Tidak Sesuai)
  await notifyPengawas({
    title: `[SOP-01 Tidak Sesuai] Berkas Dikembalikan [${caseRecord.code}]`,
    body: `Sekretaris menyatakan berkas "${caseRecord.title}" TIDAK SESUAI / kurang lengkap dan mengembalikannya ke klien.${filesSummary} Catatan: ${reason}`,
  });

  return Response.json({ case: updatedCase, message: 'Pesan revisi berkas telah dikirim ke klien dan kasus menunggu perbaikan dokumen.' });
}
