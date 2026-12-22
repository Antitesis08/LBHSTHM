import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';
import { ALL_ROLES, CONSULTANT_DIVISION_LABELS, ROLE_LABELS, SYSTEM_ADMIN_ROLES } from '../../../lib/roles';
import { getUserSessionStatus } from '../../../lib/sessionTracker';
import Link from 'next/link';
import UserActions from '../../../src/components/UserActions';

const ROLE_COLORS = {
  SUPER_ADMIN: { color: '#6d28d9', bg: '#ede9fe' },
  PEMBINA: { color: '#1e3a8a', bg: '#dbeafe' },
  PENGAWAS: { color: '#334155', bg: '#e2e8f0' },
  PENASIHAT: { color: '#0f766e', bg: '#ccfbf1' },
  KEPALA_LKBH: { color: '#92400e', bg: '#fef3c7' },
  SEKRETARIS: { color: '#0369a1', bg: '#e0f2fe' },
  BENDAHARA: { color: '#991b1b', bg: '#fee2e2' },
  CONSULTANT: { color: '#3730a3', bg: '#e0e7ff' },
  DIVISI_KLINIK_HUKUM: { color: '#7e22ce', bg: '#f3e8ff' },
  PARALEGAL: { color: '#065f46', bg: '#d1fae5' },
  CUSTOMER: { color: '#166534', bg: '#dcfce7' },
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Manajemen User</h1>
          <p style={{ color: '#657068' }}>Kelola seluruh akun pengguna dan kategorisasi Petugas (Litigasi / Non-Litigasi) oleh TIM IT STHM.</p>
        </div>
        <Link
          href="/admin/users/tambah"
          style={{ padding: '10px 16px', background: 'var(--primary, #3b4a2e)', color: '#fff', borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600 }}
        >
          + Tambah User
        </Link>
      </div>

      <div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <Link
          href="/admin/users"
          style={{ padding: '6px 12px', borderRadius: 999, fontSize: 12, textDecoration: 'none', background: roleFilter === '' ? 'var(--primary, #3b4a2e)' : '#f3f4f6', color: roleFilter === '' ? '#fff' : '#374151', fontWeight: 600 }}
        >
          Semua
        </Link>
        {ALL_ROLES.map((r) => (
          <Link
            key={r}
            href={`/admin/users?role=${r}`}
            style={{ padding: '6px 12px', borderRadius: 999, fontSize: 12, textDecoration: 'none', background: roleFilter === r ? 'var(--primary, #3b4a2e)' : '#f3f4f6', color: roleFilter === r ? '#fff' : '#374151', fontWeight: 600 }}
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
                <td colSpan="5" style={{ padding: 24, textAlign: 'center', color: '#657068' }}>Tidak ada user ditemukan.</td>
              </tr>
            ) : (
              users.map((item) => {
                const colors = ROLE_COLORS[item.role] || { color: '#374151', bg: '#f3f4f6' };
                const session = getUserSessionStatus(item.id);
                const isOnline = item.isActive !== false && session.isOnline;
                return (
                  <tr key={item.id} style={{ borderTop: '1px solid #f0f0f0', opacity: item.isActive === false ? 0.6 : 1 }}>
                    <td style={{ padding: 12 }}>
                      <div style={{ fontWeight: 600 }}>
                        {item.name}
                        {item.isActive === false && (
                          <span style={{ marginLeft: 8, padding: '2px 6px', background: '#f3f4f6', color: '#4b5563', fontSize: 10, borderRadius: 4, fontWeight: 700 }}>NONAKTIF</span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#657068' }}>{item.email}</div>
                    </td>
                    <td style={{ padding: 12 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                        <span style={{ padding: '4px 8px', borderRadius: 999, background: colors.bg, color: colors.color, fontSize: 12, fontWeight: 600 }}>
                          {ROLE_LABELS[item.role] || item.role}
                        </span>
                        {item.role === 'CONSULTANT' && item.consultantProfile?.division && (
                          <span style={{ padding: '3px 8px', borderRadius: 999, background: item.consultantProfile.division === 'LITIGASI' ? '#fef3c7' : '#ccfbf1', color: item.consultantProfile.division === 'LITIGASI' ? '#92400e' : '#115e59', fontSize: 11, fontWeight: 700 }}>
                            {CONSULTANT_DIVISION_LABELS[item.consultantProfile.division] || item.consultantProfile.division}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: 12, fontSize: 14, color: '#657068' }}>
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
                            fontSize: 11.5,
                            fontWeight: 700,
                          }}
                        >
                          <span style={{ width: 7, height: 7, borderRadius: '50%', background: isOnline ? '#16a34a' : '#94a3b8' }} />
                          {isOnline ? 'Sedang Aktif (Online)' : 'Tidak Aktif'}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>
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
