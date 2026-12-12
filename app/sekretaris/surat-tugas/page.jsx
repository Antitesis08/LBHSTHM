import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import SuratTugasClient from './SuratTugasClient';

export default async function SekretarisSuratTugasPage() {
  const { error } = await requireRole(['SEKRETARIS']);
  if (error) redirect('/unauthorized');

  const cases = await prisma.case.findMany({
    where: {
      status: { in: ['DIVERIFIKASI', 'DITUGASKAN', 'PROSES'] },
    },
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: { include: { user: { select: { name: true } } } },
      documents: {
        where: { fileName: { contains: 'Legal Opinion', mode: 'insensitive' } },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { id: true, fileName: true, fileUrl: true, createdAt: true },
      },
      hearings: {
        where: { stage: 'GELAR_KASUS_SELESAI' },
        select: { id: true },
        take: 1,
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const serialized = cases.map((c) => ({
    ...c,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    legalOpinionDoc: c.documents?.[0]
      ? { ...c.documents[0], createdAt: c.documents[0].createdAt.toISOString() }
      : null,
    hasCompletedGelarKasus: Boolean(c.hearings?.length),
  }));

  return <SuratTugasClient cases={serialized} />;
}
