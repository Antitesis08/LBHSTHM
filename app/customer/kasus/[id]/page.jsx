import { redirect } from 'next/navigation';
import { getSessionUser, requireRole } from '../../../../lib/auth';
import { prisma } from '../../../../lib/prisma';
import CaseDetailClient from './CaseDetailClient';
import { getCaseAdvocateList } from '../../../../lib/caseAssignments';

export default async function CustomerCaseDetailPage({ params }) {
  // Defense in depth: check role even though middleware already checked
  const { user, error } = await requireRole(['CUSTOMER']);
  if (error) redirect('/unauthorized');

  const { id } = await params;

  // Fetch case with ownership check — customer can only see their own case
  const caseData = await prisma.case.findUnique({
    where: { id },
    include: {
      client: { select: { id: true, name: true, email: true } },
      consultant: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
      caseAdvocates: {
        include: {
          consultant: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
      documents: {
        include: { uploader: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      hearings: {
        orderBy: { date: 'asc' },
      },
      clientRating: true,
    },
  });

  // Case not found
  if (!caseData) redirect('/unauthorized');

  // Ownership check: customer can only access their own cases
  if (caseData.clientId !== user.id) {
    redirect('/unauthorized');
  }

  const advocateList = getCaseAdvocateList(caseData);

  // Serialize for client component
  const serializedCase = {
    ...caseData,
    createdAt: caseData.createdAt.toISOString(),
    updatedAt: caseData.updatedAt.toISOString(),
    closingSubmittedAt: caseData.closingSubmittedAt ? caseData.closingSubmittedAt.toISOString() : null,
    closingApprovedAt: caseData.closingApprovedAt ? caseData.closingApprovedAt.toISOString() : null,
    advocates: advocateList,
    consultant: caseData.consultant
      ? {
          name: advocateList.map((a) => a.name).join(', ') || caseData.consultant.user.name,
          type: caseData.consultant.type,
          division: caseData.consultant.division,
        }
      : advocateList[0]
      ? {
          name: advocateList.map((a) => a.name).join(', '),
          type: advocateList[0].type,
          division: advocateList[0].division,
        }
      : null,
    documents: caseData.documents.map((doc) => ({
      ...doc,
      createdAt: doc.createdAt.toISOString(),
    })),
    hearings: (caseData.hearings || []).map((h) => ({
      ...h,
      date: h.date.toISOString(),
      createdAt: h.createdAt.toISOString(),
    })),
    hasRating: Boolean(caseData.clientRating),
  };

  return <CaseDetailClient caseData={serializedCase} user={user} role="CUSTOMER" />;
}
