import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../../lib/roles';
import { mapConsultantToLandingOfficer, parseEducationHistory } from '../../../../../lib/landingContent';

export async function PATCH(request) {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const consultantProfileId = String(body.consultantProfileId || '').trim();
  if (!consultantProfileId) {
    return Response.json({ error: 'ID profil petugas wajib diisi.' }, { status: 400 });
  }

  const existing = await prisma.consultantProfile.findUnique({
    where: { id: consultantProfileId },
    include: { user: { select: { id: true, name: true, role: true } } },
  });
  if (!existing) {
    return Response.json({ error: 'Profil petugas tidak ditemukan.' }, { status: 404 });
  }

  const cleanedEdu = parseEducationHistory(body.education);
  const displayRole = String(body.displayRole ?? '').trim();
  const experienceText = String(body.experience ?? '').trim();
  const photoUrl = String(body.photoUrl ?? '').trim();
  const showOnLanding = typeof body.showOnLanding === 'boolean' ? body.showOnLanding : existing.showOnLanding;

  const updated = await prisma.consultantProfile.update({
    where: { id: consultantProfileId },
    data: {
      displayRole: displayRole || null,
      educationHistory: cleanedEdu.length > 0 ? JSON.stringify(cleanedEdu) : null,
      experienceText: experienceText || null,
      photoUrl: photoUrl || null,
      showOnLanding,
    },
    include: {
      user: { select: { id: true, name: true, role: true } },
    },
  });

  return Response.json({
    officer: mapConsultantToLandingOfficer(updated),
    message: `Profil petugas "${updated.user?.name || ''}" berhasil diperbarui.`,
  });
}
