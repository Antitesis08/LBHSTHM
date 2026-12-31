import { Cormorant_Garamond, Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './landing.css';
import { prisma } from '../lib/prisma';
import {
  DEFAULT_LANDING_CONTENT,
  mapConsultantToLandingOfficer,
  mergeLandingContent,
} from '../lib/landingContent';
import LandingExperience from '../src/components/landing/LandingExperience';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'LKBH STHM | Layanan Bantuan Hukum Pro Bono',
  description:
    'Lembaga Konsultasi dan Bantuan Hukum Sekolah Tinggi Hukum Militer Ditkumad. Konsultasi, pendampingan, legal opinion, mediasi, dan bantuan hukum pro bono.',
};

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--lp-font-display',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--lp-font-body',
  display: 'swap',
});

const ibmMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--lp-font-mono',
  display: 'swap',
});

async function getInitialLandingPayload() {
  let content = mergeLandingContent(DEFAULT_LANDING_CONTENT);
  let publicOfficers = [];

  try {
    const [settingRow, consultants] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { key: 'landing_content' } }),
      prisma.consultantProfile.findMany({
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
      }),
    ]);

    if (settingRow?.value) {
      content = mergeLandingContent(JSON.parse(settingRow.value));
    }

    const visibleRegistered = consultants
      .map(mapConsultantToLandingOfficer)
      .filter((item) => item && item.showOnLanding);

    publicOfficers = content.useConsultantProfiles
      ? [...visibleRegistered, ...(content.officers || [])]
      : [...(content.officers || [])];
  } catch {
    content = mergeLandingContent(DEFAULT_LANDING_CONTENT);
    publicOfficers = [...(content.officers || [])];
  }

  return { content, publicOfficers };
}

export default async function HomePage() {
  const { content, publicOfficers } = await getInitialLandingPayload();

  return (
    <div
      className={`landing-root ${cormorant.variable} ${jakarta.variable} ${ibmMono.variable}`}
    >
      <LandingExperience initialContent={content} initialOfficers={publicOfficers} />
    </div>
  );
}
