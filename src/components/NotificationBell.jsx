'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, Trash2, X, ChevronDown, ChevronRight, UserCheck } from 'lucide-react';

function inferSourceRole(notif) {
  const text = `${notif?.title || ''} ${notif?.body || ''}`.toLowerCase();
  if (text.includes('penasihat')) return 'Penasihat LKBH';
  if (text.includes('pengawas') || text.includes('audit') || text.includes('kepatuhan sop')) return 'Dewan Pengawas';
  if (text.includes('pembina') || text.includes('ketua sthm')) return 'Ketua Pembina (Ketua STHM)';
  if (
    text.includes('sekretaris') ||
    text.includes('sekretariat') ||
    text.includes('surat perintah') ||
    text.includes('surat tugas') ||
    text.includes('sprin') ||
    text.includes('dossier') ||
    text.includes('berkas tervalidasi') ||
    text.includes('perbaikan berkas')
  ) {
    return 'Sekretaris LKBH';
  }
  if (
    text.includes('kepala lkbh') ||
    text.includes('gelar kasus') ||
    text.includes('undangan') ||
    text.includes('penugasan') ||
    text.includes('ditugaskan')
  ) {
    return 'Kepala LKBH STHM';
  }
  if (text.includes('bendahara') || text.includes('keuangan') || text.includes('anggaran') || text.includes('biaya operasional')) {
    return 'Bendahara LKBH';
  }
  if (text.includes('paralegal') || text.includes('observasi')) return 'Paralegal Tersertifikasi';
  if (
    text.includes('konsultan') ||
    text.includes('petugas') ||
    text.includes('sidang') ||
    text.includes('dokumen hasil') ||
    text.includes('penyelesaian perkara')
  ) {
    return 'Petugas';
  }
  if (text.includes('klien') || text.includes('permohonan') || text.includes('pengajuan')) return 'Klien / Pemohon';
  return 'Sistem LKBH STHM';
}

const cachedNotifState = {
  notifications: [],
  unreadCount: 0,
};

