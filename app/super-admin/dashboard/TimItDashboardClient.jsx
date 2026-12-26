'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, Search, Wifi, WifiOff, Clock, RefreshCw } from 'lucide-react';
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
    const timer = setInterval(refreshSessions, 10000);
    return () => clearInterval(timer);
  }, []);

  const onlineUsers = useMemo(() => users.filter((u) => u.isOnline), [users]);
  const offlineUsers = useMemo(() => users.filter((u) => !u.isOnline), [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => {
        if (statusFilter === 'ONLINE' && !u.isOnline) return false;
        if (statusFilter === 'OFFLINE' && u.isOnline) return false;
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
  }, [users, statusFilter, search]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-brand)' }}>
            Super Admin · Sistem Informasi LKBH STHM
          </span>
          <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 'var(--fs-2xl)', fontWeight: 600, margin: '6px 0 4px', color: 'var(--txt-primary)', letterSpacing: '-0.02em' }}>Dashboard TIM IT STHM</h1>
          <p style={{ margin: 0, color: 'var(--txt-muted)', fontSize: 'var(--fs-base)' }}>
            Pemantauan sesi aktif pengguna, manajemen akun, dan kontrol sistem LKBH STHM.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link
            href="/super-admin/backup"
            style={{ padding: '10px 16px', background: '#fff', border: '1px solid var(--line-strong)', borderRadius: 8, textDecoration: 'none', color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', fontWeight: 600 }}
          >
            Backup &amp; Restore Data
          </Link>
          <Link
            href="/admin/users"
            style={{ padding: '10px 16px', background: '#fff', border: '1px solid var(--line-strong)', borderRadius: 8, textDecoration: 'none', color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', fontWeight: 600 }}
          >
            Kelola Semua User
          </Link>
          <Link
            href="/admin/users/tambah"
            style={{ padding: '10px 16px', background: 'var(--olive-deep)', color: 'var(--txt-on-dark)', borderRadius: 8, textDecoration: 'none', fontSize: 'var(--fs-sm)', fontWeight: 600 }}
          >
            + Tambah User
          </Link>
        </div>
      </div>

      <DashboardChartSection
        title="Statistik Pengguna & Status Sesi Aktif"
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
            colors: ['#16a34a', '#94a3b8'],
          },
        ]}
        highlights={[
          { label: 'Total Akun', value: users.length, accent: '#0f172a', href: '/admin/users' },
          { label: 'Sedang Aktif (Online)', value: onlineUsers.length, accent: '#16a34a' },
          { label: 'Tidak Aktif (Offline)', value: offlineUsers.length, accent: '#64748b' },
        ]}
      >
        {/* Role Quick Filter Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {ALL_ROLES.map((r) => (
            <Link
              key={r}
              href={`/admin/users?role=${r}`}
              style={{
                padding: '5px 10px',
                borderRadius: 999,
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                textDecoration: 'none',
                color: 'var(--txt-secondary)',
                fontSize: 'var(--fs-xs)',
                fontWeight: 600,
              }}
            >
              {ROLE_LABELS[r]} ({roleCountMap[r] || 0})
            </Link>
          ))}
        </div>

        {/* Dropdown Monitor Sesi Aktif / Tidak Aktif & Terakhir Dilihat */}
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, background: '#fff', overflow: 'hidden' }}>
          <div
            onClick={() => setPanelOpen((v) => !v)}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              padding: '12px 16px',
              background: '#f8fafc',
              borderBottom: panelOpen ? '1px solid #e2e8f0' : 'none',
              cursor: 'pointer',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {panelOpen ? <ChevronDown size={16} color="#0f172a" /> : <ChevronRight size={16} color="#475569" />}
              <strong style={{ fontSize: 'var(--fs-base)', color: 'var(--txt-primary)' }}>
                Monitor Sesi Akun (Sedang Aktif / Tidak Aktif &amp; Terakhir Dilihat)
              </strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={(e) => e.stopPropagation()}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 999, background: '#dcfce7', color: 'var(--txt-success)', fontSize: 'var(--fs-xs)', fontWeight: 700 }}>
                <Wifi size={12} /> {onlineUsers.length} Online
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 999, background: '#f1f5f9', color: 'var(--txt-muted)', fontSize: 'var(--fs-xs)', fontWeight: 700 }}>
                <WifiOff size={12} /> {offlineUsers.length} Tidak Aktif
              </span>
              <button
                type="button"
                onClick={refreshSessions}
                disabled={refreshing}
                title="Segarkan status sesi"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '4px 9px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  background: '#fff',
                  color: 'var(--txt-secondary)',
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={12} /> {refreshing ? '...' : 'Refresh'}
              </button>
            </div>
          </div>

          {panelOpen && (
            <div style={{ padding: 14 }}>
              {/* Filter Tabs & Search */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {[
                    { key: 'ALL', label: `Semua (${users.length})` },
                    { key: 'ONLINE', label: `Sedang Aktif (${onlineUsers.length})` },
                    { key: 'OFFLINE', label: `Tidak Aktif (${offlineUsers.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 999,
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: `1px solid ${statusFilter === tab.key ? (tab.key === 'ONLINE' ? '#16a34a' : '#0f172a') : '#cbd5e1'}`,
                        background: statusFilter === tab.key ? (tab.key === 'ONLINE' ? '#16a34a' : '#0f172a') : '#fff',
                        color: statusFilter === tab.key ? '#fff' : '#334155',
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div style={{ position: 'relative', minWidth: 220, flex: '0 1 280px' }}>
                  <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama, email, atau role..."
                    style={{ width: '100%', padding: '7px 10px 7px 32px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 'var(--fs-xs)', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {/* Scrollable User Session Dropdown List */}
              <div style={{ maxHeight: 380, overflowY: 'auto', display: 'block' }}>
                {filteredUsers.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                    Tidak ada pengguna pada filter status ini.
                  </div>
                ) : (
                  filteredUsers.map((u) => {
                    const isExpanded = openUserId === u.id;
                    return (
                      <div
                        key={u.id}
                        style={{
                          border: `1px solid ${u.isOnline ? '#bbf7d0' : '#e2e8f0'}`,
                          borderRadius: 8,
                          marginBottom: 8,
                          background: u.isOnline ? '#f0fdf4' : '#ffffff',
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
                            {isExpanded ? <ChevronDown size={15} color="#475569" /> : <ChevronRight size={15} color="#64748b" />}
                            <span
                              style={{
                                width: 9,
                                height: 9,
                                borderRadius: '50%',
                                background: u.isOnline ? '#16a34a' : '#94a3b8',
                                flexShrink: 0,
                              }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>{u.name}</div>
                              <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)' }}>
                                {u.email} · {ROLE_LABELS[u.role] || u.role}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: 'var(--fs-xs)',
                                fontWeight: 700,
                                padding: '3px 9px',
                                borderRadius: 999,
                                background: u.isOnline ? '#16a34a' : '#f1f5f9',
                                color: u.isOnline ? '#fff' : '#475569',
                              }}
                            >
                              {u.isOnline ? 'Sedang Aktif' : `Terakhir dilihat: ${formatLastSeenDateTime(u.lastSeenAt)}`}
                            </span>
                          </div>
                        </button>

                        {isExpanded && (
                          <div style={{ padding: '10px 14px 12px 36px', borderTop: '1px solid #e2e8f0', background: '#fff', fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div>
                                <strong>Status Sesi:</strong>{' '}
                                {u.isOnline ? 'Sedang Online / Aktif di Portal' : 'Tidak Aktif (Offline)'}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--txt-muted)' }}>
                                <Clock size={13} />
                                <span>
                                  <strong>Terakhir Online:</strong>{' '}
                                  {formatLastSeenDateTime(u.lastSeenAt)}
                                </span>
                              </div>
                              <div>
                                <strong>Status Akun:</strong> {u.isActive === false ? 'Dinonaktifkan' : 'Aktif'} · <strong>Role:</strong> {ROLE_LABELS[u.role] || u.role}
                              </div>
                            </div>
                            <Link
                              href={`/admin/users?role=${u.role}`}
                              style={{ padding: '6px 12px', borderRadius: 6, background: '#0f172a', color: 'var(--txt-on-dark)', textDecoration: 'none', fontSize: 'var(--fs-xs)', fontWeight: 700 }}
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
