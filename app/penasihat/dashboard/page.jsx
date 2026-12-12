import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import PenasihatClient from './PenasihatClient';

export default async function PenasihatDashboardPage() {
  const { user, error } = await requireRole(['PENASIHAT']);
  if (error) redirect('/unauthorized');

  const opinions = await prisma.auditReport.findMany({
    where: { senderId: user.id, sentToKepala: true },
    orderBy: { createdAt: 'desc' },
  });

  const serialized = opinions.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
  }));

  return <PenasihatClient initialOpinions={serialized} />;
}
