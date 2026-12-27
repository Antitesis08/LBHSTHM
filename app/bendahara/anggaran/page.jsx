import { redirect } from 'next/navigation';
import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES, OVERSIGHT_ROLES } from '../../../lib/roles';
import { getCaseAdvocateList } from '../../../lib/caseAssignments';
import AnggaranClient from './AnggaranClient';

export default async function BendaharaAnggaranPage() {
  const { user, error } = await requireRole(['BENDAHARA', ...LEADERSHIP_ROLES, ...OVERSIGHT_ROLES]);
  if (error) redirect('/unauthorized');

  const readOnly = user.role !== 'BENDAHARA';

  const [fundingsRaw, casesRaw, ledgerRecords] = await Promise.all([
    prisma.caseFunding.findMany({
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
        recipient: { select: { id: true, name: true, email: true } },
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
    }),
    prisma.case.findMany({
      where: {
        OR: [{ consultantId: { not: null } }, { caseAdvocates: { some: {} } }],
      },
      include: {
        client: { select: { id: true, name: true, email: true } },
        consultant: { include: { user: { select: { id: true, name: true } } } },
        caseAdvocates: { include: { consultant: { include: { user: { select: { id: true, name: true } } } } } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.financialRecord.findMany({
      select: { type: true, amount: true },
    }),
  ]);

  let totalIncome = 0;
  let totalExpense = 0;
  for (const r of ledgerRecords) {
    if (r.type === 'INCOME') totalIncome += Number(r.amount || 0);
    else if (r.type === 'EXPENSE') totalExpense += Number(r.amount || 0);
  }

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

  const serializedCases = casesRaw.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    status: c.status,
    clientName: c.client?.name || 'Klien',
    advocates: getCaseAdvocateList(c).filter((a) => Boolean(a.userId)),
  }));

  return (
    <AnggaranClient
      initialFundings={serializedFundings}
      cases={serializedCases}
      initialBalance={{
        totalIncome,
        totalExpense,
        netBalance: totalIncome - totalExpense,
      }}
      readOnly={readOnly}
    />
  );
}
