import { prisma } from '../../../lib/prisma';
import { getSessionUser } from '../../../lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        title: true,
        body: true,
        isRead: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.notification.count({
      where: { userId: user.id, isRead: false },
    }),
  ]);

  return Response.json({ notifications, unreadCount });
}

export async function PATCH(request) {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const { id, ids } = body;

  if (id) {
    await prisma.notification.updateMany({
      where: { id, userId: user.id },
      data: { isRead: true },
    });
  } else if (Array.isArray(ids) && ids.length > 0) {
    await prisma.notification.updateMany({
      where: { id: { in: ids }, userId: user.id },
      data: { isRead: true },
    });
  } else {
    await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true },
    });
  }

  return Response.json({ ok: true });
}

export async function DELETE(request) {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const queryId = searchParams.get('id');
  const queryAll = searchParams.get('all') === 'true';
  const body = await request.json().catch(() => ({}));
  const targetId = queryId || body.id;
  const targetIds = Array.isArray(body.ids) ? body.ids : null;
  const clearAll = queryAll || body.all === true;

  if (targetId) {
    await prisma.notification.deleteMany({
      where: { id: targetId, userId: user.id },
    });
  } else if (targetIds && targetIds.length > 0) {
    await prisma.notification.deleteMany({
      where: { id: { in: targetIds }, userId: user.id },
    });
  } else if (clearAll) {
    await prisma.notification.deleteMany({
      where: { userId: user.id },
    });
  } else {
    return Response.json({ error: 'Parameter hapus notifikasi tidak valid.' }, { status: 400 });
  }

  return Response.json({ ok: true });
}
