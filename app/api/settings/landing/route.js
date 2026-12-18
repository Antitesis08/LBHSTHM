import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../lib/roles';
import {
  DEFAULT_LANDING_CONTENT,
  mapConsultantToLandingOfficer,
  mergeLandingContent,
} from '../../../../lib/landingContent';

const SETTING_KEY = 'landing_content';

async function loadLandingPayload() {
  let content = mergeLandingContent(DEFAULT_LANDING_CONTENT);
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: SETTING_KEY } });
    if (row?.value) {
      content = mergeLandingContent(JSON.parse(row.value));
    }
  } catch {
    content = mergeLandingContent(DEFAULT_LANDING_CONTENT);
  }

  let registeredOfficers = [];
  try {
    const consultants = await prisma.consultantProfile.findMany({
      where: {
        user: {
          isActive: true,
          role: { in: ['CONSULTANT', 'DIVISI_KLINIK_HUKUM'] },
        },
      },
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
      orderBy: { user: { name: 'asc' } },
    });
    registeredOfficers = consultants.map(mapConsultantToLandingOfficer).filter(Boolean);
  } catch {
    registeredOfficers = [];
  }

  const visibleRegistered = registeredOfficers.filter((o) => o.showOnLanding);
  const publicOfficers = content.useConsultantProfiles
    ? [...visibleRegistered, ...(content.officers || [])]
    : [...(content.officers || [])];

  return { content, registeredOfficers, publicOfficers };
}

export async function GET() {
  const payload = await loadLandingPayload();
  return Response.json(payload);
}

export async function PATCH(request) {
  const { user, error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const merged = mergeLandingContent(body.content || body);

  try {
    await prisma.siteSetting.upsert({
      where: { key: SETTING_KEY },
      create: {
        key: SETTING_KEY,
        value: JSON.stringify(merged),
        updatedBy: user.name || user.email,
      },
      update: {
        value: JSON.stringify(merged),
        updatedBy: user.name || user.email,
      },
    });
    const payload = await loadLandingPayload();
    return Response.json({
      ...payload,
      message: 'Konten Landing Page berhasil diperbarui dan langsung aktif di halaman utama.',
    });
  } catch (err) {
    console.error('Failed to save landing content:', err);
    return Response.json(
      { error: 'Gagal menyimpan konten Landing Page. Pastikan skema database sudah disinkronkan (npx prisma db push).' },
      { status: 500 }
    );
  }
}
