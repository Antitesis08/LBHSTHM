import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { ALL_ROLES, isAdvocateRole } from '../../../lib/roles';
import { advocateCaseWhere } from '../../../lib/caseAssignments';

function parseInvitedIds(rawDocUrl = '') {
  const parts = String(rawDocUrl || '').split('|').filter(Boolean);
  const invitedPart = parts.find((p) => p.startsWith('invited:')) || '';
  return {
    hasInvitedMeta: Boolean(invitedPart),
    invitedIds: invitedPart ? invitedPart.replace('invited:', '').split(',').filter(Boolean) : [],
  };
}

/**
 * Menghitung jumlah jadwal Gelar Kasus yang membutuhkan aksi untuk user tertentu.
 */
async function countPendingGelarKasusHearings(user, stages) {
  const rows = await prisma.caseHearing.findMany({
    where: { stage: { in: stages } },
    select: { id: true, documentUrl: true },
  });
  if (['KEPALA_LKBH', 'SEKRETARIS', 'PENASIHAT', 'PENGAWAS'].includes(user.role)) {
    return rows.length;
  }
  return rows.filter((row) => {
    const meta = parseInvitedIds(row.documentUrl);
    if (!meta.hasInvitedMeta) return true;
    return meta.invitedIds.includes(user.id);
  }).length;
}

/**
 * GET /api/nav-badges
 * Menghitung jumlah aksi yang perlu dilakukan pada tiap menu navigasi sesuai role pengguna.
 */
