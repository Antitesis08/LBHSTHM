import { redirect } from 'next/navigation';
import { Mail, Phone, ShieldCheck } from 'lucide-react';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import AccountSecurityForm from '../../../src/components/AccountSecurityForm';

export default async function CustomerProfilePage() {
  const { user, error } = await requireRole(['CUSTOMER']);
  if (error) redirect('/unauthorized');

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
  });

  if (!dbUser) redirect('/login');

  const initials = (dbUser.name || 'K')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Profil &amp; Keamanan Akun</h1>
          <p className="cust-page-sub">
            Periksa data identitas Anda dan kelola email atau kata sandi untuk keamanan akun.
          </p>
        </div>
      </div>

      <div className="cust-profile-grid">
        {/* Identity Summary Card */}
        <aside className="ui-card ui-card-accent-forest" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 14,
                background: 'var(--forest-deep)',
                color: 'var(--txt-on-dark)',
                display: 'grid',
                placeItems: 'center',
                fontFamily: 'Poppins, sans-serif',
                fontSize: 'var(--fs-lg)',
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: 'var(--fs-lg)',
                  fontWeight: 600,
                  fontFamily: 'Poppins, sans-serif',
                  color: 'var(--txt-primary)',
                  wordBreak: 'break-word',
                }}
              >
                {dbUser.name}
              </h2>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  marginTop: 6,
                  padding: '3px 10px',
                  borderRadius: 999,
                  background: 'var(--bg-tint-green)',
                  border: '1px solid var(--border-brand)',
                  color: 'var(--txt-brand)',
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 600,
                }}
              >
                <ShieldCheck size={13} /> Pemohon Bantuan Hukum
              </span>
            </div>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--line)',
              paddingTop: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div>
              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Mail size={13} /> Alamat Email
              </div>
              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 500, color: 'var(--txt-primary)', wordBreak: 'break-word' }}>
                {dbUser.email}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Phone size={13} /> Nomor Telepon
              </div>
              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 500, color: 'var(--txt-primary)' }}>
                {dbUser.phone || 'Belum diisi'}
              </div>
            </div>
          </div>
        </aside>

        {/* Security Forms */}
        <AccountSecurityForm user={dbUser} />
      </div>
    </div>
  );
}
