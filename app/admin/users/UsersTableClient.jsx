'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, UserPlus, RotateCcw, Users } from 'lucide-react';
import { ALL_ROLES, CONSULTANT_DIVISION_LABELS, ROLE_LABELS } from '../../../lib/roles';
import UserActions from '../../../src/components/UserActions';

const ROLE_COLORS = {
  SUPER_ADMIN: { color: 'var(--txt-primary)', bg: '#EEF4F1', border: 'var(--border-brand)' },
  PEMBINA: { color: 'var(--txt-info)', bg: 'var(--status-info-bg)', border: 'var(--status-info-border)' },
  PENGAWAS: { color: 'var(--txt-secondary)', bg: 'var(--bg-subtle)', border: '#D5CEC0' },
  PENASIHAT: { color: 'var(--txt-brand)', bg: 'var(--bg-tint-green)', border: 'var(--border-brand)' },
  KEPALA_LKBH: { color: 'var(--txt-warning)', bg: 'var(--status-warning-bg)', border: 'var(--status-warning-border)' },
  SEKRETARIS: { color: 'var(--txt-info)', bg: 'var(--status-info-bg)', border: 'var(--status-info-border)' },
  BENDAHARA: { color: 'var(--txt-danger)', bg: 'var(--status-danger-bg)', border: 'var(--status-danger-border)' },
  CONSULTANT: { color: 'var(--txt-brand)', bg: '#EEF4F1', border: 'var(--border-brand)' },
  DIVISI_KLINIK_HUKUM: { color: 'var(--txt-brand)', bg: 'var(--bg-tint-green)', border: 'var(--border-brand)' },
  PARALEGAL: { color: 'var(--txt-success)', bg: 'var(--status-success-bg)', border: 'var(--status-success-border)' },
  CUSTOMER: { color: 'var(--txt-secondary)', bg: 'var(--bg-subtle)', border: '#DDD5C7' },
};

export default function UsersTableClient({ initialUsers = [], initialRoleFilter = '' }) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(initialRoleFilter || 'ALL');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | ONLINE | OFFLINE | INACTIVE

  const roleCounts = useMemo(() => {
    const map = {};
    initialUsers.forEach((u) => {
      map[u.role] = (map[u.role] || 0) + 1;
    });
    return map;
  }, [initialUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialUsers.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (statusFilter === 'ONLINE' && !u.isOnline) return false;
      if (statusFilter === 'OFFLINE' && (u.isOnline || u.isActive === false)) return false;
      if (statusFilter === 'INACTIVE' && u.isActive !== false) return false;
      if (q) {
        const hay = [u.name, u.email, u.phone, ROLE_LABELS[u.role], u.consultantProfile?.division]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialUsers, search, roleFilter, statusFilter]);

  const onlineCount = useMemo(() => initialUsers.filter((u) => u.isOnline).length, [initialUsers]);

  return (
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Manajemen User</h1>
          <p className="cust-page-sub">
            Kelola akun pengguna, peran RBAC, status sesi aktif, dan kategorisasi Petugas (Litigasi / Non-Litigasi) oleh TIM IT STHM.
          </p>
        </div>
        <Link href="/admin/users/tambah" className="btn-primary">
          <UserPlus size={15} /> Tambah User
        </Link>
      </div>

      {/* Standard 1-Row Filter Bar */}
      <div className="ui-filter-bar" style={{ marginBottom: 0 }}>
        <div className="ui-filter-search">
          <Search
            size={16}
            color="var(--txt-muted)"
            style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, nomor telepon, atau jabatan..."
          />
        </div>

        <select
          className="ui-filter-select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="ALL">Semua Jabatan ({initialUsers.length})</option>
          {ALL_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]} ({roleCounts[r] || 0})
            </option>
          ))}
        </select>

        <select
          className="ui-filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">Semua Status Sesi</option>
          <option value="ONLINE">Sedang Aktif / Online ({onlineCount})</option>
          <option value="OFFLINE">Tidak Aktif (Offline)</option>
          <option value="INACTIVE">Akun Dinonaktifkan</option>
        </select>

        {(search || roleFilter !== 'ALL' || statusFilter !== 'ALL') && (
          <button
            type="button"
            className="ui-filter-toggle"
            onClick={() => {
              setSearch('');
              setRoleFilter('ALL');
              setStatusFilter('ALL');
            }}
          >
            <RotateCcw size={14} /> Reset
          </button>
        )}
      </div>

      {/* Numbered Forest Cream Table */}
      <div className="ui-table-card">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                <th style={{ minWidth: 230 }}>Nama Pengguna &amp; Email</th>
                <th style={{ minWidth: 190 }}>Jabatan / Peran</th>
                <th style={{ minWidth: 130 }}>Tanggal Daftar</th>
                <th style={{ minWidth: 185 }}>Status Sesi</th>
                <th style={{ minWidth: 180, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                    <Users size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
                    Tidak ada akun pengguna yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((item, idx) => {
                  const colors = ROLE_COLORS[item.role] || { color: 'var(--txt-secondary)', bg: 'var(--bg-subtle)', border: '#DDD5C7' };
                  const isOnline = item.isOnline;
                  return (
                    <tr key={item.id} style={{ opacity: item.isActive === false ? 0.65 : 1 }}>
                      <td className="ui-table-num">{idx + 1}</td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>
                          {item.name}
                          {item.isActive === false && (
                            <span style={{ marginLeft: 8, padding: '2px 7px', background: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: '1px solid var(--status-danger-border)', fontSize: 'var(--fs-2xs)', borderRadius: 999, fontWeight: 700 }}>
                              NONAKTIF
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>{item.email}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                          <span style={{ padding: '3px 10px', borderRadius: 999, background: colors.bg, color: colors.color, border: `1px solid ${colors.border}`, fontSize: 'var(--fs-xs)', fontWeight: 700 }}>
                            {ROLE_LABELS[item.role] || item.role}
                          </span>
                          {item.role === 'CONSULTANT' && item.consultantProfile?.division && (
                            <span style={{ padding: '2px 8px', borderRadius: 999, background: item.consultantProfile.division === 'LITIGASI' ? 'var(--status-warning-bg)' : 'var(--bg-tint-green)', color: item.consultantProfile.division === 'LITIGASI' ? 'var(--txt-warning)' : 'var(--txt-brand)', border: `1px solid ${item.consultantProfile.division === 'LITIGASI' ? 'var(--status-warning-border)' : 'var(--border-brand)'}`, fontSize: 'var(--fs-2xs)', fontWeight: 700 }}>
                              {CONSULTANT_DIVISION_LABELS[item.consultantProfile.division] || item.consultantProfile.division}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', whiteSpace: 'nowrap' }}>
                        {new Date(item.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              alignSelf: 'flex-start',
                              padding: '3px 10px',
                              borderRadius: 999,
                              background: isOnline ? 'var(--status-success-bg)' : 'var(--bg-subtle)',
                              color: isOnline ? 'var(--txt-success)' : 'var(--txt-muted)',
                              border: `1px solid ${isOnline ? 'var(--status-success-border)' : '#D5CEC0'}`,
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 700,
                            }}
                          >
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: isOnline ? 'var(--status-success-solid)' : '#9E907F' }} />
                            {isOnline ? 'Sedang Aktif' : 'Tidak Aktif'}
                          </span>
                          <span style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)' }}>
                            {isOnline
                              ? 'Sesi aktif saat ini'
                              : `Terakhir: ${item.lastSeenFormatted}`}
                          </span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                        <div style={{ display: 'inline-flex', justifyContent: 'center' }}>
                          <UserActions user={item} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
