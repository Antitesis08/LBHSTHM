import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { ALL_ROLES, SYSTEM_ADMIN_ROLES } from '../../../lib/roles';

export async function GET(request) {
  const auth = await requireRole(SYSTEM_ADMIN_ROLES);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const roleParam = searchParams.get('role')?.trim().toUpperCase();
  if (roleParam && !ALL_ROLES.includes(roleParam)) {
    return Response.json({ error: 'Role tidak valid.' }, { status: 400 });
  }

  const users = await prisma.user.findMany({
    where: roleParam ? { role: roleParam } : undefined,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isVerified: true,
      isActive: true,
      createdAt: true
    },
    orderBy: { createdAt: 'desc' }
  });

  return Response.json({ users });
}
