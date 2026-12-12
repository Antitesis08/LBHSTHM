import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { SYSTEM_ADMIN_ROLES } from '../../../lib/roles';
import { getUserSessionStatus } from '../../../lib/sessionTracker';
import TimItDashboardClient from './TimItDashboardClient';

export default async function SuperAdminDashboardPage() {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) redirect('/unauthorized');

  const [roleCountsRaw, users] = await Promise.all([
    prisma.user.groupBy({ by: ['role'], _count: { id: true } }),
    prisma.user.findMany({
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
    }),
  ]);

  const roleCountMap = Object.fromEntries(roleCountsRaw.map((r) => [r.role, r._count.id]));
  const serializedUsers = users.map((u) => {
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

  return <TimItDashboardClient initialUsers={serializedUsers} roleCountMap={roleCountMap} />;
}
