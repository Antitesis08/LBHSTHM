import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../lib/roles';

/**
 * DELETE /api/gelar-kasus/:id
 * Menghapus jadwal Gelar Kasus (khusus KEPALA_LKBH).
 * Karena CaseHearing dihapus dari database, jadwal otomatis hilang di seluruh pejabat.
 */
export async function DELETE(request, { params }) {
  const { error } = await requireRole(LEADERSHIP_ROLES);
  if (error) return error;

  const { id } = await params;

  const hearing = await prisma.caseHearing.findUnique({ where: { id } });
  if (!hearing || !hearing.stage?.startsWith('GELAR_KASUS')) {
    return Response.json({ error: 'Jadwal gelar kasus tidak ditemukan.' }, { status: 404 });
  }

  await prisma.caseHearing.delete({ where: { id } });

  return Response.json({ message: 'Jadwal gelar kasus berhasil dihapus dari seluruh pejabat.' });
}
