import { prisma } from '../../../lib/prisma';
import LppmClient from './LppmClient';

export default async function PengawasLppmPage() {
  const cases = await prisma.case.findMany({
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: { select: { division: true, user: { select: { name: true } } } },
      paralegal: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const serializedCases = cases.map((c) => {
    const cat =
      c.caseCategory ||
      c.consultant?.division ||
      (c.serviceType && c.serviceType !== 'KONSULTASI_HUKUM' ? 'LITIGASI' : 'NON_LITIGASI');
    return {
      ...c,
      categoryLabel: cat === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi',
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    };
  });

  return <LppmClient cases={serializedCases} />;
}