export async function GET() {
  const { user, error } = await requireRole(ALL_ROLES);
  if (error) return error;

  const badges = {};

  try {
    if (user.role === 'SEKRETARIS') {
      const [
        validasiCount,
        jadwalkanCount,
        gelarCount,
        sprinCount,
        dossierCount,
      ] = await Promise.all([
        prisma.case.count({ where: { status: 'DIAJUKAN' } }),
        prisma.case.count({
          where: { status: { in: ['DIVERIFIKASI', 'DITUGASKAN', 'PROSES'] }, bagkNumber: null },
        }),
        countPendingGelarKasusHearings(user, ['GELAR_KASUS']),
        prisma.case.count({
          where: {
            status: { in: ['DIVERIFIKASI', 'DITUGASKAN', 'PROSES'] },
            powerOfAttorneyUrl: null,
            hearings: { some: { stage: 'GELAR_KASUS_SELESAI' } },
            OR: [{ sprinStatus: null }, { sprinStatus: 'PERLU_REVISI' }],
          },
        }),
        prisma.case.count({
          where: {
            status: { in: ['MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'] },
            isArchived: false,
            clinicLppmReport: {
              is: {
                syncStatus: { notIn: ['PERLU_PERBAIKAN', 'REVISION_REQUIRED'] },
              },
            },
          },
        }),
      ]);

      badges['/sekretaris/gelar-kasus'] = validasiCount;
      badges['/sekretaris/jadwalkan-gelar-kasus'] = jadwalkanCount;
      badges['/jadwal-gelar-kasus'] = gelarCount;
      badges['/surat-perintah'] = sprinCount;
      badges['/sekretaris/dossier'] = dossierCount;
    } else if (user.role === 'KEPALA_LKBH') {
      const [manajemenCount, bagkCount, sprinKepalaCount, gelarLoCount] = await Promise.all([
        prisma.case.count({
          where: {
            status: { in: ['DIAJUKAN', 'DIVERIFIKASI'] },
            consultantId: null,
            caseAdvocates: { none: {} },
          },
        }),
        prisma.case.count({
          where: { status: { in: ['DIVERIFIKASI', 'DITUGASKAN', 'PROSES'] }, bagkNumber: null },
        }),
        prisma.case.count({
          where: {
            powerOfAttorneyUrl: null,
            sprinStatus: { in: ['MENUNGGU_ACC_KEPALA', 'MENUNGGU_TTD_STHM'] },
          },
        }),
        countPendingGelarKasusHearings(user, ['GELAR_KASUS', 'GELAR_KASUS_LO_SENT', 'GELAR_KASUS_LO_SIGNED']),
      ]);

      badges['/admin/kasus'] = manajemenCount;
      badges['/admin/gelar-kasus'] = bagkCount;
      badges['/surat-perintah'] = sprinKepalaCount;
      badges['/jadwal-gelar-kasus'] = gelarLoCount;
    } else if (user.role === 'DIVISI_KLINIK_HUKUM') {
      const [lppmPendingCount, praktikanPendingCount, gelarActiveCount] = await Promise.all([
        prisma.case.count({
          where: {
            status: { in: ['MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'] },
            isArchived: false,
            OR: [
              { clinicLppmReport: null },
              { clinicLppmReport: { syncStatus: { in: ['PERLU_PERBAIKAN', 'REVISION_REQUIRED'] } } },
            ],
          },
        }),
        prisma.case.count({
          where: {
            isArchived: false,
            status: { in: ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN', 'MENUNGGU_VERIFIKASI_SEKRETARIS'] },
            OR: [{ consultantId: { not: null } }, { caseAdvocates: { some: {} } }],
            assignedPractitionerId: null,
            casePractitioners: { none: {} },
          },
        }),
        countPendingGelarKasusHearings(user, ['GELAR_KASUS']),
      ]);

      badges['/klinik-hukum/lppm'] = lppmPendingCount;
      badges['/klinik-hukum/praktikan'] = praktikanPendingCount;
      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    } else if (isAdvocateRole(user.role)) {
      const profile = await prisma.consultantProfile.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });

      const [activeCasesCount, pendingFundingCount, gelarActiveCount] = await Promise.all([
        profile
          ? prisma.case.count({
              where: {
                ...advocateCaseWhere(profile.id),
                status: { in: ['DITUGASKAN', 'PROSES'] },
              },
            })
          : 0,
        prisma.caseFunding.count({
          where: {
            recipientId: user.id,
            status: { in: ['DISALURKAN', 'PERLU_REVISI'] },
          },
        }),
        countPendingGelarKasusHearings(user, ['GELAR_KASUS']),
      ]);

      badges['/consultant/kasus'] = activeCasesCount;
      badges['/consultant/pembiayaan'] = pendingFundingCount;
      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    } else if (user.role === 'PARALEGAL') {
      const [assignedCasesCount, emptyObsCount, gelarActiveCount] = await Promise.all([
        prisma.case.count({
          where: {
            assignedParalegalId: user.id,
            status: { in: ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN'] },
          },
        }),
        prisma.case.count({
          where: {
            assignedParalegalId: user.id,
            hearings: {
              some: {
                NOT: { stage: { startsWith: 'GELAR_KASUS' } },
                OR: [{ notes: null }, { notes: '' }],
              },
            },
          },
        }),
        countPendingGelarKasusHearings(user, ['GELAR_KASUS']),
      ]);

      badges['/paralegal/dashboard'] = assignedCasesCount;
      badges['/paralegal/observasi'] = emptyObsCount;
      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    } else if (user.role === 'CUSTOMER') {
      const [needFixCount, needRatingCount] = await Promise.all([
        prisma.case.count({
          where: {
            clientId: user.id,
            status: 'MENUNGGU_DOKUMEN',
          },
        }),
        prisma.case.count({
          where: {
            clientId: user.id,
            status: 'SELESAI',
            clientRating: null,
          },
        }),
      ]);
      badges['/customer/dashboard'] = needFixCount + needRatingCount;
      badges['/customer/rating'] = needRatingCount;
    } else if (user.role === 'BENDAHARA') {
      const [pendingVerifyFundingCount, gelarActiveCount] = await Promise.all([
        prisma.caseFunding.count({
          where: {
            status: 'MENUNGGU_VERIFIKASI',
          },
        }),
        countPendingGelarKasusHearings(user, ['GELAR_KASUS']),
      ]);

      badges['/bendahara/anggaran'] = pendingVerifyFundingCount;
      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    } else if (user.role === 'PENGAWAS' || user.role === 'PENASIHAT') {
      const gelarActiveCount = await countPendingGelarKasusHearings(user, ['GELAR_KASUS']);

      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    } else if (user.role === 'PEMBINA') {
      const gelarActiveCount = await countPendingGelarKasusHearings(user, ['GELAR_KASUS']);
      badges['/jadwal-gelar-kasus'] = gelarActiveCount;
    }

    return Response.json({ badges });
  } catch (err) {
    console.error('Failed to compute nav badges:', err);
    return Response.json({ badges: {} });
  }
}
