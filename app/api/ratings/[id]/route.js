import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../lib/roles';

/**
 * DELETE /api/ratings/:id
 * Hanya SUPER_ADMIN yang diperbolehkan menghapus rating klien.
 */
export async function DELETE(request, { params }) {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  const { id } = await params;
  const existing = await prisma.clientRating.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: 'Data rating tidak ditemukan.' }, { status: 404 });
  }

  await prisma.clientRating.delete({ where: { id } });
  return Response.json({ message: 'Rating kepuasan klien berhasil dihapus.' });
}
