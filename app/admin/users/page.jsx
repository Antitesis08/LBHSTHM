import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { ALL_ROLES, CONSULTANT_DIVISION_LABELS, ROLE_LABELS, SYSTEM_ADMIN_ROLES } from '../../../lib/roles';
import { getUserSessionStatus } from '../../../lib/sessionTracker';
import Link from 'next/link';
import UserActions from '../../../src/components/UserActions';

const ROLE_COLORS = {
  SUPER_ADMIN: { color: 'var(--txt-primary)', bg: '#eef3ec' },
  PEMBINA: { color: 'var(--txt-info)', bg: '#f0f6fc' },
  PENGAWAS: { color: 'var(--txt-secondary)', bg: '#f1f5f9' },
  PENASIHAT: { color: 'var(--txt-brand)', bg: '#f0fdfa' },
  KEPALA_LKBH: { color: 'var(--txt-warning)', bg: '#fdfbf3' },
  SEKRETARIS: { color: 'var(--txt-info)', bg: '#f0f6fc' },
  BENDAHARA: { color: 'var(--txt-danger)', bg: '#fef2f2' },
  CONSULTANT: { color: 'var(--txt-primary)', bg: '#eef3ec' },
  DIVISI_KLINIK_HUKUM: { color: 'var(--txt-brand)', bg: '#f0fdfa' },
  PARALEGAL: { color: 'var(--txt-brand)', bg: '#f5f9f4' },
  CUSTOMER: { color: 'var(--txt-secondary)', bg: '#f8fafc' },
};

export default async function AdminUsersPage({ searchParams }) {
  const { error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) redirect('/unauthorized');

  const rawRole = (await searchParams)?.role || '';
  const roleFilter = ALL_ROLES.includes(rawRole) ? rawRole : '';

  const users = await prisma.user.findMany({
    where: roleFilter ? { role: roleFilter } : undefined,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      provider: true,
      isVerified: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      consultantProfile: {
        select: {
          division: true,
          bio: true,
          specialization: true,
          isAvailable: true,
          _count: {
            select: { casesAssigned: true }
          }
        }
      },
      _count: {
        select: {
          casesAsClient: true,
        }
      },
    },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-brand)' }}>
            Manajemen akun &amp; RBAC · TIM IT STHM
          </span>
          <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 'var(--fs-2xl)', fontWeight: 600, margin: '6px 0 4px', color: 'var(--txt-primary)', letterSpacing: '-0.02em' }}>Manajemen User</h1>
          <p style={{ color: 'var(--txt-muted)', fontSize: 'var(--fs-base)', margin: 0 }}>Kelola akun pengguna dan kategorisasi Petugas (Litigasi / Non-Litigasi) oleh TIM IT STHM.</p>
        </div>
        <Link
          href="/admin/users/tambah"
          style={{ padding: '10px 16px', background: 'var(--olive-deep)', color: 'var(--txt-on-dark)', borderRadius: 8, textDecoration: 'none', fontSize: 'var(--fs-sm)', fontWeight: 600 }}
        >
          + Tambah User
        </Link>
      </div>

      <div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <Link
          href="/admin/users"
          style={{ padding: '6px 12px', borderRadius: 999, fontSize: 'var(--fs-xs)', textDecoration: 'none', background: roleFilter === '' ? 'var(--primary, #3b4a2e)' : '#f3f4f6', color: roleFilter === '' ? '#fff' : '#374151', fontWeight: 600 }}
        >
          Semua
        </Link>
        {ALL_ROLES.map((r) => (
          <Link
            key={r}
            href={`/admin/users?role=${r}`}
            style={{ padding: '6px 12px', borderRadius: 999, fontSize: 'var(--fs-xs)', textDecoration: 'none', background: roleFilter === r ? 'var(--primary, #3b4a2e)' : '#f3f4f6', color: roleFilter === r ? '#fff' : '#374151', fontWeight: 600 }}
          >
            {ROLE_LABELS[r]}
          </Link>
        ))}
      </div>

      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ background: '#f9fafb' }}>
            <tr>
              <th style={{ textAlign: 'left', padding: 12 }}>Nama Pengguna</th>
              <th style={{ textAlign: 'left', padding: 12 }}>Jabatan / Peran</th>
              <th style={{ textAlign: 'left', padding: 12 }}>Tanggal Daftar</th>
              <th style={{ textAlign: 'left', padding: 12 }}>Status Sesi</th>
              <th style={{ textAlign: 'right', padding: 12 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ padding: 24, textAlign: 'center', color: 'var(--txt-muted)' }}>Tidak ada user ditemukan.</td>
              </tr>
            ) : (
              users.map((item) => {
                const colors = ROLE_COLORS[item.role] || { color: 'var(--txt-secondary)', bg: '#f3f4f6' };
                const session = getUserSessionStatus(item.id);
                const isOnline = item.isActive !== false && session.isOnline;
                return (
                  <tr key={item.id} style={{ borderTop: '1px solid #f0f0f0', opacity: item.isActive === false ? 0.6 : 1 }}>
                    <td style={{ padding: 12 }}>
                      <div style={{ fontWeight: 600 }}>
                        {item.name}
                        {item.isActive === false && (
                          <span style={{ marginLeft: 8, padding: '2px 6px', background: '#f3f4f6', color: 'var(--txt-muted)', fontSize: 'var(--fs-2xs)', borderRadius: 4, fontWeight: 700 }}>NONAKTIF</span>
                        )}
                      </div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>{item.email}</div>
                    </td>
                    <td style={{ padding: 12 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                        <span style={{ padding: '4px 8px', borderRadius: 999, background: colors.bg, color: colors.color, fontSize: 'var(--fs-xs)', fontWeight: 600 }}>
                          {ROLE_LABELS[item.role] || item.role}
                        </span>
                        {item.role === 'CONSULTANT' && item.consultantProfile?.division && (
                          <span style={{ padding: '3px 8px', borderRadius: 999, background: item.consultantProfile.division === 'LITIGASI' ? '#fef3c7' : '#ccfbf1', color: item.consultantProfile.division === 'LITIGASI' ? '#92400e' : '#115e59', fontSize: 'var(--fs-2xs)', fontWeight: 700 }}>
                            {CONSULTANT_DIVISION_LABELS[item.consultantProfile.division] || item.consultantProfile.division}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: 12, fontSize: 'var(--fs-base)', color: 'var(--txt-muted)' }}>
                      {new Date(item.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td style={{ padding: 12 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            alignSelf: 'flex-start',
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: isOnline ? '#dcfce7' : '#f1f5f9',
                            color: isOnline ? '#166534' : '#475569',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 700,
                          }}
                        >
                          <span style={{ width: 7, height: 7, borderRadius: '50%', background: isOnline ? '#16a34a' : '#94a3b8' }} />
                          {isOnline ? 'Sedang Aktif (Online)' : 'Tidak Aktif'}
                        </span>
                        <span style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)' }}>
                          {isOnline
                            ? 'Sesi aktif saat ini'
                            : `Terakhir dilihat: ${new Intl.DateTimeFormat('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: false,
                              }).format(new Date(session.lastSeenAt || item.updatedAt || item.createdAt))} WIB`}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: 12, display: 'flex', justifyContent: 'flex-end' }}>
                      <UserActions user={item} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
