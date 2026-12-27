import { redirect } from 'next/navigation';
import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { ADVOCATE_ROLES } from '../../../lib/roles';
import ConsultantPembiayaanClient from './ConsultantPembiayaanClient';

export default async function ConsultantPembiayaanPage() {
  const { user, error } = await requireRole(ADVOCATE_ROLES);
  if (error) redirect('/unauthorized');

  const fundingsRaw = await prisma.caseFunding.findMany({
    where: { recipientId: user.id },
    include: {
      case: {
        select: {
          id: true,
          code: true,
          title: true,
          status: true,
          caseCategory: true,
          client: { select: { name: true } },
        },
      },
      disbursedBy: { select: { id: true, name: true } },
      verifiedBy: { select: { id: true, name: true } },
      expenses: {
        orderBy: { createdAt: 'asc' },
        include: {
          createdBy: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const serializedFundings = fundingsRaw.map((f) => ({
    ...f,
    disbursedAt: f.disbursedAt.toISOString(),
    submittedAt: f.submittedAt ? f.submittedAt.toISOString() : null,
    verifiedAt: f.verifiedAt ? f.verifiedAt.toISOString() : null,
    refundRecordedAt: f.refundRecordedAt ? f.refundRecordedAt.toISOString() : null,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
    expenses: f.expenses.map((e) => ({
      ...e,
      expenseDate: e.expenseDate.toISOString(),
      reviewedAt: e.reviewedAt ? e.reviewedAt.toISOString() : null,
      createdAt: e.createdAt.toISOString(),
      updatedAt: e.updatedAt.toISOString(),
    })),
  }));

  return <ConsultantPembiayaanClient initialFundings={serializedFundings} />;
}
