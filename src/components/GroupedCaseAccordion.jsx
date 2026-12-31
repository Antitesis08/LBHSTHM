'use client';

import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Search,
  FolderOpen,
  ArrowRight,
  Eye,
  X,
  RotateCcw,
  User,
  Briefcase,
  Calendar,
  FileText,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import DrawerQuickNav from './DrawerQuickNav';

const STATUS_META = {
  DIAJUKAN: { label: 'Diajukan', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' },
  MENUNGGU_DOKUMEN: { label: 'Perlu Revisi Berkas', bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' },
  DIVERIFIKASI: { label: 'Diverifikasi', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' },
  DITUGASKAN: { label: 'Ditugaskan', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' },
  PROSES: { label: 'Sedang Diproses', bg: 'var(--status-info-bg)', color: 'var(--txt-info)', border: 'var(--status-info-border)' },
  MENUNGGU_VERIFIKASI_SEKRETARIS: { label: 'Verifikasi Akhir', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' },
  SELESAI: { label: 'Selesai', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' },
  DITOLAK: { label: 'Ditolak', bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' },
};

function getStatusBadge(status) {
  return STATUS_META[status] || { label: status || '-', bg: 'var(--bg-subtle)', color: 'var(--txt-secondary)', border: 'var(--border-strong)' };
}

function getUserName(item) {
  return item.clientName || item.client?.name || 'Pemohon Umum';
}

function getUserEmail(item) {
  return item.clientEmail || item.client?.email || '';
}

function getConsultantName(item) {
  return item.consultantName || item.consultant?.user?.name || 'Belum ditugaskan';
}

function formatDate(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(d);
}

function isCasePending(item, pendingMode) {
  if (!item) return false;
  if (pendingMode === 'NONE') return false;
  if (pendingMode === 'DOSSIER') {
    const rep = item.lppmReport || item.clinicLppmReport;
    const readyLppm =
      Boolean(rep) && !['PERLU_PERBAIKAN', 'REVISION_REQUIRED'].includes(rep.syncStatus || '');
    return (
      ['MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'].includes(item.status) &&
      !item.isArchived &&
      readyLppm
    );
  }
  if (pendingMode === 'VERIFIKASI') {
    return item.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS';
  }
  if (pendingMode === 'SEKRETARIS') {
    if (item.status === 'DIAJUKAN') return true;
    const rep = item.lppmReport || item.clinicLppmReport;
    const readyLppm =
      Boolean(rep) && !['PERLU_PERBAIKAN', 'REVISION_REQUIRED'].includes(rep.syncStatus || '');
    return (
      ['MENUNGGU_VERIFIKASI_SEKRETARIS', 'SELESAI'].includes(item.status) &&
      !item.isArchived &&
      readyLppm
    );
  }
  if (pendingMode === 'ADMIN_ASSIGN') {
    const hasConsultant = Boolean(
      item.consultantId ||
        item.consultant ||
        (Array.isArray(item.caseAdvocates) && item.caseAdvocates.length > 0) ||
        (item.consultantName && item.consultantName !== 'Belum ditugaskan')
    );
    return ['DIAJUKAN', 'DIVERIFIKASI'].includes(item.status) && !hasConsultant;
  }
  if (pendingMode === 'BENDAHARA') {
    return ['DITUGASKAN', 'PROSES'].includes(item.status) && (!item.expenses || item.expenses.length === 0);
  }
  if (pendingMode === 'CUSTOMER') {
    return item.status === 'MENUNGGU_DOKUMEN';
  }
  if (pendingMode === 'CONSULTANT') {
    return ['DITUGASKAN', 'PROSES'].includes(item.status);
  }
  if (pendingMode === 'PARALEGAL') {
    return ['DITUGASKAN', 'PROSES', 'MENUNGGU_DOKUMEN'].includes(item.status);
  }
  if (pendingMode === 'PENGAWAS') {
    return (
      item.status !== 'DITOLAK' &&
      (!item.registrationNumber || !item.bagkNumber || (item.status === 'SELESAI' && !item.isArchived))
    );
  }
  return !['SELESAI', 'DITOLAK'].includes(item.status);
}

export default function GroupedCaseAccordion({
  cases = [],
  groupByUser = true,
  enableFilters = true,
  initialStatus = 'ALL',
  pendingMode = 'DEFAULT',
  emptyMessage = 'Belum ada data perkara.',
  renderRightSummary,
  renderDetail,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [search, setSearch] = useState('');
  const [userFilter, setUserFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState(initialStatus || 'ALL');
  const [onlyPending, setOnlyPending] = useState(false);
  // Default: semua grup customer TERTUTUP agar tampilan awal rapi (simpan yang dibuka)
  const [openUsers, setOpenUsers] = useState({});
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);

  const pendingTotal = useMemo(
    () => cases.filter((c) => isCasePending(c, pendingMode)).length,
    [cases, pendingMode]
  );

  const userOptions = useMemo(() => {
    const map = new Map();
    cases.forEach((c) => {
      const name = getUserName(c);
      const email = getUserEmail(c);
      const key = email ? `${name}__${email}` : name;
      if (!map.has(key)) map.set(key, { key, name, email, count: 0 });
      map.get(key).count += 1;
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [cases]);

  const statusOptions = useMemo(() => {
    const set = new Set();
    cases.forEach((c) => {
      if (c.status) set.add(c.status);
    });
    return Array.from(set);
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (onlyPending && !isCasePending(c, pendingMode)) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (userFilter !== 'ALL') {
        const name = getUserName(c);
        const email = getUserEmail(c);
        const key = email ? `${name}__${email}` : name;
        if (key !== userFilter) return false;
      }
      if (!q) return true;
      return (
        (c.code || '').toLowerCase().includes(q) ||
        (c.title || '').toLowerCase().includes(q) ||
        getUserName(c).toLowerCase().includes(q) ||
        getUserEmail(c).toLowerCase().includes(q) ||
        getConsultantName(c).toLowerCase().includes(q)
      );
    });
  }, [cases, search, userFilter, statusFilter, onlyPending, pendingMode]);

  const groupedUsers = useMemo(() => {
    const map = new Map();
    filteredCases.forEach((c) => {
      const name = getUserName(c);
      const email = getUserEmail(c);
      const key = email ? `${name}__${email}` : name;
      if (!map.has(key)) map.set(key, { key, name, email, items: [] });
      map.get(key).items.push(c);
    });
    return Array.from(map.values());
  }, [filteredCases]);

  const orderedCases = useMemo(
    () => (groupByUser ? groupedUsers.flatMap((g) => g.items) : filteredCases),
    [groupByUser, groupedUsers, filteredCases]
  );

  const selectedCase = useMemo(
    () => (selectedCaseId ? cases.find((c) => c.id === selectedCaseId) || null : null),
    [cases, selectedCaseId]
  );

  const selectedCaseIndex = useMemo(
    () => (selectedCaseId ? orderedCases.findIndex((c) => c.id === selectedCaseId) : -1),
    [orderedCases, selectedCaseId]
  );

  // Close drawer on Escape key & lock body scroll while open
  useEffect(() => {
    if (!selectedCase) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedCaseId(null);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedCase]);

  const hasActiveFilters =
    search.trim().length > 0 || userFilter !== 'ALL' || statusFilter !== 'ALL' || onlyPending;

  const resetFilters = () => {
    setSearch('');
    setUserFilter('ALL');
    setStatusFilter('ALL');
    setOnlyPending(false);
  };

  const isAutoExpand =
    search.trim().length > 0 || userFilter !== 'ALL' || statusFilter !== 'ALL' || onlyPending;

  const toggleGroup = (key) => {
    setOpenUsers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allExpanded =
    groupedUsers.length > 0 && groupedUsers.every((g) => isAutoExpand || Boolean(openUsers[g.key]));

  const toggleAllGroups = () => {
    if (allExpanded) {
      setOpenUsers({});
    } else {
      const next = {};
      groupedUsers.forEach((g) => {
        next[g.key] = true;
      });
      setOpenUsers(next);
    }
  };

  const renderCasesTable = (items) => (
    <>
      <div className="ui-table-wrap ui-desktop-table-wrap">
        <table className="ui-table">
          <thead>
            <tr>
              <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
              <th style={{ minWidth: 300 }}>Kode &amp; Perkara</th>
              <th style={{ minWidth: 185 }}>Petugas</th>
              <th style={{ minWidth: 165 }}>Status</th>
              <th style={{ textAlign: 'center', width: 132 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const badge = getStatusBadge(item.status);
              const needsAction = isCasePending(item, pendingMode);
              const rightSummary = renderRightSummary ? renderRightSummary(item) : null;

              const isRowSelected = selectedCaseId ? selectedCaseId === item.id : markedRowId === item.id;
              return (
                <tr key={item.id} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === item.id ? null : item.id))}>
                  <td className="ui-table-num">{idx + 1}</td>

                  <td style={{ maxWidth: 460 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 5 }}>
                      <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>
                        {item.code}
                      </span>
                      {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                      {item.createdAt && (
                        <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums' }}>
                          {formatDate(item.createdAt)}
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', lineHeight: 1.45 }}>
                      {item.title}
                    </div>
                  </td>

                  <td>
                    {(() => {
                      const consultantLabel = getConsultantName(item);
                      const isAssigned = consultantLabel !== 'Belum ditugaskan';
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                              padding: '4px 10px',
                              borderRadius: 6,
                              background: isAssigned ? 'var(--status-success-bg)' : 'var(--status-warning-bg)',
                              color: isAssigned ? 'var(--txt-success)' : 'var(--txt-warning)',
                              border: `1px solid ${isAssigned ? 'var(--status-success-border)' : 'var(--status-warning-border)'}`,
                              lineHeight: 1.35,
                            }}
                          >
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: '50%',
                                background: isAssigned ? 'var(--status-success-solid)' : '#D97706',
                                flexShrink: 0,
                              }}
                            />
                            {consultantLabel}
                          </span>
                          {item.sprinNumber && (
                            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums' }}>
                              {item.sprinNumber}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </td>

                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 5 }}>
                      <span
                        style={{
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 600,
                          padding: '4px 10px',
                          borderRadius: 6,
                          background: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {badge.label}
                      </span>
                      {rightSummary && (
                        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums' }}>
                          {rightSummary}
                        </span>
                      )}
                    </div>
                  </td>

                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedCaseId(item.id)}
                      className="ui-table-detail-btn"
                      title={needsAction ? 'Perlu Aksi' : 'Lihat Detail'}
                    >
                      <Eye size={14} strokeWidth={1.85} /> Detail
                      {needsAction && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List (<= 640px) — Zero Horizontal Scroll */}
      <div className="ui-mobile-card-list">
        {items.map((item, idx) => {
          const badge = getStatusBadge(item.status);
          const needsAction = isCasePending(item, pendingMode);
          const rightSummary = renderRightSummary ? renderRightSummary(item) : null;
          const consultantLabel = getConsultantName(item);
          const isAssigned = consultantLabel !== 'Belum ditugaskan';
          const isRowSelected = selectedCaseId ? selectedCaseId === item.id : markedRowId === item.id;

          return (
            <div
              key={`mob-${item.id}`}
              className={`ui-mobile-case-card${isRowSelected ? ' is-selected' : ''}`}
              onClick={() => setMarkedRowId((prev) => (prev === item.id ? null : item.id))}
            >
              <div className="ui-mobile-case-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 0 }}>
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-brand)', fontVariantNumeric: 'tabular-nums' }}>
                    #{idx + 1}
                  </span>
                  <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>
                    {item.code}
                  </span>
                  {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                </div>
                <span
                  style={{
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: 6,
                    background: badge.bg,
                    color: badge.color,
                    border: `1px solid ${badge.border}`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {badge.label}
                </span>
              </div>

              <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', lineHeight: 1.45 }}>
                {item.title}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: 6,
                    background: isAssigned ? 'var(--status-success-bg)' : 'var(--status-warning-bg)',
                    color: isAssigned ? 'var(--txt-success)' : 'var(--txt-warning)',
                    border: `1px solid ${isAssigned ? 'var(--status-success-border)' : 'var(--status-warning-border)'}`,
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: isAssigned ? 'var(--status-success-solid)' : '#D97706',
                      flexShrink: 0,
                    }}
                  />
                  {consultantLabel}
                </span>
                {item.createdAt && (
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums' }}>
                    {formatDate(item.createdAt)}
                  </span>
                )}
                {item.sprinNumber && (
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontVariantNumeric: 'tabular-nums' }}>
                    {item.sprinNumber}
                  </span>
                )}
                {rightSummary && (
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums' }}>
                    {rightSummary}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedCaseId(item.id);
                }}
                className="ui-table-detail-btn ui-mobile-full-cta"
                title={needsAction ? 'Perlu Aksi' : 'Lihat Detail'}
              >
                <Eye size={15} strokeWidth={1.85} /> Lihat Detail
                {needsAction && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );

  return (
    <div>
      {/* 1-Row Compact Operational Filter Toolbar */}
      {enableFilters && (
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
              placeholder={groupByUser ? 'Cari kode, judul, pemohon, atau petugas...' : 'Cari kode atau judul perkara...'}
              aria-label="Cari perkara"
            />
          </div>

          {statusOptions.length > 1 && (
            <select
              aria-label="Filter status perkara"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="ui-filter-select"
            >
              <option value="ALL">Semua Status ({cases.length})</option>
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {getStatusBadge(st).label}
                </option>
              ))}
            </select>
          )}

          {groupByUser && userOptions.length > 0 && (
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
          )}

          {pendingMode !== 'NONE' && (
            <button
              type="button"
              onClick={() => setOnlyPending((prev) => !prev)}
              aria-pressed={onlyPending}
              className={`ui-filter-toggle${onlyPending ? ' is-active' : ''}`}
            >
              {pendingTotal > 0 && <span className="portal-action-pill-dot" aria-hidden="true" />}
              Perlu Aksi Saja ({pendingTotal})
            </button>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ui-filter-toggle"
              title="Reset semua filter"
            >
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </div>
      )}

      {/* Empty State */}
      {filteredCases.length === 0 ? (
        <div className="ui-table-card" style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
          <FolderOpen size={28} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 500 }}>
            {hasActiveFilters ? 'Tidak ada perkara yang cocok dengan filter.' : emptyMessage}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ui-filter-toggle"
              style={{ marginTop: 12 }}
            >
              <RotateCcw size={13} /> Tampilkan Semua Perkara
            </button>
          )}
        </div>
      ) : !groupByUser ? (
        <div className="ui-table-card">{renderCasesTable(filteredCases)}</div>
      ) : (
        /* Per-Customer Separated Tables with Collapsible Dropdown Header (Collapsed by Default) */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {groupedUsers.map((group, groupIdx) => {
            const isOpen = isAutoExpand || Boolean(openUsers[group.key]);
            const isCollapsed = !isOpen;
            const pendingCount = group.items.filter((item) => isCasePending(item, pendingMode)).length;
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
                  onClick={() => toggleGroup(group.key)}
                  aria-expanded={!isCollapsed}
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
                    {pendingCount > 0 && pendingMode !== 'NONE' && (
                      <span className="portal-action-pill">
                        <span className="portal-action-pill-dot" aria-hidden="true" />
                        {pendingCount} Perlu Aksi
                      </span>
                    )}
                    <span className={`portal-count-pill${!isCollapsed ? ' is-open' : ''}`}>
                      {group.items.length} Perkara
                    </span>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {!isCollapsed && (
                    <motion.div
                      key={`group-table-${group.key}`}
                      initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      style={{ overflow: 'hidden' }}
                    >
                      {renderCasesTable(group.items)}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      {/* Slide-Over Detail Drawer rendered via Portal onto document.body */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedCase && (
              <motion.div
                key="case-drawer-backdrop"
                className="ui-case-drawer-backdrop"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setSelectedCaseId(null);
                }}
                role="dialog"
                aria-modal="true"
                aria-label={`Detail perkara ${selectedCase.code}`}
              >
                <DrawerQuickNav
                  items={orderedCases}
                  currentIndex={selectedCaseIndex}
                  onSelectIndex={(idx) => {
                    const next = orderedCases[idx];
                    if (next) setSelectedCaseId(next.id);
                  }}
                  getItemLabel={(item) => `${getUserName(item)} · ${item.code || ''}`}
                />
                <motion.aside
                  key="case-drawer-panel"
                  className="ui-case-drawer"
                  initial={prefersReducedMotion ? false : { x: '100%' }}
                  animate={{ x: 0 }}
                  exit={prefersReducedMotion ? undefined : { x: '100%' }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Forest Cream Drawer Header */}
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
                          {selectedCase.code}
                        </span>
                        {(() => {
                          const badge = getStatusBadge(selectedCase.status);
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
                        onClick={() => setSelectedCaseId(null)}
                        className="ui-case-drawer-close"
                        aria-label="Tutup panel detail"
                        title="Tutup (Esc)"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <div>
                      <h3 style={{ margin: 0, fontFamily: 'Poppins, sans-serif', fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--txt-on-dark)', lineHeight: 1.35 }}>
                        {selectedCase.title}
                      </h3>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 4 }}>
                        Pemohon: <strong style={{ color: 'var(--txt-on-dark)', fontWeight: 600 }}>{getUserName(selectedCase)}</strong>
                        {getUserEmail(selectedCase) ? ` · ${getUserEmail(selectedCase)}` : ''}
                      </div>
                    </div>
                  </div>

                  {/* Mobile Case Quick-Nav Bar (<= 640px) */}
                  {orderedCases.length > 1 && selectedCaseIndex >= 0 && (
                    <div className="ui-drawer-mobile-quicknav">
                      <button
                        type="button"
                        disabled={selectedCaseIndex <= 0}
                        onClick={() => {
                          const prev = orderedCases[selectedCaseIndex - 1];
                          if (prev) setSelectedCaseId(prev.id);
                        }}
                        className="ui-drawer-mobile-nav-btn"
                      >
                        <ChevronLeft size={16} /> Sebelumnya
                      </button>
                      <span className="ui-drawer-mobile-nav-count">
                        {selectedCaseIndex + 1} / {orderedCases.length}
                      </span>
                      <button
                        type="button"
                        disabled={selectedCaseIndex >= orderedCases.length - 1}
                        onClick={() => {
                          const next = orderedCases[selectedCaseIndex + 1];
                          if (next) setSelectedCaseId(next.id);
                        }}
                        className="ui-drawer-mobile-nav-btn"
                      >
                        Berikutnya <ChevronRight size={16} />
                      </button>
                    </div>
                  )}

                  {/* Drawer Body */}
                  <div className="ui-case-drawer-body">
                    {renderDetail ? (
                      renderDetail(selectedCase)
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {/* Top Action Bar (Primary Action right-aligned at top of Drawer) */}
                        {selectedCase.actionHref && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                            <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                              Ringkasan &amp; Informasi Perkara
                            </span>
                            <Link
                              href={selectedCase.actionHref}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 7,
                                padding: '8px 15px',
                                borderRadius: 8,
                                background: 'var(--brand-primary)',
                                color: 'var(--txt-on-dark)',
                                border: '1px solid var(--brand-primary)',
                                fontSize: 'var(--fs-sm)',
                                fontWeight: 600,
                                textDecoration: 'none',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {selectedCase.actionLabel || 'Buka Halaman Detail Perkara'} <ArrowRight size={15} />
                            </Link>
                          </div>
                        )}

                        {/* Unified 2x2 Highlight Metadata Card */}
                        {(() => {
                          const consultantLabel = getConsultantName(selectedCase);
                          const isAssigned = consultantLabel !== 'Belum ditugaskan';
                          const hasAdminMeta = Boolean(
                            selectedCase.registrationNumber ||
                              selectedCase.bagkNumber ||
                              selectedCase.dossierNumber ||
                              selectedCase.dossierCode ||
                              selectedCase.documentsCount != null ||
                              selectedCase.documents?.length != null
                          );

                          return (
                            <div
                              className="ui-card"
                              style={{
                                padding: '16px 18px',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                gap: 16,
                              }}
                            >
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                                  <User size={13} /> Pemohon (Klien)
                                </div>
                                <div style={{ fontWeight: 700, color: 'var(--txt-primary)', marginTop: 5, fontSize: 'var(--fs-base)' }}>
                                  {getUserName(selectedCase)}
                                </div>
                                {getUserEmail(selectedCase) && (
                                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                                    {getUserEmail(selectedCase)}
                                  </div>
                                )}
                              </div>

                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                                  <Briefcase size={13} /> Petugas Penanggung Jawab
                                </div>
                                <div style={{ marginTop: 6 }}>
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 6,
                                      fontSize: 'var(--fs-xs)',
                                      fontWeight: 600,
                                      padding: '4px 10px',
                                      borderRadius: 6,
                                      background: isAssigned ? 'var(--status-success-bg)' : 'var(--status-warning-bg)',
                                      color: isAssigned ? 'var(--txt-success)' : 'var(--txt-warning)',
                                      border: `1px solid ${isAssigned ? 'var(--status-success-border)' : 'var(--status-warning-border)'}`,
                                      lineHeight: 1.35,
                                    }}
                                  >
                                    <span
                                      style={{
                                        width: 6,
                                        height: 6,
                                        borderRadius: '50%',
                                        background: isAssigned ? 'var(--status-success-solid)' : '#D97706',
                                        flexShrink: 0,
                                      }}
                                    />
                                    {consultantLabel}
                                  </span>
                                </div>
                                {selectedCase.sprinNumber && (
                                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 4, fontWeight: 500 }}>
                                    SPRIN: <strong style={{ color: 'var(--txt-primary)' }}>{selectedCase.sprinNumber}</strong>
                                  </div>
                                )}
                              </div>

                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                                  <Calendar size={13} /> Tanggal Masuk
                                </div>
                                <div style={{ fontWeight: 700, color: 'var(--txt-primary)', marginTop: 5, fontSize: 'var(--fs-base)', fontVariantNumeric: 'tabular-nums' }}>
                                  {formatDate(selectedCase.createdAt)}
                                </div>
                              </div>

                              {hasAdminMeta && (
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                                    <FileText size={13} /> Administrasi &amp; Berkas
                                  </div>
                                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)', marginTop: 5, lineHeight: 1.55 }}>
                                    {(selectedCase.documentsCount ?? selectedCase.documents?.length) != null && (
                                      <div style={{ fontWeight: 700 }}>
                                        {selectedCase.documentsCount ?? selectedCase.documents?.length} Berkas Terlampir
                                      </div>
                                    )}
                                    {selectedCase.registrationNumber && (
                                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)' }}>
                                        No. Reg: <strong>{selectedCase.registrationNumber}</strong>
                                      </div>
                                    )}
                                    {selectedCase.bagkNumber && (
                                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)' }}>
                                        BAGK: <strong>{selectedCase.bagkNumber}</strong>
                                      </div>
                                    )}
                                    {selectedCase.isArchived && (
                                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-success)', fontWeight: 600 }}>
                                        Dossier: {selectedCase.dossierNumber || selectedCase.dossierCode || 'Terarsip'}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Case Description */}
                        {selectedCase.description && (
                          <div className="ui-card" style={{ padding: '14px 16px' }}>
                            <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', marginBottom: 6 }}>
                              Uraian Pokok Perkara
                            </div>
                            <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.68, whiteSpace: 'pre-wrap' }}>
                              {selectedCase.description}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
