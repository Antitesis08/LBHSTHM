import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { redirect } from 'next/navigation';
import KirimLoClient from './KirimLoClient';

export default async function SekretarisKirimLoPage() {
  const { error } = await requireRole(['SEKRETARIS']);
  if (error) redirect('/unauthorized');

  const cases = await prisma.case.findMany({
    where: {
      status: { in: ['DIVERIFIKASI', 'DITUGASKAN', 'PROSES', 'MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'] },
    },
    include: {
      client: { select: { name: true, email: true } },
      consultant: { include: { user: { select: { name: true } } } },
      documents: {
        where: {
          OR: [
            { fileName: { contains: 'Legal Opinion', mode: 'insensitive' } },
            { fileName: { contains: 'Legal_Opinion', mode: 'insensitive' } },
          ],
        },
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const serialized = cases.map((c) => {
    const loDoc =
      c.documents.find((d) => /legal opinion ketua sthm/i.test(d.fileName || '')) ||
      c.documents[0] ||
      null;
    return {
      id: c.id,
      code: c.code,
      title: c.title,
      status: c.status,
      client: c.client,
      consultant: c.consultant ? { user: { name: c.consultant.user.name } } : null,
      legalOpinionDoc: loDoc
        ? { id: loDoc.id, fileName: loDoc.fileName, fileUrl: loDoc.fileUrl }
        : null,
    };
  });

  return <KirimLoClient cases={serialized} />;
}
