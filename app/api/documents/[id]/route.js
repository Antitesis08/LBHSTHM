import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES, isAdvocateRole } from '../../../../lib/roles';

/**
 * DELETE /api/documents/:id
 * Membatalkan / menghapus dokumen hasil upload/generate Petugas agar bisa kirim ulang.
 */
export async function DELETE(request, { params }) {
  const { user, error } = await requireRole([...ADVOCATE_ROLES, ...LEADERSHIP_ROLES, 'SEKRETARIS']);
  if (error) return error;

  const { id } = await params;
  const doc = await prisma.document.findUnique({
    where: { id },
    include: { case: { include: { consultant: true } } },
  });
  if (!doc) {
    return Response.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });
  }
  if (isAdvocateRole(user.role) && doc.case?.consultant?.userId !== user.id) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  await prisma.document.delete({ where: { id } });
  return Response.json({ message: `Dokumen "${doc.fileName}" berhasil dibatalkan/dihapus.` });
}
