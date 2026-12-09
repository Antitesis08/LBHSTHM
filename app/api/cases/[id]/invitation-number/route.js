import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';

/**
 * PATCH /api/cases/:id/invitation-number
 * Penetapan Nomor Surat Undangan Gelar Kasus oleh Sekretaris LKBH
 * sebelum Kepala LKBH mengeluarkan surat undangan.
 */
export async function PATCH(request, { params }) {
  const { error } = await requireRole(['SEKRETARIS']);
  if (error) return error;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const invitationNumber = String(body.invitationNumber || '').trim();

  if (invitationNumber.length < 5) {
    return Response.json(
      { error: 'Nomor surat undangan wajib diisi minimal 5 karakter (contoh: B/012/LKBH-STHM/XII/2026).' },
      { status: 400 }
    );
  }

  const updated = await prisma.case.update({
    where: { id },
    data: { invitationNumber },
    select: { id: true, code: true, invitationNumber: true },
  });

  return Response.json({
    case: updated,
    message: `Nomor surat undangan "${updated.invitationNumber}" berhasil disimpan untuk perkara ${updated.code}.`,
  });
}
