import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { SYSTEM_ADMIN_ROLES } from '../../../lib/roles';
import {
  DEFAULT_LANDING_CONTENT,
  mapConsultantToLandingOfficer,
  mergeLandingContent,
} from '../../../lib/landingContent';
import LandingCmsClient from './LandingCmsClient';

export default async function SuperAdminLandingPage() {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) redirect('/unauthorized');

  let content = mergeLandingContent(DEFAULT_LANDING_CONTENT);
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: 'landing_content' } });
    if (row?.value) {
      content = mergeLandingContent(JSON.parse(row.value));
    }
  } catch {
    content = mergeLandingContent(DEFAULT_LANDING_CONTENT);
  }

  let registeredOfficers = [];
  try {
    const consultants = await prisma.consultantProfile.findMany({
      where: {
        user: {
          isActive: true,
          role: { in: ['CONSULTANT', 'DIVISI_KLINIK_HUKUM'] },
        },
      },
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
      orderBy: { user: { name: 'asc' } },
    });
    registeredOfficers = consultants.map(mapConsultantToLandingOfficer).filter(Boolean);
  } catch {
    registeredOfficers = [];
  }

  return (
    <LandingCmsClient
      initialContent={content}
      initialRegisteredOfficers={registeredOfficers}
    />
  );
}
