import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../lib/roles';
import { DEFAULT_LANDING_CONTENT, mergeLandingContent } from '../../../../lib/landingContent';

const SETTING_KEY = 'landing_content';

export async function GET() {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: SETTING_KEY } });
    if (!row?.value) {
      return Response.json({ content: DEFAULT_LANDING_CONTENT });
    }
    const parsed = JSON.parse(row.value);
    return Response.json({ content: mergeLandingContent(parsed) });
  } catch {
    return Response.json({ content: DEFAULT_LANDING_CONTENT });
  }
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
    return Response.json({
      content: merged,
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
