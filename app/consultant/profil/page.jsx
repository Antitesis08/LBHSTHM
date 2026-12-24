import { redirect } from 'next/navigation';
import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { ADVOCATE_ROLES } from '../../../lib/roles';
import ConsultantProfileForm from '../../../src/components/ConsultantProfileForm';
import AccountSecurityForm from '../../../src/components/AccountSecurityForm';

export default async function ConsultantProfilePage() {
  const { user, error } = await requireRole(ADVOCATE_ROLES);
  if (error) redirect('/unauthorized');

  const profile = await prisma.consultantProfile.findUnique({
    where: { userId: user.id },
    include: {
      user: { select: { id: true, name: true, email: true, provider: true, hasManualPassword: true } },
    },
  });

  if (!profile) {
    redirect('/consultant/dashboard');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Profil &amp; Keamanan Akun Petugas</h1>
          <p className="cust-page-sub">
            Kelola foto, riwayat pendidikan, spesialisasi layanan, serta pengaturan keamanan akun Anda.
          </p>
        </div>
      </div>

      <div
        className="cust-profile-grid"
        style={{ gridTemplateColumns: 'minmax(0, 1.45fr) minmax(290px, 1fr)' }}
      >
        <ConsultantProfileForm profile={profile} embedded />
        <AccountSecurityForm user={profile.user} />
      </div>
    </div>
  );
}
