import { redirect } from 'next/navigation';
import { prisma } from '../../lib/prisma';
import { requireRole } from '../../lib/auth';
import { getRoleHome, ROLE_LABELS } from '../../lib/roles';
import PortalShell from '../../src/components/PortalShell';
import RatingsBoardClient from '../../src/components/RatingsBoardClient';

const ALLOWED_ROLES = ['SUPER_ADMIN', 'SEKRETARIS', 'PEMBINA', 'KEPALA_LKBH', 'PENGAWAS', 'PENASIHAT'];

export default async function RatingKlienPage() {
  const { user, error } = await requireRole(ALLOWED_ROLES);
  if (error) redirect('/unauthorized');

  const rawRatings = await prisma.clientRating.findMany({
    include: {
      client: { select: { name: true } },
      case: {
        select: {
          code: true,
          title: true,
          consultant: { include: { user: { select: { name: true } } } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const ratings = rawRatings.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment || '',
    createdAt: r.createdAt.toISOString(),
    clientName: r.client?.name || 'Klien',
    caseCode: r.case?.code || '-',
    caseTitle: r.case?.title || '-',
    consultantName: r.case?.consultant?.user?.name || '-',
  }));

  const homeHref = getRoleHome(user.role);
  const homeLabel = `Dashboard ${ROLE_LABELS[user.role] || ''}`.trim();

  return (
    <PortalShell role={user.role} userName={user.name}>
      <RatingsBoardClient
        ratings={ratings}
        canDelete={user.role === 'SUPER_ADMIN'}
        homeHref={homeHref}
        homeLabel={homeLabel}
      />
    </PortalShell>
  );
}
