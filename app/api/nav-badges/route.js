import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { ALL_ROLES, isAdvocateRole } from '../../../lib/roles';

/**
 * Menghitung jumlah KLIEN UNIK (clientId) yang memiliki perkara butuh aksi.
 * 1 angka di sidebar = 1 klien yang masih memiliki perkara perlu tindakan.
 */
async function countDistinctCaseClients(where) {
  const rows = await prisma.case.findMany({
    where,
    select: { clientId: true },
    distinct: ['clientId'],
  });
  return rows.length;
}

/**
 * Menghitung jumlah KLIEN UNIK (case.clientId) dari jadwal/sidang yang butuh aksi.
 */
async function countDistinctHearingClients(where) {
  const rows = await prisma.caseHearing.findMany({
    where,
    select: { case: { select: { clientId: true } } },
  });
  return new Set(rows.map((r) => r.case?.clientId).filter(Boolean)).size;
}

/**
 * GET /api/nav-badges
 * Menghitung jumlah klien yang memiliki aksi belum selesai pada tiap menu navigasi.
 */
export async function GET() {
  const { user, error } = await requireRole(ALL_ROLES);
  if (error) return error;

  const badges = {};

  try {
    if (user.role === 'SEKRETARIS') {
      const [validasiCount, sprinCount, verifikasiCount, dossierCount, gelarCount] = await Promise.all([
        countDistinctCaseClients({ status: 'DIAJUKAN' }),
        countDistinctCaseClients({ status: 'DIVERIFIKASI', powerOfAttorneyUrl: null }),
        countDistinctCaseClients({ status: 'MENUNGGU_VERIFIKASI_SEKRETARIS' }),
        countDistinctCaseClients({ status: 'SELESAI', isArchived: false }),
        countDistinctHearingClients({ stage: 'GELAR_KASUS' }),
      ]);

      badges['/sekretaris/gelar-kasus'] = validasiCount;
      badges['/sekretaris/surat-tugas'] = sprinCount;
      badges['/sekretaris/verifikasi'] = verifikasiCount;
      badges['/sekretaris/dossier'] = dossierCount;
      badges['/jadwal-gelar-kasus'] = gelarCount;
    } else if (user.role === 'KEPALA_LKBH') {
      const [manajemenCount, bagkCount, gelarLoCount] = await Promise.all([
        countDistinctCaseClients({ status: { notIn: ['SELESAI', 'DITOLAK'] } }),
        countDistinctCaseClients({ status: 'DIVERIFIKASI', bagkNumber: null }),
        countDistinctHearingClients({ stage: 'GELAR_KASUS_LO_SENT' }),
      ]);

      badges['/admin/kasus'] = manajemenCount;
      badges['/admin/gelar-kasus'] = bagkCount;
      badges['/jadwal-gelar-kasus'] = gelarLoCount;
    } else if (isAdvocateRole(user.role)) {
      const profile = await prisma.consultantProfile.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });

      const [activeCasesCount, gelarActiveCount] = await Promise.all([
        profile
          ? countDistinctCaseClients({
              consultantId: profile.id,
              status: { in: ['DITUGASKAN', 'PROSES'] },
            })
          : 0,
        countDistinctHearingClients({
          stage: { in: ['GELAR_KASUS', 'GELAR_KASUS_LO_SENT'] },
        }),
      ]);

      badges['/consultant/kasus'] = activeCasesCount;
      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    } else if (user.role === 'PARALEGAL') {
      const [assignedCasesCount, emptyObsCount, gelarActiveCount] = await Promise.all([
        countDistinctCaseClients({
          assignedParalegalId: user.id,
          status: { in: ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN'] },
        }),
        countDistinctHearingClients({
          case: { assignedParalegalId: user.id },
          NOT: { stage: { startsWith: 'GELAR_KASUS' } },
          OR: [{ notes: null }, { notes: '' }],
        }),
        countDistinctHearingClients({
          stage: { in: ['GELAR_KASUS', 'GELAR_KASUS_LO_SENT'] },
        }),
      ]);

      badges['/paralegal/dashboard'] = assignedCasesCount;
      badges['/paralegal/observasi'] = emptyObsCount;
      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    } else if (user.role === 'CUSTOMER') {
      const needFixCount = await prisma.case.count({
        where: {
          clientId: user.id,
          status: 'MENUNGGU_DOKUMEN',
        },
      });
      badges['/customer/dashboard'] = needFixCount;
    } else if (user.role === 'BENDAHARA') {
      const [unbudgetedCasesCount, gelarActiveCount] = await Promise.all([
        countDistinctCaseClients({
          status: { in: ['DITUGASKAN', 'PROSES'] },
          expenses: { none: {} },
        }),
        countDistinctHearingClients({
          stage: { in: ['GELAR_KASUS', 'GELAR_KASUS_LO_SENT'] },
        }),
      ]);

      badges['/bendahara/anggaran'] = unbudgetedCasesCount;
      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    } else if (user.role === 'PENGAWAS') {
      const [nonCompliantCount, gelarActiveCount] = await Promise.all([
        countDistinctCaseClients({
          status: { not: 'DITOLAK' },
          OR: [
            { registrationNumber: null },
            { bagkNumber: null },
            { AND: [{ status: 'SELESAI' }, { isArchived: false }] },
          ],
        }),
        countDistinctHearingClients({
          stage: { in: ['GELAR_KASUS', 'GELAR_KASUS_LO_SENT'] },
        }),
      ]);

      badges['/pengawas/kepatuhan'] = nonCompliantCount;
      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    } else if (user.role === 'PEMBINA') {
      const gelarActiveCount = await countDistinctHearingClients({
        stage: { in: ['GELAR_KASUS', 'GELAR_KASUS_LO_SENT'] },
      });
      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    }

    return Response.json({ badges });
  } catch (err) {
    console.error('Failed to compute nav badges:', err);
    return Response.json({ badges: {} });
  }
}
