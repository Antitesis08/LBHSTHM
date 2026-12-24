import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import PengawasLaporanClient from './PengawasLaporanClient';

export default async function PengawasLaporanPage() {
  const { error } = await requireRole(['PENGAWAS']);
  if (error) redirect('/unauthorized');

  const rawReports = await prisma.auditReport.findMany({
    where: { sender: { role: 'PENGAWAS' } },
    include: { sender: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const reports = rawReports.map((r) => ({
    id: r.id,
    title: r.title,
    notes: r.notes || '',
    fileName: r.fileName || '',
    fileUrl: r.fileUrl || '',
    sentToPembina: r.sentToPembina,
    sentToKepala: r.sentToKepala,
    createdAt: r.createdAt.toISOString(),
  }));

  return <PengawasLaporanClient reports={reports} />;
}
