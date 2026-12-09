import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../../lib/roles';

const ALLOWED_ROLES = ['DIVISI_KLINIK_HUKUM', 'PARALEGAL', 'SEKRETARIS', 'CONSULTANT', ...LEADERSHIP_ROLES];

export async function GET() {
  const { error } = await requireRole(ALLOWED_ROLES);
  if (error) return error;

  const activities = await prisma.clinicStreetLaw.findMany({
    orderBy: { eventDate: 'desc' },
  });
  return Response.json({ activities });
}

export async function POST(request) {
  const { user, error } = await requireRole(['DIVISI_KLINIK_HUKUM', 'PARALEGAL', ...LEADERSHIP_ROLES]);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const title = String(body.title || '').trim();
  const targetCommunity = String(body.targetCommunity || '').trim();
  const location = String(body.location || '').trim();
  if (!title || !targetCommunity || !location || !body.eventDate) {
    return Response.json(
      { error: 'Judul kegiatan, sasaran komunitas/satuan, lokasi, dan tanggal kegiatan wajib diisi.' },
      { status: 400 }
    );
  }

  const activity = await prisma.clinicStreetLaw.create({
    data: {
      title,
      targetCommunity,
      location,
      eventDate: new Date(body.eventDate),
      participantCount: Math.max(0, Number(body.participantCount) || 0),
      intakeCount: Math.max(0, Number(body.intakeCount) || 0),
      moduleTitle: String(body.moduleTitle || '').trim() || null,
      summary: String(body.summary || '').trim() || null,
      createdById: user.id,
    },
  });

  return Response.json({ activity }, { status: 201 });
}
