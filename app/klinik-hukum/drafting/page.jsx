import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import DraftingClient from './DraftingClient';

export const dynamic = 'force-dynamic';

export default async function DraftingPage() {
  const { user } = await requireRole([
    'DIVISI_KLINIK_HUKUM',
    'PARALEGAL',
    'CONSULTANT',
    'SEKRETARIS',
    ...LEADERSHIP_ROLES,
  ]);

  const [drafts, cases] = await Promise.all([
    prisma.clinicDraft.findMany({
      include: { case: { select: { id: true, code: true, title: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.case.findMany({
      select: { id: true, code: true, title: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);

  const canEvaluate = ['DIVISI_KLINIK_HUKUM', 'CONSULTANT', ...LEADERSHIP_ROLES].includes(user.role);

  return <DraftingClient initialDrafts={drafts} cases={cases} canEvaluate={canEvaluate} />;
}
