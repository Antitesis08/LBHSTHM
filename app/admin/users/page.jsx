import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { ALL_ROLES, SYSTEM_ADMIN_ROLES } from '../../../lib/roles';
import { getUserSessionStatus } from '../../../lib/sessionTracker';
import UsersTableClient from './UsersTableClient';

export default async function AdminUsersPage({ searchParams }) {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) redirect('/unauthorized');

  const rawRole = (await searchParams)?.role || '';
  const initialRoleFilter = ALL_ROLES.includes(rawRole) ? rawRole : 'ALL';

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      provider: true,
      isVerified: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      consultantProfile: {
        select: {
          division: true,
          bio: true,
          specialization: true,
          isAvailable: true,
          _count: {
            select: { casesAssigned: true },
          },
        },
      },
      _count: {
        select: {
          casesAsClient: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const serializedUsers = users.map((item) => {
    const session = getUserSessionStatus(item.id);
    const isOnline = item.isActive !== false && session.isOnline;
    const lastSeenDate = new Date(session.lastSeenAt || item.updatedAt || item.createdAt);
    const lastSeenFormatted = `${new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(lastSeenDate)} WIB`;

    return {
      ...item,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      isOnline,
      lastSeenFormatted,
    };
  });

  return (
    <UsersTableClient
      initialUsers={serializedUsers}
      initialRoleFilter={initialRoleFilter}
    />
  );
}
