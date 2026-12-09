import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import KepalaGelarKasusClient from '../../admin/gelar-kasus/KepalaGelarKasusClient';

export default async function SekretarisJadwalkanGelarKasusPage() {
  const { error } = await requireRole(['SEKRETARIS']);
  if (error) redirect('/unauthorized');

  const [cases, internalOfficials] = await Promise.all([
    prisma.case.findMany({
      where: {
        status: { in: ['DIVERIFIKASI', 'DITUGASKAN', 'PROSES'] },
      },
      include: {
        client: { select: { id: true, name: true, email: true, phone: true } },
        documents: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.user.findMany({
      where: {
        role: { notIn: ['CUSTOMER', 'SUPER_ADMIN'] },
        isActive: true,
      },
      select: { id: true, name: true, email: true, role: true },
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
    }),
  ]);

  const serializedCases = cases.map((c) => ({
    ...c,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    documents: c.documents.map((d) => ({
      ...d,
      createdAt: d.createdAt.toISOString(),
    })),
  }));

  return <KepalaGelarKasusClient cases={serializedCases} internalOfficials={internalOfficials} />;
}
