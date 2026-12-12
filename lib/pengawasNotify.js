import { prisma } from './prisma';

/**
 * Sends a notification to all active Dewan Pengawas (PENGAWAS) users
 * whenever an SOP compliance milestone changes (SOP-01 through SOP-06).
 */
export async function notifyPengawas({ title, body, db = prisma }) {
  const pengawasUsers = await db.user.findMany({
    where: { role: 'PENGAWAS', isActive: true },
    select: { id: true },
  });

  if (pengawasUsers.length === 0) return;

  await db.notification.createMany({
    data: pengawasUsers.map((p) => ({
      userId: p.id,
      title,
      body,
    })),
  });
}
