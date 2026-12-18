import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES, isAdvocateRole } from '../../../../lib/roles';
import { isAdvocateAssignedToCase } from '../../../../lib/caseAssignments';

/**
 * PATCH /api/documents/:id
 * Mengarsipkan atau membatalkan arsip dokumen berkas perkara (Petugas & Klien).
 */
export async function PATCH(request, { params }) {
  const { user, error } = await requireRole(['CUSTOMER', ...ADVOCATE_ROLES, ...LEADERSHIP_ROLES, 'SEKRETARIS']);
  if (error) return error;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const isArchived = Boolean(body.isArchived);

  const doc = await prisma.document.findUnique({
    where: { id },
    include: {
      case: {
        include: {
          consultant: true,
          caseAdvocates: { include: { consultant: { select: { userId: true } } } },
        },
      },
    },
  });
  if (!doc) {
    return Response.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });
  }

  if (user.role === 'CUSTOMER' && doc.case?.clientId !== user.id) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }
  if (isAdvocateRole(user.role) && !isAdvocateAssignedToCase(doc.case, user.id)) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  const updated = await prisma.document.update({
    where: { id },
    data: { isArchived },
    include: { uploader: { select: { id: true, name: true } } },
  });

  return Response.json({
    document: updated,
    message: isArchived
      ? `Dokumen "${updated.fileName}" berhasil diarsipkan.`
      : `Dokumen "${updated.fileName}" dikembalikan dari arsip.`,
  });
}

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
    include: {
      case: {
        include: {
          consultant: true,
          caseAdvocates: { include: { consultant: { select: { userId: true } } } },
        },
      },
    },
  });
  if (!doc) {
    return Response.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });
  }
  if (isAdvocateRole(user.role) && !isAdvocateAssignedToCase(doc.case, user.id)) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  await prisma.document.delete({ where: { id } });
  return Response.json({ message: `Dokumen "${doc.fileName}" berhasil dibatalkan/dihapus.` });
}
