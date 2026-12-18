import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../../lib/roles';
import { notifyPengawas } from '../../../../../lib/pengawasNotify';

/**
 * POST /api/gelar-kasus/:id/complete
 * Kepala LKBH menyatakan Gelar Kasus telah SELESAI setelah mengunggah PDF Legal Opinion yang sudah
 * ditandatangani Ketua STHM secara offline, lalu menyebarkannya ke seluruh pengguna LKBH.
 * RBAC: khusus KEPALA_LKBH
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(LEADERSHIP_ROLES);
  if (error) return error;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const { recipientIds } = body;

  const hearing = await prisma.caseHearing.findUnique({
    where: { id },
    include: { case: { select: { id: true, code: true, title: true } } },
  });

  if (!hearing || !hearing.stage?.startsWith('GELAR_KASUS')) {
    return Response.json({ error: 'Jadwal gelar kasus tidak ditemukan.' }, { status: 404 });
  }

  if (hearing.stage !== 'GELAR_KASUS_LO_SIGNED') {
    return Response.json(
      {
        error:
          hearing.stage === 'GELAR_KASUS_LO_SENT'
            ? 'Unggah terlebih dahulu file PDF Legal Opinion yang sudah ditandatangani Ketua STHM / Pembina STHM sebelum menyebarkan dan menyelesaikan Gelar Kasus.'
            : 'Dokumen Legal Opinion belum siap untuk disebarkan.',
      },
      { status: 400 }
    );
  }

  if (!hearing.documentName || !hearing.documentName.includes('||')) {
    return Response.json(
      { error: 'Legal Opinion PDF belum tersedia.' },
      { status: 400 }
    );
  }

  const [loFileName] = hearing.documentName.split('||');

  // Ambil daftar pejabat yang diundang sebelumnya dari documentUrl
  const rawMeta = hearing.documentUrl || '';
  const invitedPart = rawMeta.split('|').find((p) => p.startsWith('invited:')) || '';

  const allInternalUsers = await prisma.user.findMany({
    where: {
      role: { notIn: ['CUSTOMER', 'SUPER_ADMIN'] },
      isActive: true,
    },
    select: { id: true, name: true, email: true, role: true },
  });

  const targetIds = Array.isArray(recipientIds) && recipientIds.length > 0
    ? recipientIds
    : allInternalUsers.map((u) => u.id);

  const recipients = allInternalUsers.filter((u) => targetIds.includes(u.id));

  const sharedPart = `lo_shared:${recipients.map((r) => r.id).join(',')}`;
  const nextDocUrl = invitedPart ? `${invitedPart}|${sharedPart}` : sharedPart;

  const updated = await prisma.caseHearing.update({
    where: { id },
    data: {
      stage: 'GELAR_KASUS_SELESAI',
      documentUrl: nextDocUrl,
    },
  });

  // Kirim notifikasi ke seluruh pejabat terpilih bahwa Gelar Kasus SELESAI & Legal Opinion tersedia
  if (recipients.length > 0) {
    await prisma.notification.createMany({
      data: recipients.map((r) => ({
        userId: r.id,
        title: `Gelar Kasus Selesai & Legal Opinion Dibagikan [${hearing.case.code}]`,
        body: `${user.name} (Kepala LKBH) menyatakan Gelar Kasus perkara "${hearing.case.title}" telah SELESAI dan membagikan dokumen Legal Opinion "${loFileName}".`,
      })),
    });
  }

  // Pastikan Dewan Pengawas juga mendapat update SOP-02 jika belum termasuk
  const hasPengawas = recipients.some((r) => r.role === 'PENGAWAS');
  if (!hasPengawas) {
    await notifyPengawas({
      title: `[SOP-02 Selesai] Gelar Kasus Selesai [${hearing.case.code}]`,
      body: `Kepala LKBH telah menyatakan Gelar Kasus "${hearing.case.title}" selesai dan menyebarkan Legal Opinion "${loFileName}" ke ${recipients.length} pengguna LKBH.`,
    });
  }

  return Response.json({
    message: `Gelar Kasus dinyatakan SELESAI dan Legal Opinion berhasil disebarkan ke ${recipients.length} pengguna LKBH.`,
    hearing: updated,
    sharedCount: recipients.length,
  });
}