export default function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [notifications, setNotifications] = useState(() => cachedNotifState.notifications);

  const closeModal = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 180);
  };
  const [unreadCount, setUnreadCount] = useState(() => cachedNotifState.unreadCount);
  const [permission, setPermission] = useState('default');
  const [filterTab, setFilterTab] = useState('ALL'); // ALL | UNREAD
  const [openRoles, setOpenRoles] = useState({});
  const [expandedNotifId, setExpandedNotifId] = useState(null);
  const [busy, setBusy] = useState(false);
  const seenIdsRef = useRef(new Set());
  const initializedRef = useRef(false);

  const requestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
    } catch {
      // Ignore browser blocks on non-gesture prompt
    }
  };

  useEffect(() => {
    const clearCache = () => {
      cachedNotifState.notifications = [];
      cachedNotifState.unreadCount = 0;
      setNotifications([]);
      setUnreadCount(0);
    };
    window.addEventListener('lbh:clear-nav-cache', clearCache);
    return () => window.removeEventListener('lbh:clear-nav-cache', clearCache);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(window.Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    let active = true;

    async function fetchNotifications() {
      try {
        const res = await fetch('/api/notifications', { credentials: 'include', cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;

        const list = data.notifications || [];
        const unread = data.unreadCount || 0;
        cachedNotifState.notifications = list;
        cachedNotifState.unreadCount = unread;
        setNotifications(list);
        setUnreadCount(unread);

        if (!initializedRef.current) {
          list.forEach((n) => seenIdsRef.current.add(n.id));
          initializedRef.current = true;
          return;
        }

        let hasNew = false;
        list.forEach((n) => {
          if (!seenIdsRef.current.has(n.id)) {
            seenIdsRef.current.add(n.id);
            hasNew = true;
            if (
              !n.isRead &&
              typeof window !== 'undefined' &&
              'Notification' in window &&
              window.Notification.permission === 'granted'
            ) {
              new window.Notification(n.title, {
                body: n.body,
                icon: '/img/logo_LKBH-removebg-preview.png',
              });
            }
          }
        });
        if (hasNew) {
          window.dispatchEvent(new Event('lbh:refresh-badges'));
        }
      } catch {
        // Silent retry on next poll
      }
    }

    fetchNotifications();
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchNotifications();
    }, 30000);
    const onVisibility = () => {
      if (!document.hidden) fetchNotifications();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const visibleNotifications = useMemo(() => {
    if (filterTab === 'UNREAD') return notifications.filter((n) => !n.isRead);
    return notifications;
  }, [notifications, filterTab]);

  const groupedByRole = useMemo(() => {
    const map = new Map();
    visibleNotifications.forEach((n) => {
      const roleName = inferSourceRole(n);
      if (!map.has(roleName)) {
        map.set(roleName, { roleName, items: [], unread: 0 });
      }
      const entry = map.get(roleName);
      entry.items.push(n);
      if (!n.isRead) entry.unread += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.unread - a.unread || b.items.length - a.items.length);
  }, [visibleNotifications]);

  async function markOneRead(notif) {
    if (!notif || notif.isRead) return;
    setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: notif.id }),
    });
  }

  async function markAllRead() {
    if (busy || unreadCount === 0) return;
    setBusy(true);
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } finally {
      setBusy(false);
    }
  }

  async function deleteOne(notif) {
    if (!notif) return;
    setNotifications((prev) => prev.filter((n) => n.id !== notif.id));
    if (!notif.isRead) setUnreadCount((c) => Math.max(0, c - 1));
    if (expandedNotifId === notif.id) setExpandedNotifId(null);
    await fetch(`/api/notifications?id=${encodeURIComponent(notif.id)}`, { method: 'DELETE' });
  }

  async function deleteGroup(roleGroup) {
    if (busy || !roleGroup?.items?.length) return;
    const ids = roleGroup.items.map((i) => i.id);
    const removedUnread = roleGroup.items.filter((i) => !i.isRead).length;
    setNotifications((prev) => prev.filter((n) => !ids.includes(n.id)));
    setUnreadCount((c) => Math.max(0, c - removedUnread));
    await fetch('/api/notifications', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    });
  }

  async function clearAllNotifications() {
    if (busy || notifications.length === 0) return;
    setBusy(true);
    try {
      await fetch('/api/notifications?all=true', { method: 'DELETE' });
      setNotifications([]);
      setUnreadCount(0);
      setExpandedNotifId(null);
    } finally {
      setBusy(false);
    }
  }

  const handleToggleNotif = (notif) => {
    const nextOpen = expandedNotifId === notif.id ? null : notif.id;
    setExpandedNotifId(nextOpen);
    if (nextOpen && !notif.isRead) {
      markOneRead(notif);
    }
  };

  const modal =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pusat Notifikasi"
            className={`ui-modal-backdrop${closing ? ' is-closing' : ''}`}
            onMouseDown={closeModal}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              background: 'rgba(15, 23, 42, 0.58)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              className={`ui-modal-card${closing ? ' is-closing' : ''}`}
              onMouseDown={(e) => e.stopPropagation()}
              style={{
                width: '94vw',
                maxWidth: 740,
                height: '82dvh',
                maxHeight: '88dvh',
                background: 'var(--bg-card)',
                borderRadius: 14,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 24px 60px rgba(15, 23, 42, 0.32)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  flexShrink: 0,
                  padding: '16px 20px',
                  background: 'var(--brand-primary)',
                  color: 'var(--txt-on-dark)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 9,
                      background: 'rgba(255,255,255,0.14)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <Bell size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--fs-md)', fontWeight: 800, lineHeight: 1.2 }}>
                      Pusat Notifikasi LKBH STHM
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 2 }}>
                      Dikelompokkan berdasarkan role pengirim · Klik notifikasi untuk membaca detail
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {permission === 'default' && (
                    <button
                      type="button"
                      onClick={requestBrowserPermission}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 7,
                        border: '1px solid rgba(255,255,255,0.3)',
                        background: 'rgba(255,255,255,0.12)',
                        color: 'var(--txt-on-dark)',
                        fontSize: 'var(--fs-2xs)',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Aktifkan Pop-up Browser
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={closeModal}
                    aria-label="Tutup Notifikasi"
                    className="notif-modal-close"
                    style={{
                      borderRadius: 8,
                      border: 'none',
                      background: 'rgba(255,255,255,0.14)',
                      color: 'var(--txt-on-dark)',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Filter & Bulk Action Bar */}
              <div
                style={{
                  flexShrink: 0,
                  padding: '10px 20px',
                  background: 'var(--bg-subtle)',
                  borderBottom: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setFilterTab('ALL')}
                    className="notif-filter-btn"
                    style={{
                      padding: '6px 12px',
                      borderRadius: 999,
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 700,
                      border: `1px solid ${filterTab === 'ALL' ? '#1F4E42' : 'var(--border-strong)'}`,
                      background: filterTab === 'ALL' ? '#1F4E42' : 'var(--bg-card)',
                      color: filterTab === 'ALL' ? 'var(--txt-on-dark)' : 'var(--txt-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    Semua ({notifications.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTab('UNREAD')}
                    className="notif-filter-btn"
                    style={{
                      padding: '6px 12px',
                      borderRadius: 999,
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 700,
                      border: `1px solid ${filterTab === 'UNREAD' ? 'var(--status-danger-solid)' : 'var(--border-strong)'}`,
                      background: filterTab === 'UNREAD' ? 'var(--status-danger-solid)' : 'var(--bg-card)',
                      color: filterTab === 'UNREAD' ? 'var(--txt-on-dark)' : 'var(--txt-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    Belum Dibaca ({unreadCount})
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={markAllRead}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '6px 11px',
                        borderRadius: 7,
                        border: '1px solid var(--status-success-border)',
                        background: 'var(--status-success-bg)',
                        color: 'var(--txt-success)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <CheckCheck size={14} /> Tandai Semua Dibaca
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={clearAllNotifications}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '6px 11px',
                        borderRadius: 7,
                        border: '1px solid var(--status-danger-border)',
                        background: 'var(--status-danger-bg)',
                        color: 'var(--txt-danger)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={14} /> Hapus Semua (Clear)
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Grouped Body (block layout agar child tidak pernah menyusut/terpotong flex-shrink) */}
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: 'scroll',
                  overscrollBehavior: 'contain',
                  WebkitOverflowScrolling: 'touch',
                  padding: '16px 20px',
                  display: 'block',
                }}
              >
                {groupedByRole.length === 0 ? (
                  <div style={{ padding: '44px 16px', textAlign: 'center', color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)' }}>
                    <Bell size={30} color="#cbd5e1" style={{ margin: '0 auto 10px', display: 'block' }} />
                    {filterTab === 'UNREAD' ? 'Tidak ada notifikasi yang belum dibaca.' : 'Belum ada notifikasi masuk.'}
                  </div>
                ) : (
                  groupedByRole.map((group) => {
                    const isRoleOpen = Boolean(openRoles[group.roleName]);

                    return (
                      <div
                        key={group.roleName}
                        style={{
                          border: `1px solid ${group.unread > 0 ? 'var(--status-danger-border)' : 'var(--border-subtle)'}`,
                          borderRadius: 10,
                          marginBottom: 10,
                          background: 'var(--bg-card)',
                        }}
                      >
                        {/* Role Group Dropdown Header */}
                        <div
                          onClick={() => setOpenRoles((prev) => ({ ...prev, [group.roleName]: !isRoleOpen }))}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            padding: '11px 14px',
                            background: isRoleOpen ? 'var(--bg-subtle)' : 'var(--bg-card)',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                            {isRoleOpen ? <ChevronDown size={16} color="#334155" /> : <ChevronRight size={16} color="#64748b" />}
                            <UserCheck size={15} color="#1F4E42" />
                            <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                              Dari: {group.roleName}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            {group.unread > 0 && (
                              <span
                                style={{
                                  fontSize: 'var(--fs-2xs)',
                                  fontWeight: 800,
                                  padding: '2px 8px',
                                  borderRadius: 999,
                                  background: 'var(--status-danger-solid)',
                                  color: 'var(--txt-on-dark)',
                                }}
                              >
                                {group.unread} Baru
                              </span>
                            )}
                            <span
                              style={{
                                fontSize: 'var(--fs-2xs)',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 999,
                                background: 'var(--bg-subtle)',
                                color: 'var(--txt-secondary)',
                              }}
                            >
                              {group.items.length} Notif
                            </span>
                            <button
                              type="button"
                              title={`Hapus semua notifikasi dari ${group.roleName}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteGroup(group);
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 26,
                                height: 26,
                                borderRadius: 6,
                                border: '1px solid var(--status-danger-border)',
                                background: 'var(--status-danger-bg)',
                                color: 'var(--txt-danger)',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Role Notifications List */}
                        {isRoleOpen && (
                          <div className="ui-dropdown-reveal" style={{ borderTop: '1px solid var(--border-subtle)', padding: '8px 10px', background: '#fafafa', display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {group.items.map((n) => {
                              const isExpanded = expandedNotifId === n.id;
                              return (
                                <div
                                  key={n.id}
                                  style={{
                                    border: `1px solid ${!n.isRead ? 'var(--status-success-border)' : 'var(--border-subtle)'}`,
                                    borderRadius: 8,
                                    background: !n.isRead ? 'var(--status-success-bg)' : 'var(--bg-card)',
                                    overflow: 'hidden',
                                  }}
                                >
                                  <div
                                    onClick={() => handleToggleNotif(n)}
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      gap: 10,
                                      padding: '10px 12px',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                                      {!n.isRead && (
                                        <span
                                          style={{
                                            width: 8,
                                            height: 8,
                                            borderRadius: '50%',
                                            background: 'var(--status-danger-solid)',
                                            flexShrink: 0,
                                          }}
                                        />
                                      )}
                                      <div style={{ minWidth: 0, flex: 1 }}>
                                        <div
                                          style={{
                                            fontSize: 'var(--fs-sm)',
                                            fontWeight: !n.isRead ? 800 : 600,
                                            color: 'var(--txt-primary)',
                                            whiteSpace: isExpanded ? 'normal' : 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                          }}
                                        >
                                          {n.title}
                                        </div>
                                        <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                                          {new Date(n.createdAt).toLocaleString('id-ID')} · {!n.isRead ? 'Belum dibaca' : 'Sudah dibaca'}
                                        </div>
                                      </div>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                      <button
                                        type="button"
                                        title="Hapus notifikasi ini"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          deleteOne(n);
                                        }}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          width: 26,
                                          height: 26,
                                          borderRadius: 6,
                                          border: 'none',
                                          background: 'transparent',
                                          color: 'var(--txt-muted)',
                                          cursor: 'pointer',
                                        }}
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                      {isExpanded ? <ChevronDown size={15} color="#475569" /> : <ChevronRight size={15} color="#64748b" />}
                                    </div>
                                  </div>

                                  {isExpanded && (
                                    <div
                                      className="ui-dropdown-reveal"
                                      style={{
                                        padding: '10px 14px 12px',
                                        borderTop: '1px solid var(--border-subtle)',
                                        background: 'var(--bg-card)',
                                        fontSize: 'var(--fs-sm)',
                                        color: 'var(--txt-secondary)',
                                        lineHeight: 1.6,
                                      }}
                                    >
                                      <div style={{ whiteSpace: 'pre-wrap' }}>{n.body}</div>
                                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                                        <button
                                          type="button"
                                          onClick={() => deleteOne(n)}
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 5,
                                            padding: '5px 10px',
                                            borderRadius: 6,
                                            border: '1px solid var(--status-danger-border)',
                                            background: 'var(--status-danger-bg)',
                                            color: 'var(--txt-danger)',
                                            fontSize: 'var(--fs-xs)',
                                            fontWeight: 700,
                                            cursor: 'pointer',
                                          }}
                                        >
                                          <Trash2 size={13} /> Hapus Notifikasi
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        className="icon-button notification notif-bell-btn"
        aria-label="Buka Pusat Notifikasi"
        title="Buka Pusat Notifikasi"
        onClick={() => {
          if (permission === 'default') requestBrowserPermission();
          setOpenRoles({});
          setExpandedNotifId(null);
          setOpen(true);
        }}
        style={{
          position: 'relative',
          cursor: 'pointer',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-strong)',
          borderRadius: 8,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--txt-primary)',
          flexShrink: 0,
        }}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -4,
              right: -4,
              minWidth: 18,
              height: 18,
              padding: '0 4px',
              borderRadius: 999,
              background: 'var(--status-danger-solid)',
              color: 'var(--txt-on-dark)',
              fontSize: 'var(--fs-2xs)',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {modal}
    </>
  );
}
