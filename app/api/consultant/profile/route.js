import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { MAX_IMAGE_SIZE_MB, uploadBufferToStorage, validateFileSize } from '../../../../lib/storage';
import { ADVOCATE_ROLES } from '../../../../lib/roles';
import { parseEducationHistory } from '../../../../lib/landingContent';

export async function PATCH(request) {
  const { user, error } = await requireRole(ADVOCATE_ROLES);
  if (error) return error;

  const formData = await request.formData();
  const bio = (formData.get('bio') || '').toString().trim();
  const experienceText = (formData.get('experienceText') || '').toString().trim();
  const educationRaw = formData.get('educationHistory') || '[]';
  const showOnLandingRaw = formData.get('showOnLanding');
  const specializationRaw = formData.get('specialization') || '[]';
  const photo = formData.get('photo');
  const removePhoto = formData.get('removePhoto') === 'true';

  let specialization = [];
  try {
    specialization = JSON.parse(specializationRaw.toString());
  } catch {
    specialization = [];
  }

  const cleanedEducation = parseEducationHistory(educationRaw.toString());

  const profile = await prisma.consultantProfile.findUnique({ where: { userId: user.id } });
  if (!profile) {
    return Response.json({ error: 'Profil petugas tidak ditemukan.' }, { status: 404 });
  }

  let photoUrl = removePhoto ? null : profile.photoUrl;
  if (photo && typeof photo !== 'string' && photo instanceof File && photo.size > 0) {
    const sizeErr = validateFileSize(photo, { kind: 'image' });
    if (sizeErr) {
      return Response.json(
        { error: `${sizeErr} (Maksimal foto profil ${MAX_IMAGE_SIZE_MB} MB)` },
        { status: 400 }
      );
    }
    const buffer = Buffer.from(await photo.arrayBuffer());
    const key = `avatars/${user.id}-${Date.now()}-${photo.name.replace(/\s+/g, '-').toLowerCase()}`;
    photoUrl = await uploadBufferToStorage({
      bucketName: process.env.S3_BUCKET_NAME || 'avatars',
      key,
      body: buffer,
      contentType: photo.type || 'image/jpeg',
      publicRead: true,
    });
  }

  const showOnLanding =
    showOnLandingRaw === null
      ? profile.showOnLanding
      : String(showOnLandingRaw) !== 'false';

  const updatedProfile = await prisma.consultantProfile.update({
    where: { id: profile.id },
    data: {
      bio: bio || null,
      educationHistory: cleanedEducation.length > 0 ? JSON.stringify(cleanedEducation) : null,
      experienceText: experienceText || null,
      showOnLanding,
      specialization,
      photoUrl,
    },
  });

  return Response.json({
    profile: updatedProfile,
    message: 'Profil petugas berhasil diperbarui dan disinkronkan ke Landing Page.',
  });
}
