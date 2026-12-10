import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import RatingClient from './RatingClient';

export const dynamic = 'force-dynamic';

export default async function CustomerRatingPage() {
  const { user, error } = await requireRole(['CUSTOMER']);
  if (error) redirect('/unauthorized');

  const cases = await prisma.case.findMany({
    where: { clientId: user.id, status: 'SELESAI' },
    include: {
      clientRating: true,
      consultant: { include: { user: { select: { name: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <RatingClient
      initialCases={cases.map((c) => ({
        id: c.id,
        code: c.code,
        title: c.title,
        status: c.status,
        petugasName: c.consultant?.user?.name || 'Belum ditugaskan',
        rating: c.clientRating?.rating || 0,
        comment: c.clientRating?.comment || '',
        ratedAt: c.clientRating?.updatedAt?.toISOString() || null,
      }))}
    />
  );
}
