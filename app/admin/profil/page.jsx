import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES } from '../../../lib/roles';
import { prisma } from '../../../lib/prisma';
import AccountSecurityForm from '../../../src/components/AccountSecurityForm';

export default async function AdminProfilePage() {
  const { user, error } = await requireRole(LEADERSHIP_ROLES);
  if (error) redirect('/unauthorized');

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id }
  });

  if (!dbUser) redirect('/login');

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 24 }}>
      <h1 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, marginBottom: 8 }}>Profil Admin</h1>
      <p style={{ color: 'var(--txt-muted)', marginBottom: 24 }}>Kelola informasi pribadi dan keamanan akun admin Anda.</p>
      
      <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 20, border: '1px solid var(--border-subtle)' }}>
        <h2 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, marginBottom: 16 }}>Informasi Pribadi</h2>
        <div style={{ display: 'grid', gap: 16 }}>
          <div>
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', marginBottom: 4 }}>Nama Lengkap</div>
            <div style={{ fontWeight: 500 }}>{dbUser.name}</div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', marginBottom: 4 }}>Alamat Email</div>
            <div style={{ fontWeight: 500 }}>{dbUser.email}</div>
          </div>
        </div>
      </div>

      <AccountSecurityForm user={dbUser} />
    </div>
  );
}
