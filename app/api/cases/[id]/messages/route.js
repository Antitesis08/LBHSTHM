import { prisma } from '../../../../../lib/prisma';
import { requireRole } from '../../../../../lib/auth';
import { ADVOCATE_ROLES, isAdvocateRole } from '../../../../../lib/roles';
import { isAdvocateAssignedToCase, getCaseAdvocateUserIds } from '../../../../../lib/caseAssignments';

const CHAT_ROLES = ['CUSTOMER', ...ADVOCATE_ROLES];

function isSystemLogMessage(content = '') {
  return /^\[(Validasi Berkas Sekretaris|Revisi Berkas Klien|Sebar Legal Opinion)/i.test(String(content).trim());
}

function getCaseAccessError(user, caseRecord) {
  if (user.role === 'CUSTOMER' && caseRecord.clientId !== user.id) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }
  if (isAdvocateRole(user.role) && !isAdvocateAssignedToCase(caseRecord, user.id)) {
    return Response.json({ error: 'Akses ditolak.' }, { status: 403 });
  }
  return null;
}

export async function GET(request, { params }) {
  const { user, error } = await requireRole(CHAT_ROLES);
  if (error) return error;

  const { id: caseId } = await params;
  const after = request.nextUrl.searchParams.get('after');

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: { select: { userId: true } },
      caseAdvocates: { include: { consultant: { select: { userId: true } } } },
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  const accessError = getCaseAccessError(user, caseRecord);
  if (accessError) return accessError;

  const where = {
    caseId,
    sender: { role: { in: CHAT_ROLES } },
  };
  if (after) {
    where.createdAt = { gt: new Date(after) };
  }

  const rawMessages = await prisma.message.findMany({
    where,
    include: { sender: { select: { id: true, name: true, role: true } } },
    orderBy: { createdAt: 'asc' },
  });

  const messages = rawMessages.filter((m) => !isSystemLogMessage(m.content));

  return Response.json({ messages });
}

export async function POST(request, { params }) {
  const { user, error } = await requireRole(CHAT_ROLES);
  if (error) return error;

  const { id: caseId } = await params;
  const body = await request.json().catch(() => ({}));
  const content = (body.content || '').toString().trim();

  if (!content) {
    return Response.json({ error: 'Pesan diskusi tidak boleh kosong.' }, { status: 400 });
  }
  if (content.length > 2000) {
    return Response.json({ error: 'Pesan diskusi maksimal 2000 karakter.' }, { status: 400 });
  }

  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: { select: { userId: true } },
      caseAdvocates: { include: { consultant: { select: { userId: true } } } },
    },
  });

  if (!caseRecord) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  const accessError = getCaseAccessError(user, caseRecord);
  if (accessError) return accessError;

  if (caseRecord.status === 'SELESAI' || caseRecord.status === 'DITOLAK') {
    return Response.json({ error: 'Pesan tidak dapat dikirim karena kasus sudah selesai atau ditolak.' }, { status: 409 });
  }
  if (!caseRecord.consultantId && (caseRecord.caseAdvocates || []).length === 0) {
    return Response.json({ error: 'Diskusi hanya tersedia setelah Petugas resmi ditugaskan pada perkara ini.' }, { status: 400 });
  }

  const message = await prisma.message.create({
    data: {
      caseId,
      senderId: user.id,
      content,
    },
    include: { sender: { select: { id: true, name: true, role: true } } },
  });

  const recipientUserIds =
    user.role === 'CUSTOMER'
      ? getCaseAdvocateUserIds(caseRecord)
      : [caseRecord.clientId];

  const notifyIds = [...new Set(recipientUserIds.filter((uid) => uid && uid !== user.id))];
  if (notifyIds.length > 0) {
    const preview = `${content.slice(0, 80)}${content.length > 80 ? '...' : ''}`;
    await prisma.notification.createMany({
      data: notifyIds.map((uid) => ({
        userId: uid,
        title: 'Pesan baru',
        body: `${user.name} mengirim pesan di kasus ${caseRecord.code}: "${preview}"`,
      })),
    });
  }

  return Response.json({ message }, { status: 201 });
}
