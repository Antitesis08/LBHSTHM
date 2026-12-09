import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import GelarKasusClient from './GelarKasusClient';

export default async function ValidasiBerkasMasukPage() {
  const { error } = await requireRole(['SEKRETARIS']);
  if (error) redirect('/unauthorized');

  const cases = await prisma.case.findMany({
    where: {
      status: { in: ['DIAJUKAN', 'MENUNGGU_DOKUMEN', 'DIVERIFIKASI'] },
    },
    include: {
      client: { select: { id: true, name: true, email: true, phone: true } },
      documents: { orderBy: { createdAt: 'desc' } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const serializedCases = cases.map((c) => ({
    ...c,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    documents: c.documents.map((d) => ({
      ...d,
      createdAt: d.createdAt.toISOString(),
    })),
  }));

  return <GelarKasusClient cases={serializedCases} />;
}
