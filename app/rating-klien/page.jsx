import { redirect } from 'next/navigation';
import { prisma } from '../../lib/prisma';
import { requireRole } from '../../lib/auth';
import { getRoleHome, ROLE_LABELS } from '../../lib/roles';
import TopNavbar from '../../src/components/TopNavbar';
import RatingsBoardClient from '../../src/components/RatingsBoardClient';

const ALLOWED_ROLES = ['SUPER_ADMIN', 'SEKRETARIS', 'PEMBINA', 'KEPALA_LKBH', 'PENGAWAS'];

export default async function RatingKlienPage() {
  const { user, error } = await requireRole(ALLOWED_ROLES);
  if (error) redirect('/unauthorized');

  const rawRatings = await prisma.clientRating.findMany({
    include: {
      client: { select: { name: true } },
      case: { select: { code: true, title: true } },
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
  }));

  const homeHref = getRoleHome(user.role);
  const homeLabel = `Dashboard ${ROLE_LABELS[user.role] || ''}`.trim();

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <TopNavbar role={user.role} userName={user.name} />
      <main className="app-content">
        <RatingsBoardClient
          ratings={ratings}
          canDelete={user.role === 'SUPER_ADMIN'}
          homeHref={homeHref}
          homeLabel={homeLabel}
        />
      </main>
    </div>
  );
}
