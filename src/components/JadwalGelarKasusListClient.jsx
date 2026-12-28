'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronDown,
  Search,
  User,
  Eye,
  CalendarDays,
  FileText,
  X,
  RotateCcw,
  MapPin,
  Clock,
  FolderOpen,
  Shirt,
  FileBadge2,
} from 'lucide-react';
import JadwalGelarKasusActions from './JadwalGelarKasusActions';
import FileActionButtons from './FileActionButtons';
import SafePdfIframe from './SafePdfIframe';
import DrawerQuickNav from './DrawerQuickNav';
import SuratUndanganPreviewModal, { ATTENDANCE_NOTE } from './SuratUndanganPreviewModal';

function getStatusBadge(stage) {
  if (stage === 'GELAR_KASUS_SELESAI') {
    return { label: 'Selesai', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' };
  }
  if (stage === 'GELAR_KASUS_LO_SIGNED') {
    return { label: 'LO Bertanda Tangan · Siap Disebarkan', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' };
  }
  if (stage === 'GELAR_KASUS_LO_SENT') {
    return { label: 'Draf LO di Kepala LKBH', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' };
  }
  return { label: 'Terjadwal', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' };
}

function getLoTabBadge(stage) {
  if (stage === 'GELAR_KASUS_SELESAI') {
    return { label: 'Selesai & Disebarkan', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' };
  }
  if (stage === 'GELAR_KASUS_LO_SIGNED') {
    return { label: 'LO Bertanda Tangan · Siap Disebarkan', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' };
  }
  if (stage === 'GELAR_KASUS_LO_SENT') {
    return { label: 'Menunggu TTD & Unggah Kepala LKBH', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' };
  }
  return { label: 'Belum Ada Legal Opinion', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' };
}

function isPendingForLoTab(schedule, userRole) {
  if (!schedule) return false;
  if (userRole === 'KEPALA_LKBH') {
    return schedule.stage === 'GELAR_KASUS_LO_SENT' || schedule.stage === 'GELAR_KASUS_LO_SIGNED';
  }
  if (userRole === 'SEKRETARIS') return schedule.stage === 'GELAR_KASUS';
  return false;
}

export default function JadwalGelarKasusListClient({ schedules = [], allLkbhUsers = [], userRole }) {
  const prefersReducedMotion = useReducedMotion();
  const hasPendingLoForKepala =
    userRole === 'KEPALA_LKBH' &&
    schedules.some((s) => s.stage === 'GELAR_KASUS_LO_SENT' || s.stage === 'GELAR_KASUS_LO_SIGNED');

  const [activeTab, setActiveTab] = useState(hasPendingLoForKepala ? 'lo' : 'jadwal');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [userFilter, setUserFilter] = useState('ALL');
  const [onlyPending, setOnlyPending] = useState(false);
  // Default: semua grup pemohon TERTUTUP agar tampilan awal rapi
  const [openUsers, setOpenUsers] = useState({});
  const [selectedScheduleId, setSelectedScheduleId] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);
  const [previewSchedule, setPreviewSchedule] = useState(null);

  const canPrintPhysical = userRole === 'KEPALA_LKBH' || userRole === 'SEKRETARIS';
  const canManageLo = userRole === 'KEPALA_LKBH' || userRole === 'SEKRETARIS';

  const hasPendingLo = useMemo(
    () => canManageLo && schedules.some((s) => isPendingForLoTab(s, userRole)),
    [schedules, userRole, canManageLo]
  );

  const tabBaseSchedules = useMemo(() => {
    if (activeTab === 'lo' && !canManageLo) {
      return schedules.filter((s) => s.canViewDistributedLo && s.normalizedLoUrl);
    }
    return schedules;
  }, [schedules, activeTab, canManageLo]);

  const userOptions = useMemo(() => {
    const map = new Map();
    tabBaseSchedules.forEach((s) => {
      const key = s.clientName || 'Pemohon Umum';
      if (!map.has(key)) map.set(key, { key, name: key, count: 0 });
      map.get(key).count += 1;
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [tabBaseSchedules]);

  const pendingActionCount = useMemo(() => {
    if (activeTab === 'lo') {
      return canManageLo ? tabBaseSchedules.filter((s) => isPendingForLoTab(s, userRole)).length : 0;
    }
    return tabBaseSchedules.filter((s) => getStatusBadge(s.stage).label === 'Terjadwal').length;
  }, [tabBaseSchedules, activeTab, canManageLo, userRole]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tabBaseSchedules.filter((s) => {
      if (stageFilter !== 'ALL' && s.stage !== stageFilter) return false;
      const clientKey = s.clientName || 'Pemohon Umum';
      if (userFilter !== 'ALL' && clientKey !== userFilter) return false;
      if (onlyPending) {
        if (activeTab === 'lo') {
          if (!(canManageLo && isPendingForLoTab(s, userRole))) return false;
        } else if (getStatusBadge(s.stage).label !== 'Terjadwal') {
          return false;
        }
      }
      if (!q) return true;
      return (
        (s.caseCode || '').toLowerCase().includes(q) ||
        (s.caseTitle || '').toLowerCase().includes(q) ||
        (s.clientName || '').toLowerCase().includes(q) ||
        (s.location || '').toLowerCase().includes(q)
      );
    });
  }, [tabBaseSchedules, search, stageFilter, userFilter, onlyPending, activeTab, canManageLo, userRole]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((s) => {
      const key = s.clientName || 'Pemohon Umum';
      if (!map.has(key)) map.set(key, { key, name: key, items: [] });
      map.get(key).items.push(s);
    });
    return Array.from(map.values());
  }, [filtered]);

  const orderedSchedules = useMemo(() => grouped.flatMap((g) => g.items), [grouped]);

  const selectedSchedule = useMemo(
    () => (selectedScheduleId ? schedules.find((s) => s.id === selectedScheduleId) || null : null),
    [schedules, selectedScheduleId]
  );

  const selectedScheduleIndex = useMemo(
    () => (selectedScheduleId ? orderedSchedules.findIndex((s) => s.id === selectedScheduleId) : -1),
    [orderedSchedules, selectedScheduleId]
  );

  // Close drawer on Escape & lock scroll
  useEffect(() => {
    if (!selectedSchedule) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !previewSchedule) setSelectedScheduleId(null);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedSchedule, previewSchedule]);

  const isAutoExpand = search.trim().length > 0 || stageFilter !== 'ALL' || userFilter !== 'ALL' || onlyPending;
  const hasActiveFilters = search.trim().length > 0 || stageFilter !== 'ALL' || userFilter !== 'ALL' || onlyPending;

  const allExpanded =
    grouped.length > 0 && grouped.every((g) => isAutoExpand || Boolean(openUsers[g.key]));

  const toggleAllGroups = () => {
    if (allExpanded) {
      setOpenUsers({});
    } else {
      const next = {};
      grouped.forEach((g) => {
        next[g.key] = true;
      });
      setOpenUsers(next);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStageFilter('ALL');
    setUserFilter('ALL');
    setOnlyPending(false);
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSelectedScheduleId(null);
    setStageFilter('ALL');
    setOnlyPending(false);
  };

  const hasTerjadwal = useMemo(
    () => schedules.some((s) => getStatusBadge(s.stage).label === 'Terjadwal'),
    [schedules]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Sliding Pill Tabs (Forest Cream) */}
      <div className="cust-tabs-bar" style={{ marginBottom: 0 }} role="tablist" aria-label="Tab Gelar Kasus">
        {[
          { key: 'jadwal', label: 'Jadwal & Undangan', icon: CalendarDays, hasDot: hasTerjadwal },
          { key: 'lo', label: 'Legal Opinion (LO)', icon: FileText, hasDot: hasPendingLo },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => switchTab(tab.key)}
              className={`cust-tab-btn${isActive ? ' is-active' : ''}`}
            >
              {isActive && (
                <motion.span
                  layoutId="gelar-kasus-active-tab"
                  className="cust-tab-pill-bg"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                />
              )}
              <tab.icon size={15} />
              <span>{tab.label}</span>
              {tab.hasDot && (
                <span
                  aria-label="Ada dokumen perlu tindakan"
                  className="ui-btn-action-dot"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Card: Filter Toolbar + Per-Customer Collapsible Numbered Tables */}
      <section className="ui-card" style={{ padding: 20 }}>
        <div className="ui-filter-bar">
          <div className="ui-filter-search">
            <Search
              size={16}
              color="var(--muted)"
              style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pemohon, kode perkara, judul, atau lokasi..."
              aria-label="Cari jadwal gelar kasus"
            />
          </div>

          {(activeTab === 'jadwal' || canManageLo) && (
            <select
              aria-label="Filter status gelar kasus"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="ui-filter-select"
            >
              <option value="ALL">Semua Status ({tabBaseSchedules.length})</option>
              <option value="GELAR_KASUS">Terjadwal</option>
              <option value="GELAR_KASUS_LO_SENT">Draf LO di Kepala LKBH</option>
              <option value="GELAR_KASUS_LO_SIGNED">LO Bertanda Tangan · Siap Disebarkan</option>
              <option value="GELAR_KASUS_SELESAI">Selesai</option>
            </select>
          )}

          <select
            aria-label="Filter pemohon"
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="ui-filter-select"
          >
            <option value="ALL">Semua Pemohon ({userOptions.length})</option>
            {userOptions.map((u) => (
              <option key={u.key} value={u.key}>
                {u.name} ({u.count})
              </option>
            ))}
          </select>

          {(activeTab === 'jadwal' || canManageLo) && (
            <button
              type="button"
              onClick={() => setOnlyPending((prev) => !prev)}
              aria-pressed={onlyPending}
              className={`ui-filter-toggle${onlyPending ? ' is-active' : ''}`}
            >
              {pendingActionCount > 0 && <span className="portal-action-pill-dot" aria-hidden="true" />}
              {activeTab === 'jadwal' ? `Terjadwal Saja (${pendingActionCount})` : `Perlu Aksi Saja (${pendingActionCount})`}
            </button>
          )}

          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="ui-filter-toggle">
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </div>

        {grouped.length === 0 ? (
          <div className="ui-table-card" style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
            <FolderOpen size={28} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
            <div style={{ fontSize: 'var(--fs-base)', fontWeight: 500 }}>
              {activeTab === 'lo'
                ? 'Belum ada dokumen Legal Opinion yang tersedia untuk ditampilkan.'
                : 'Belum ada undangan Jadwal Gelar Kasus yang sesuai filter.'}
            </div>
            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="ui-filter-toggle" style={{ marginTop: 12 }}>
                <RotateCcw size={13} /> Tampilkan Semua Jadwal
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {grouped.map((group, groupIdx) => {
              const isOpen = isAutoExpand || Boolean(openUsers[group.key]);
              const isCollapsed = !isOpen;
              const pendingCount =
                activeTab === 'lo' && canManageLo
                  ? group.items.filter((s) => isPendingForLoTab(s, userRole)).length
                  : 0;

              const initials = group.name
                .split(' ')
                .filter(Boolean)
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return (
                <div key={group.key} className="ui-customer-group">
                  <button
                    type="button"
                    onClick={() => setOpenUsers((p) => ({ ...p, [group.key]: !p[group.key] }))}
                    aria-expanded={isOpen}
                    className={`ui-customer-group-head${isCollapsed ? ' is-collapsed' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <span className="ui-customer-group-chevron" aria-hidden="true">
                        <ChevronDown size={16} strokeWidth={2.2} />
                      </span>
                      <span className="ui-customer-group-avatar">
                        {initials || <User size={16} />}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
                        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-brand)', fontVariantNumeric: 'tabular-nums' }}>
                          #{groupIdx + 1}
                        </span>
                        <span style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                          {group.name}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flexShrink: 0 }}>
                      {pendingCount > 0 && (
                        <span className="portal-action-pill">
                          <span className="portal-action-pill-dot" aria-hidden="true" />
                          {pendingCount} Perlu Aksi
                        </span>
                      )}
                      {activeTab === 'jadwal' && pendingCount === 0 && (() => {
                        const terjadwalCount = group.items.filter((s) => getStatusBadge(s.stage).label === 'Terjadwal').length;
                        return terjadwalCount > 0 ? (
                          <span className="portal-action-pill">
                            <span className="portal-action-pill-dot" aria-hidden="true" />
                            {terjadwalCount} Terjadwal
                          </span>
                        ) : null;
                      })()}
                      <span className={`portal-count-pill${isOpen ? ' is-open' : ''}`}>
                        {group.items.length} Agenda
                      </span>
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key={`gelar-group-${group.key}`}
                        initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        style={{ overflow: 'hidden' }}
                      >
                        <div className="ui-table-wrap">
                          <table className="ui-table">
                            <thead>
                              <tr>
                                <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                                <th style={{ minWidth: 280 }}>Kode &amp; Perkara</th>
                                <th style={{ minWidth: 210 }}>Jadwal &amp; Lokasi</th>
                                <th style={{ minWidth: 180 }}>Status</th>
                                <th style={{ textAlign: 'center', width: 132 }}>Aksi</th>
                              </tr>
                            </thead>
                            <tbody>
                              {group.items.map((s, idx) => {
                                const badge =
                                  activeTab === 'lo' ? getLoTabBadge(s.stage) : getStatusBadge(s.stage);
                                const rowNeedsAction =
                                  activeTab === 'lo'
                                    ? canManageLo && isPendingForLoTab(s, userRole)
                                    : badge.label === 'Terjadwal';

                                const isRowSelected = selectedScheduleId ? selectedScheduleId === s.id : markedRowId === s.id;
                                return (
                                  <tr key={s.id} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === s.id ? null : s.id))}>
                                    <td className="ui-table-num">{idx + 1}</td>

                                    <td style={{ maxWidth: 420 }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 5 }}>
                                        <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>
                                          {s.caseCode}
                                        </span>
                                        {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                                      </div>
                                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', lineHeight: 1.45 }}>
                                        {s.caseTitle}
                                      </div>
                                    </td>

                                    <td>
                                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>
                                        {s.dayDateStr}
                                      </div>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 3 }}>
                                        <Clock size={12} /> {s.timeStr} WIB
                                      </div>
                                      {s.location && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                                          <MapPin size={12} style={{ flexShrink: 0 }} />
                                          <span>{s.location}</span>
                                        </div>
                                      )}
                                    </td>

                                    <td>
                                      <span
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 6,
                                          fontSize: 'var(--fs-xs)',
                                          fontWeight: 600,
                                          padding: '4px 10px',
                                          borderRadius: 6,
                                          background: badge.bg,
                                          color: badge.color,
                                          border: `1px solid ${badge.border}`,
                                          lineHeight: 1.35,
                                          whiteSpace: 'nowrap',
                                        }}
                                      >
                                        {badge.label === 'Terjadwal' && (
                                          <span className="portal-action-pill-dot" aria-hidden="true" />
                                        )}
                                        {badge.label}
                                      </span>
                                    </td>

                                    <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                      <button
                                        type="button"
                                        onClick={() => setSelectedScheduleId(s.id)}
                                        className="ui-table-detail-btn"
                                        title={rowNeedsAction ? 'Perlu Aksi' : 'Lihat Detail'}
                                      >
                                        <Eye size={14} strokeWidth={1.85} /> Detail
                                        {rowNeedsAction && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Slide-Over Detail Drawer (createPortal onto document.body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedSchedule && (
              <motion.div
                key="gelar-drawer-backdrop"
                className="ui-case-drawer-backdrop"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setSelectedScheduleId(null);
                }}
                role="dialog"
                aria-modal="true"
                aria-label={`Detail Gelar Kasus ${selectedSchedule.caseCode}`}
              >
                <DrawerQuickNav
                  items={orderedSchedules}
                  currentIndex={selectedScheduleIndex}
                  onSelectIndex={(idx) => {
                    const next = orderedSchedules[idx];
                    if (next) setSelectedScheduleId(next.id);
                  }}
                  getItemLabel={(item) => `${item.clientName || 'Pemohon'} · ${item.caseCode || ''}`}
                  disabled={Boolean(previewSchedule)}
                />
                <motion.aside
                  key="gelar-drawer-panel"
                  className="ui-case-drawer"
                  initial={prefersReducedMotion ? false : { x: '100%' }}
                  animate={{ x: 0 }}
                  exit={prefersReducedMotion ? undefined : { x: '100%' }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Forest Cream Header */}
                  <div className="ui-case-drawer-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            fontVariantNumeric: 'tabular-nums',
                            padding: '3px 10px',
                            borderRadius: 6,
                            background: 'rgba(216,194,138,0.2)',
                            border: '1px solid rgba(216,194,138,0.48)',
                            color: 'var(--txt-on-dark)',
                          }}
                        >
                          {selectedSchedule.caseCode}
                        </span>
                        {(() => {
                          const badge =
                            activeTab === 'lo'
                              ? getLoTabBadge(selectedSchedule.stage)
                              : getStatusBadge(selectedSchedule.stage);
                          return (
                            <span
                              style={{
                                fontSize: 'var(--fs-xs)',
                                fontWeight: 600,
                                padding: '3px 10px',
                                borderRadius: 6,
                                background: badge.bg,
                                color: badge.color,
                                border: `1px solid ${badge.border}`,
                              }}
                            >
                              {badge.label}
                            </span>
                          );
                        })()}
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedScheduleId(null)}
                        className="ui-case-drawer-close"
                        aria-label="Tutup panel detail"
                        title="Tutup (Esc)"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <div>
                      <h2 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--txt-on-dark)', lineHeight: 1.35 }}>
                        {selectedSchedule.caseTitle}
                      </h2>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 4 }}>
                        Pemohon: <strong style={{ color: 'var(--txt-on-dark)', fontWeight: 500 }}>{selectedSchedule.clientName}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Drawer Body */}
                  <div className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {activeTab === 'jadwal' ? (
                      <>
                        {/* Baris Atas: Label + Tombol Lihat Surat Undangan di Kanan Atas */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                            Informasi Pelaksanaan Rapat
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewSchedule(selectedSchedule)}
                            className="cust-primary-cta"
                            style={{ height: 38, padding: '0 14px', fontSize: 'var(--fs-sm)', cursor: 'pointer' }}
                          >
                            <Eye size={15} /> {canPrintPhysical ? 'Preview & Cetak Surat Undangan' : 'Lihat Surat Undangan'}
                          </button>
                        </div>

                        {/* 1. Kartu Sorotan Utama: Waktu, Lokasi & Dresscode (2x2) */}
                        <div
                          style={{
                            background: 'var(--paper)',
                            border: '1.5px solid var(--card-border)',
                            borderLeft: '4px solid var(--forest-deep)',
                            borderRadius: 12,
                            padding: '16px 18px',
                            boxShadow: 'var(--card-shadow)',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                            gap: 16,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <span className="cust-kpi-icon" style={{ width: 34, height: 34 }}>
                              <CalendarDays size={16} />
                            </span>
                            <div>
                              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)' }}>Hari &amp; Tanggal</div>
                              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2, lineHeight: 1.3 }}>
                                {selectedSchedule.dayDateStr}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <span className="cust-kpi-icon" style={{ width: 34, height: 34 }}>
                              <Clock size={16} />
                            </span>
                            <div>
                              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)' }}>Waktu Pelaksanaan</div>
                              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                                {selectedSchedule.timeStr} WIB
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <span className="cust-kpi-icon" style={{ width: 34, height: 34 }}>
                              <MapPin size={16} />
                            </span>
                            <div>
                              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)' }}>Lokasi / Ruang Rapat</div>
                              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2, lineHeight: 1.35 }}>
                                {selectedSchedule.location || '-'}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <span className="cust-kpi-icon" style={{ width: 34, height: 34 }}>
                              <Shirt size={16} />
                            </span>
                            <div>
                              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)' }}>Dresscode</div>
                              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 2, lineHeight: 1.35 }}>
                                {selectedSchedule.dresscode || 'Pakaian yang berlaku pada hari tersebut'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 2. Agenda Rapat */}
                        <div
                          style={{
                            background: 'var(--paper)',
                            border: '1.5px solid var(--card-border)',
                            borderRadius: 12,
                            padding: '14px 18px',
                            boxShadow: 'var(--card-shadow)',
                          }}
                        >
                          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)', marginBottom: 4 }}>
                            Agenda Rapat
                          </div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 500, color: 'var(--txt-primary)', lineHeight: 1.65 }}>
                            {selectedSchedule.notes || '-'}
                          </div>
                        </div>

                        {/* 3. Grid Ringkas Info Administrasi (2 Kolom) */}
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                            gap: 10,
                          }}
                        >
                          {[
                            { label: 'No. Surat Undangan', val: selectedSchedule.invitationNumber || '-', icon: FileBadge2 },
                            { label: 'Nomor BAGK', val: selectedSchedule.bagkNumber || '-', icon: FileText },
                          ].map((meta) => {
                            const Icon = meta.icon;
                            return (
                              <div
                                key={meta.label}
                                style={{
                                  padding: '11px 14px',
                                  borderRadius: 10,
                                  background: 'var(--paper)',
                                  border: '1px solid var(--card-border)',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--txt-muted)' }}>
                                  <Icon size={12} /> {meta.label}
                                </div>
                                <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)', marginTop: 4, lineHeight: 1.4, wordBreak: 'break-word' }}>
                                  {meta.val}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* 4. Catatan Kehadiran */}
                        <div
                          style={{
                            padding: '11px 14px',
                            borderRadius: 10,
                            background: 'var(--status-warning-bg)',
                            border: '1px solid var(--status-warning-border)',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            color: 'var(--txt-warning)',
                            lineHeight: 1.5,
                          }}
                        >
                          Catatan Kehadiran: {ATTENDANCE_NOTE}
                        </div>

                        {userRole === 'KEPALA_LKBH' && (
                          <JadwalGelarKasusActions
                            hearingId={selectedSchedule.id}
                            stage={selectedSchedule.stage}
                            role={userRole}
                            loFileName={selectedSchedule.loFileName}
                            loFileUrl={selectedSchedule.loFileUrl}
                            invitedOfficials={selectedSchedule.invitedOfficials}
                            mode="jadwal"
                          />
                        )}
                      </>
                    ) : (
                      <>
                        {selectedSchedule.canViewDistributedLo && selectedSchedule.normalizedLoUrl && (
                          <div className="ui-task-card">
                            <div className="ui-task-card-head">
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, width: '100%' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                                  <div className="ui-task-icon-box">
                                    <FileText size={15} />
                                  </div>
                                  <div style={{ minWidth: 0 }}>
                                    <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                                      Legal Opinion Resmi
                                    </div>
                                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {selectedSchedule.loFileName}
                                    </div>
                                  </div>
                                </div>
                                <FileActionButtons
                                  fileUrl={selectedSchedule.normalizedLoUrl}
                                  fileName={selectedSchedule.loFileName || 'Legal_Opinion.pdf'}
                                  previewLabel="Preview Layar Penuh"
                                  downloadLabel="Unduh PDF"
                                />
                              </div>
                            </div>
                            <div className="ui-task-card-body">
                              <SafePdfIframe
                                src={selectedSchedule.normalizedLoUrl}
                                title={`Preview ${selectedSchedule.loFileName}`}
                                style={{ width: '100%', height: 420, border: '1px solid var(--border-subtle)', borderRadius: 9 }}
                              />
                            </div>
                          </div>
                        )}

                        {canManageLo && (
                          <JadwalGelarKasusActions
                            hearingId={selectedSchedule.id}
                            stage={selectedSchedule.stage}
                            role={userRole}
                            loFileName={selectedSchedule.loFileName}
                            loFileUrl={selectedSchedule.loFileUrl}
                            invitedOfficials={selectedSchedule.invitedOfficials}
                            allLkbhUsers={allLkbhUsers}
                            mode="lo"
                          />
                        )}
                      </>
                    )}
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <SuratUndanganPreviewModal
        open={Boolean(previewSchedule)}
        onClose={() => setPreviewSchedule(null)}
        canPrintPhysical={canPrintPhysical}
        defaultMode="daring"
        data={
          previewSchedule
            ? {
                invitationNumber: previewSchedule.invitationNumber,
                bagkNumber: previewSchedule.bagkNumber,
                caseCode: previewSchedule.caseCode,
                caseTitle: previewSchedule.caseTitle,
                clientName: previewSchedule.clientName,
                dayDateStr: previewSchedule.dayDateStr,
                timeStr: previewSchedule.timeStr,
                location: previewSchedule.location,
                dresscode: previewSchedule.dresscode,
                agenda: previewSchedule.notes,
                officials: (previewSchedule.invitedOfficials || []).map((o) => ({
                  id: o.id,
                  name: o.name,
                })),
              }
            : null
        }
      />
    </div>
  );
}
