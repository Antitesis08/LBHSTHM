import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../lib/roles';
import { getUserSessionStatus } from '../../../../lib/sessionTracker';

/**
 * GET /api/super-admin/sessions
 * Mengambil status sesi live (Sedang Aktif / Online & Terakhir Dilihat) seluruh akun untuk TIM IT STHM.
 */
export async function GET() {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) return error;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { name: 'asc' },
  });

  const enriched = users.map((u) => {
    const session = getUserSessionStatus(u.id);
    const fallbackSeen = (u.updatedAt || u.createdAt).toISOString();
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
      isOnline: u.isActive !== false && session.isOnline,
      lastSeenAt: session.lastSeenAt || fallbackSeen,
    };
  });

  const onlineCount = enriched.filter((u) => u.isOnline).length;
  const offlineCount = enriched.length - onlineCount;

  return Response.json({
    users: enriched,
    onlineCount,
    offlineCount,
    totalUsers: enriched.length,
  });
}
