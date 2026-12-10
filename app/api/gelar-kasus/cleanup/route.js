import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { LEADERSHIP_ROLES, SYSTEM_ADMIN_ROLES } from '../../../../lib/roles';
import { createBackupSnapshot } from '../../../../lib/backup';

const SIX_MONTHS_MS = 180 * 24 * 60 * 60 * 1000;

/**
 * POST /api/gelar-kasus/cleanup
 * Hapus otomatis berkala (setiap 6 bulan) khusus riwayat jadwal Gelar Kasus yang sudah memiliki Legal Opinion.
 * Selalu menjalankan backup otomatis terlebih dahulu sebelum menghapus data.
 */
export async function POST() {
  const { user, error } = await requireRole([...SYSTEM_ADMIN_ROLES, ...LEADERSHIP_ROLES, 'SEKRETARIS']);
  if (error) return error;

  const cutoff = new Date(Date.now() - SIX_MONTHS_MS);

  const candidates = await prisma.caseHearing.findMany({
    where: {
      stage: { in: ['GELAR_KASUS', 'GELAR_KASUS_SELESAI'] },
      date: { lt: cutoff },
      OR: [
        { stage: 'GELAR_KASUS_SELESAI' },
        {
          case: {
            documents: {
              some: {
                OR: [
                  { fileName: { contains: 'Legal Opinion', mode: 'insensitive' } },
                  { fileName: { contains: 'Legal_Opinion', mode: 'insensitive' } },
                ],
              },
            },
          },
        },
      ],
    },
    select: { id: true },
  });

  if (candidates.length === 0) {
    return Response.json({
      deletedCount: 0,
      message: 'Tidak ada riwayat jadwal Gelar Kasus (> 6 bulan & sudah keluar LO) yang perlu dibersihkan.',
    });
  }

  // Backup otomatis sebelum hapus
  const backup = await createBackupSnapshot({
    trigger: 'AUTO',
    createdBy: `Sistem Auto-Backup 6 Bulan (${user.name || user.role})`,
  });

  const ids = candidates.map((c) => c.id);
  const del = await prisma.caseHearing.deleteMany({
    where: { id: { in: ids } },
  });

  return Response.json({
    deletedCount: del.count,
    backupFile: backup?.fileName || null,
    message: `Backup otomatis (${backup?.fileName || 'tersimpan'}) selesai dan ${del.count} riwayat jadwal Gelar Kasus (> 6 bulan) berhasil dibersihkan.`,
  });
}
