import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { SYSTEM_ADMIN_ROLES } from '../../../lib/roles';
import { DEFAULT_LANDING_CONTENT, mergeLandingContent } from '../../../lib/landingContent';
import LandingCmsClient from './LandingCmsClient';

export default async function SuperAdminLandingPage() {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) redirect('/unauthorized');

  let content = DEFAULT_LANDING_CONTENT;
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: 'landing_content' } });
    if (row?.value) {
      content = mergeLandingContent(JSON.parse(row.value));
    }
  } catch {
    content = DEFAULT_LANDING_CONTENT;
  }

  return <LandingCmsClient initialContent={content} />;
}
