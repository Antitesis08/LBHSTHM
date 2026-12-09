import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES } from '../../../../lib/roles';
import { validateSafeText } from '../../../../lib/inputSanitizer';

/**
 * PATCH /api/hearings/[id]
 * Memperbarui catatan sidang / observasi paralegal
 * RBAC: PARALEGAL, DIVISI_*, KEPALA_LKBH, SUPER_ADMIN
 */
export async function PATCH(request, { params }) {
  const { user, error } = await requireRole(['PARALEGAL', ...ADVOCATE_ROLES, ...LEADERSHIP_ROLES]);
  if (error) return error;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const { notes, title, stage, location } = body;

  const existingHearing = await prisma.caseHearing.findUnique({
    where: { id },
  });

  if (!existingHearing) {
    return Response.json({ error: 'Jadwal sidang tidak ditemukan.' }, { status: 404 });
  }

  if (notes !== undefined) {
    const notesErr = validateSafeText(notes, { label: 'Catatan observasi sidang', minLength: 15 });
    if (notesErr) return Response.json({ error: notesErr }, { status: 400 });
  }
  if (title !== undefined) {
    const titleErr = validateSafeText(title, { label: 'Judul sidang', minLength: 5 });
    if (titleErr) return Response.json({ error: titleErr }, { status: 400 });
  }
  if (location !== undefined) {
    const locErr = validateSafeText(location, { label: 'Lokasi sidang', minLength: 5, required: false });
    if (locErr) return Response.json({ error: locErr }, { status: 400 });
  }

  const updated = await prisma.caseHearing.update({
    where: { id },
    data: {
      ...(notes !== undefined ? { notes } : {}),
      ...(title ? { title } : {}),
      ...(stage ? { stage } : {}),
      ...(location ? { location } : {}),
    },
  });

  return Response.json({ hearing: updated });
}
