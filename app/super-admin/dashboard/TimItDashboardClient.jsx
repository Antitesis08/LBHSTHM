'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronRight,
  Search,
  Wifi,
  WifiOff,
  Clock,
  RefreshCw,
  Database,
  Users,
  UserPlus,
  RotateCcw,
} from 'lucide-react';
import { ALL_ROLES, ROLE_LABELS } from '../../../lib/roles';
import DashboardChartSection from '../../../src/components/DashboardChartSection';

function formatLastSeenDateTime(isoStr) {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '-';
  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  return `${datePart}, ${timePart} WIB`;
}

export default function TimItDashboardClient({ initialUsers = [], roleCountMap = {} }) {
  const [users, setUsers] = useState(initialUsers);
  const [panelOpen, setPanelOpen] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | ONLINE | OFFLINE
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [openUserId, setOpenUserId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const refreshSessions = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/super-admin/sessions', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.users)) setUsers(data.users);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      refreshSessions();
    }, 30000);
    const onVisibility = () => {
      if (!document.hidden) refreshSessions();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const onlineUsers = useMemo(() => users.filter((u) => u.isOnline), [users]);
  const offlineUsers = useMemo(() => users.filter((u) => !u.isOnline), [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => {
        if (statusFilter === 'ONLINE' && !u.isOnline) return false;
        if (statusFilter === 'OFFLINE' && u.isOnline) return false;
        if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
        if (!q) return true;
        return (
          (u.name || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (ROLE_LABELS[u.role] || u.role || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        const tA = a.lastSeenAt ? new Date(a.lastSeenAt).getTime() : 0;
        const tB = b.lastSeenAt ? new Date(b.lastSeenAt).getTime() : 0;
        return tB - tA;
      });
  }, [users, statusFilter, roleFilter, search]);

  return (
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Dashboard TIM IT STHM</h1>
          <p className="cust-page-sub">
            Pemantauan sesi aktif pengguna secara real-time, distribusi akun RBAC, dan kontrol sistem LKBH STHM.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/super-admin/backup" className="btn-secondary">
            <Database size={15} /> Backup &amp; Restore
          </Link>
          <Link href="/admin/users" className="btn-secondary">
            <Users size={15} /> Kelola User
          </Link>
          <Link href="/admin/users/tambah" className="btn-primary">
            <UserPlus size={15} /> Tambah User
          </Link>
        </div>
      </div>

      {/* Charts & Live Session Monitor */}
      <DashboardChartSection
        title="Statistik Pengguna & Status Sesi Aktif"
        style={{ marginBottom: 0 }}
        charts={[
          {
            title: 'Distribusi Akun per Role',
            type: 'bar',
            horizontal: true,
            labels: ALL_ROLES.map((r) => ROLE_LABELS[r]),
            values: ALL_ROLES.map((r) => roleCountMap[r] || 0),
          },
          {
            title: 'Status Sesi Akun (Online vs Tidak Aktif)',
            type: 'doughnut',
            labels: ['Sedang Aktif (Online)', 'Tidak Aktif (Offline)'],
            values: [onlineUsers.length, offlineUsers.length],
            colors: ['#1F4E42', '#B6914B'],
          },
        ]}
        highlights={[
          { label: 'Total Akun Terdaftar', value: users.length, accent: '#0F2A24', href: '/admin/users' },
          { label: 'Sedang Aktif (Online)', value: onlineUsers.length, accent: '#166534' },
          { label: 'Tidak Aktif (Offline)', value: offlineUsers.length, accent: '#7A5312' },
        ]}
      >
        {/* Monitor Sesi Akun */}
        <div style={{ border: '1.5px solid var(--border-strong)', borderRadius: 12, background: 'var(--bg-card)', overflow: 'hidden' }}>
          <div
            onClick={() => setPanelOpen((v) => !v)}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              padding: '13px 16px',
              background: 'var(--bg-subtle)',
              borderBottom: panelOpen ? '1.5px solid var(--border-strong)' : 'none',
              cursor: 'pointer',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {panelOpen ? <ChevronDown size={16} color="var(--txt-brand)" /> : <ChevronRight size={16} color="var(--txt-muted)" />}
              <strong style={{ fontSize: 'var(--fs-base)', color: 'var(--txt-primary)' }}>
                Monitor Sesi Akun (Sedang Aktif / Tidak Aktif &amp; Terakhir Dilihat)
              </strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 999, background: 'var(--status-success-bg)', color: 'var(--txt-success)', border: '1px solid var(--status-success-border)', fontSize: 'var(--fs-xs)', fontWeight: 700 }}>
                <Wifi size={12} /> {onlineUsers.length} Online
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 999, background: 'var(--bg-subtle)', color: 'var(--txt-muted)', border: '1px solid #D5CEC0', fontSize: 'var(--fs-xs)', fontWeight: 700 }}>
                <WifiOff size={12} /> {offlineUsers.length} Offline
              </span>
              <button
                type="button"
                onClick={refreshSessions}
                disabled={refreshing}
                title="Segarkan status sesi"
                className="ui-download-btn"
              >
                <RefreshCw size={12} /> {refreshing ? 'Menyegarkan...' : 'Refresh'}
              </button>
            </div>
          </div>

          {panelOpen && (
            <div style={{ padding: 14 }}>
              {/* Standard 1-Row Filter Bar */}
              <div className="ui-filter-bar" style={{ marginBottom: 12 }}>
                <div className="ui-filter-search">
                  <Search
                    size={15}
                    color="var(--txt-muted)"
                    style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama, email, atau role..."
                  />
                </div>

                <select
                  className="ui-filter-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="ALL">Semua Sesi ({users.length})</option>
                  <option value="ONLINE">Sedang Aktif ({onlineUsers.length})</option>
                  <option value="OFFLINE">Tidak Aktif ({offlineUsers.length})</option>
                </select>

                <select
                  className="ui-filter-select"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="ALL">Semua Role</option>
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]} ({roleCountMap[r] || 0})
                    </option>
                  ))}
                </select>

                {(search || statusFilter !== 'ALL' || roleFilter !== 'ALL') && (
                  <button
                    type="button"
                    className="ui-filter-toggle"
                    onClick={() => {
                      setSearch('');
                      setStatusFilter('ALL');
                      setRoleFilter('ALL');
                    }}
                  >
                    <RotateCcw size={14} /> Reset
                  </button>
                )}
              </div>

              {/* Scrollable User Session List */}
              <div style={{ maxHeight: 420, overflowY: 'auto', display: 'block', paddingRight: 4 }}>
                {filteredUsers.length === 0 ? (
                  <div style={{ padding: 28, textAlign: 'center', fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
                    Tidak ada pengguna pada filter status ini.
                  </div>
                ) : (
                  filteredUsers.map((u) => {
                    const isExpanded = openUserId === u.id;
                    return (
                      <div
                        key={u.id}
                        style={{
                          border: `1.5px solid ${u.isOnline ? 'var(--status-success-border)' : '#DDD5C7'}`,
                          borderRadius: 10,
                          marginBottom: 8,
                          background: u.isOnline ? '#F4FDF7' : 'var(--bg-card)',
                          overflow: 'hidden',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenUserId(isExpanded ? null : u.id)}
                          style={{
                            width: '100%',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            padding: '10px 14px',
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            textAlign: 'left',
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                            {isExpanded ? <ChevronDown size={15} color="var(--txt-brand)" /> : <ChevronRight size={15} color="var(--txt-muted)" />}
                            <span
                              style={{
                                width: 9,
                                height: 9,
                                borderRadius: '50%',
                                background: u.isOnline ? 'var(--status-success-solid)' : '#9E907F',
                                flexShrink: 0,
                              }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>{u.name}</div>
                              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                                {u.email} · {ROLE_LABELS[u.role] || u.role}
                              </div>
                            </div>
                          </div>

                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 700,
                              padding: '3px 10px',
                              borderRadius: 999,
                              background: u.isOnline ? 'var(--brand-primary)' : 'var(--bg-subtle)',
                              color: u.isOnline ? 'var(--txt-on-dark)' : 'var(--txt-muted)',
                              border: u.isOnline ? '1px solid var(--brand-primary)' : '1px solid #D5CEC0',
                              flexShrink: 0,
                            }}
                          >
                            {u.isOnline ? 'Sedang Aktif' : `Terakhir dilihat: ${formatLastSeenDateTime(u.lastSeenAt)}`}
                          </span>
                        </button>

                        {isExpanded && (
                          <div style={{ padding: '11px 14px 13px 38px', borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-card)', fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div>
                                <strong>Status Sesi:</strong>{' '}
                                {u.isOnline ? 'Sedang Online / Aktif di Portal' : 'Tidak Aktif (Offline)'}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--txt-muted)' }}>
                                <Clock size={13} />
                                <span>
                                  <strong>Terakhir Online:</strong> {formatLastSeenDateTime(u.lastSeenAt)}
                                </span>
                              </div>
                              <div>
                                <strong>Status Akun:</strong> {u.isActive === false ? 'Dinonaktifkan' : 'Aktif'} · <strong>Role:</strong> {ROLE_LABELS[u.role] || u.role}
                              </div>
                            </div>
                            <Link
                              href={`/admin/users?role=${u.role}`}
                              className="ui-table-detail-btn"
                              style={{ textDecoration: 'none' }}
                            >
                              Kelola di Manajemen User →
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </DashboardChartSection>
    </div>
  );
}
