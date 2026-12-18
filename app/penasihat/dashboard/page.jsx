import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { ROLE_LABELS } from '../../../lib/roles';
import PenasihatClient from './PenasihatClient';

const ALLOWED_RECIPIENT_ROLES = [
  'KEPALA_LKBH',
  'SEKRETARIS',
  'BENDAHARA',
  'CONSULTANT',
  'DIVISI_KLINIK_HUKUM',
  'PARALEGAL',
  'PENGAWAS',
  'SUPER_ADMIN',
];

export default async function PenasihatDashboardPage() {
  const { user, error } = await requireRole(['PENASIHAT']);
  if (error) redirect('/unauthorized');

  const [opinions, recipients] = await Promise.all([
    prisma.auditReport.findMany({
      where: { senderId: user.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.findMany({
      where: {
        role: { in: ALLOWED_RECIPIENT_ROLES },
        isActive: true,
      },
      select: { id: true, name: true, email: true, role: true },
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
    }),
  ]);

  const recipientMap = new Map(recipients.map((r) => [r.id, r]));

  const serialized = opinions.map((item) => {
    const ids = (item.targetUserIds || '').split(',').map((s) => s.trim()).filter(Boolean);
    const targetedUsers = ids.length > 0
      ? ids.map((id) => recipientMap.get(id)).filter(Boolean)
      : item.sentToKepala
      ? recipients.filter((r) => r.role === 'KEPALA_LKBH')
      : [];

    return {
      ...item,
      targetedRecipients: targetedUsers.map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        roleLabel: ROLE_LABELS[u.role] || u.role,
      })),
      createdAt: item.createdAt.toISOString(),
    };
  });

  const serializedRecipients = recipients.map((r) => ({
    ...r,
    roleLabel: ROLE_LABELS[r.role] || r.role,
  }));

  return (
    <PenasihatClient
      initialOpinions={serialized}
      recipients={serializedRecipients}
    />
  );
}
