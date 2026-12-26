'use client';

import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  CalendarDays,
  Clock,
  MapPin,
  Mail,
  Send,
  Users,
  CheckSquare,
  Square,
  Eye,
  Search,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  X,
  FolderOpen,
  CheckCircle2,
} from 'lucide-react';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import SuratUndanganPreviewModal, { DRESSCODE_OPTIONS } from '../../../src/components/SuratUndanganPreviewModal';
import InlineNotice from '../../../src/components/InlineNotice';
import DrawerQuickNav from '../../../src/components/DrawerQuickNav';

function getIndonesianDay(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(d);
}

function getInitials(name) {
  if (!name) return 'K';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export default function KepalaGelarKasusClient({ cases = [], internalOfficials = [] }) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // Filter & accordion state (collapsed by default)
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'SCHEDULED'
  const [userFilter, setUserFilter] = useState('ALL');
  const [onlyPending, setOnlyPending] = useState(false);
  const [expandedClients, setExpandedClients] = useState({});

  // Drawer & form state
  const [selectedCase, setSelectedCase] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);
  const [bagkNumber, setBagkNumber] = useState('');
  const [scheduleDate, setScheduleDate] = useState(todayStr);
  const [dayName, setDayName] = useState(getIndonesianDay(todayStr));
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [location, setLocation] = useState('');
  const [agenda, setAgenda] = useState('');
  const [dresscode, setDresscode] = useState(DRESSCODE_OPTIONS[2]);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [selectedIds, setSelectedIds] = useState(() => internalOfficials.map((u) => u.id));
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [formNotice, setFormNotice] = useState({ type: '', text: '' });

  // Esc key & body scroll lock when drawer is open
  useEffect(() => {
    if (!selectedCase) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !previewOpen) {
        setSelectedCase(null);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedCase, previewOpen]);

  const showFormNotice = (type, text) => {
    setFormNotice({ type, text });
    if (text) setTimeout(() => setFormNotice({ type: '', text: '' }), 5000);
  };

  const handleSelectCase = (c) => {
    setSelectedCase(c);
    setBagkNumber(
      c.bagkNumber || `BAGK/${Math.floor(100 + Math.random() * 900)}/LKBH-STHM/${new Date().getFullYear()}`
    );
    setDresscode(c.invitationDresscode || DRESSCODE_OPTIONS[2]);
    setScheduleDate(todayStr);
    setDayName(getIndonesianDay(todayStr));
    setErrorMsg('');
    setFormNotice({ type: '', text: '' });
  };

  const handleDateChange = (val) => {
    setScheduleDate(val);
    setDayName(getIndonesianDay(val));
  };

  const toggleRecipient = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allSelected = internalOfficials.length > 0 && selectedIds.length === internalOfficials.length;
  const toggleAllRecipients = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(internalOfficials.map((u) => u.id));
  };

  const isCasePending = (c) => !c.bagkNumber;
  const totalPending = useMemo(() => cases.filter(isCasePending).length, [cases]);

  const userOptions = useMemo(() => {
    const map = new Map();
    for (const c of cases) {
      const name = c.client?.name || c.clientName || 'Pemohon';
      const key = c.clientId || c.client?.id || name;
      if (!map.has(key)) map.set(key, { key, name, count: 0 });
      map.get(key).count += 1;
    }
    return Array.from(map.values());
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      const pending = isCasePending(c);
      if (onlyPending && !pending) return false;
      if (statusFilter === 'PENDING' && !pending) return false;
      if (statusFilter === 'SCHEDULED' && pending) return false;
      if (userFilter !== 'ALL') {
        const key = c.clientId || c.client?.id || c.client?.name || c.clientName || 'Pemohon';
        if (key !== userFilter) return false;
      }
      if (!q) return true;
      const hay = `${c.code || ''} ${c.title || ''} ${c.client?.name || ''} ${c.invitationNumber || ''} ${c.bagkNumber || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [cases, search, statusFilter, userFilter, onlyPending]);

  const groupedClients = useMemo(() => {
    const map = new Map();
    for (const c of filteredCases) {
      const name = c.client?.name || c.clientName || 'Pemohon';
      const key = c.clientId || c.client?.id || name;
      if (!map.has(key)) map.set(key, { key, name, items: [], pendingCount: 0 });
      const g = map.get(key);
      g.items.push(c);
      if (isCasePending(c)) g.pendingCount += 1;
    }
    return Array.from(map.values());
  }, [filteredCases]);

  const toggleClient = (key) => {
    setExpandedClients((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allExpanded =
    groupedClients.length > 0 && groupedClients.every((g) => Boolean(expandedClients[g.key]));

  const toggleAllGroups = () => {
    if (allExpanded) {
      setExpandedClients({});
    } else {
      const next = {};
      for (const g of groupedClients) next[g.key] = true;
      setExpandedClients(next);
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) || statusFilter !== 'ALL' || userFilter !== 'ALL' || onlyPending;

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setUserFilter('ALL');
    setOnlyPending(false);
  };

  const handleSubmitSchedule = async (e) => {
    e.preventDefault();
    if (!selectedCase) return;
    const dayErr = validateSafeText(dayName, { label: 'Hari', minLength: 4 });
    const locErr = validateSafeText(location, { label: 'Lokasi Gelar Kasus', minLength: 5 });
    const agendaErr = validateSafeText(agenda, { label: 'Agenda Gelar Kasus', minLength: 10, required: false });
    if (dayErr || locErr || agendaErr) {
      const msg = dayErr || locErr || agendaErr;
      showValidationAlert(msg);
      setErrorMsg(msg);
      return;
    }
    if (!scheduleDate || !scheduleTime) {
      const msg = 'Tanggal dan jam gelar kasus wajib diisi.';
      showValidationAlert(msg);
      setErrorMsg(msg);
      return;
    }
    if (scheduleDate < todayStr) {
      const msg = 'Tanggal gelar kasus hanya dapat dipilih mulai hari ini dan ke depan (tidak boleh tanggal sebelumnya).';
      showValidationAlert(msg);
      setErrorMsg(msg);
      return;
    }
    if (selectedIds.length === 0) {
      const msg = 'Pilih minimal satu pejabat internal penerima email undangan.';
      showValidationAlert(msg);
      setErrorMsg(msg);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/cases/${selectedCase.id}/bagk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bagkNumber,
          dayName,
          scheduleDate,
          scheduleTime,
          location: location.trim(),
          agenda: agenda.trim(),
          dresscode,
          recipientIds: selectedIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menjadwalkan gelar kasus.');

      showFormNotice(
        'success',
        `Jadwal Gelar Kasus (${data.bagkNumber}) berhasil ditetapkan untuk ${data.recipients?.length || 0} pejabat internal!`
      );
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      const m = err.message || 'Terjadi kesalahan koneksi.';
      setErrorMsg(m);
      showFormNotice('error', m);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '9px 11px',
    borderRadius: 8,
    border: '1.5px solid #C8BBAE',
    fontSize: 'var(--fs-sm)',
    background: '#FFFFFF',
    color: 'var(--txt-primary)',
    boxSizing: 'border-box',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Clean Page Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Penjadwalan &amp; Undangan Gelar Kasus</h1>
          <p className="cust-page-sub">
            Klik tombol Jadwalkan pada perkara untuk menetapkan jadwal rapat Gelar Kasus, preview surat undangan, dan mengirim undangan ke pejabat internal.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 8,
              background: '#FFFFFF',
              border: '1.5px solid var(--card-border)',
              color: 'var(--txt-primary)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <FolderOpen size={14} color="var(--forest-deep)" />
            {cases.length} Perkara
          </span>

          {totalPending > 0 ? (
            <span className="portal-action-pill" style={{ padding: '6px 12px', fontSize: 'var(--fs-xs)' }}>
              <span className="portal-action-pill-dot" aria-hidden="true" />
              {totalPending} Belum Dijadwalkan
            </span>
          ) : (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 8,
                background: '#ECFDF3',
                color: 'var(--txt-success)',
                border: '1px solid #A7D7B8',
                fontSize: 'var(--fs-xs)',
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={14} /> Semua Terjadwal
            </span>
          )}
        </div>
      </div>

      {/* 1-Row Standard Filter Toolbar */}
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
            placeholder="Cari kode, judul, pemohon, atau no. undangan..."
            aria-label="Cari perkara gelar kasus"
          />
        </div>

        <select
          aria-label="Filter status penjadwalan"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="ui-filter-select"
        >
          <option value="ALL">Semua Status ({cases.length})</option>
          <option value="PENDING">Belum Dijadwalkan ({totalPending})</option>
          <option value="SCHEDULED">Sudah Dijadwalkan ({cases.length - totalPending})</option>
        </select>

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

        <button
          type="button"
          onClick={() => setOnlyPending((prev) => !prev)}
          aria-pressed={onlyPending}
          className={`ui-filter-toggle${onlyPending ? ' is-active' : ''}`}
        >
          {totalPending > 0 && <span className="portal-action-pill-dot" aria-hidden="true" />}
          Perlu Aksi Saja ({totalPending})
        </button>

        {hasActiveFilters && (
          <button type="button" onClick={resetFilters} className="ui-filter-toggle">
            <RotateCcw size={14} /> Reset
          </button>
        )}
      </div>

      {/* Per-Client Collapsible Numbered Tables */}
      {groupedClients.length === 0 ? (
        <div className="ui-card" style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--txt-muted)' }}>
          <CalendarDays size={30} style={{ margin: '0 auto 10px', opacity: 0.45 }} />
          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)' }}>
            Belum ada berkas tervalidasi yang sesuai filter
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {groupedClients.map((group, gIdx) => {
            const isOpen = Boolean(expandedClients[group.key]);
            return (
              <div key={group.key} className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => toggleClient(group.key)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '13px 16px',
                    background: isOpen ? '#FBF8F3' : '#FFFFFF',
                    border: 'none',
                    borderBottom: isOpen ? '1px solid var(--card-border)' : 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 7,
                        border: '1px solid var(--card-border)',
                        background: '#FFFFFF',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--txt-secondary)',
                        flexShrink: 0,
                      }}
                    >
                      {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    </span>
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9,
                        background: 'var(--forest-deep)',
                        color: 'var(--txt-on-dark)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(group.name)}
                    </span>
                    <div
                      style={{
                        fontSize: 'var(--fs-base)',
                        fontWeight: 700,
                        color: 'var(--txt-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      <span style={{ color: 'var(--txt-muted)', fontWeight: 600, marginRight: 6 }}>
                        #{gIdx + 1}
                      </span>
                      {group.name}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    {group.pendingCount > 0 && (
                      <span className="portal-action-pill">
                        <span className="portal-action-pill-dot" aria-hidden="true" />
                        {group.pendingCount} Perlu Aksi
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        padding: '4px 10px',
                        borderRadius: 7,
                        background: 'var(--forest-deep)',
                        color: 'var(--txt-on-dark)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {group.items.length} Perkara
                    </span>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key={`kepala-gelar-${group.key}`}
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
                              <th style={{ minWidth: 200 }}>No. Undangan</th>
                              <th style={{ minWidth: 165 }}>Status</th>
                              <th style={{ textAlign: 'center', width: 140 }}>Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.items.map((c, idx) => {
                              const pending = isCasePending(c);
                              const isRowSelected = selectedCase?.id ? selectedCase?.id === c.id : markedRowId === c.id;
                              return (
                                <tr key={c.id} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === c.id ? null : c.id))}>
                                  <td className="ui-table-num">{idx + 1}</td>

                                  <td style={{ maxWidth: 420 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 5 }}>
                                      <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>
                                        {c.code}
                                      </span>
                                      {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                                    </div>
                                    <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', lineHeight: 1.45 }}>
                                      {c.title}
                                    </div>
                                  </td>

                                  <td>
                                    {c.invitationNumber ? (
                                      <span
                                        style={{
                                          display: 'inline-block',
                                          fontSize: 'var(--fs-xs)',
                                          fontWeight: 600,
                                          padding: '4px 10px',
                                          borderRadius: 6,
                                          background: '#ECFDF3',
                                          color: 'var(--txt-success)',
                                          border: '1px solid #A7D7B8',
                                        }}
                                      >
                                        {c.invitationNumber}
                                      </span>
                                    ) : (
                                      <span
                                        style={{
                                          display: 'inline-block',
                                          fontSize: 'var(--fs-xs)',
                                          fontWeight: 600,
                                          padding: '4px 10px',
                                          borderRadius: 6,
                                          background: '#FEF2F2',
                                          color: 'var(--txt-danger)',
                                          border: '1px solid #FCA5A5',
                                        }}
                                      >
                                        Belum diisi Sekretaris
                                      </span>
                                    )}
                                  </td>

                                  <td>
                                    <span
                                      style={{
                                        display: 'inline-block',
                                        fontSize: 'var(--fs-xs)',
                                        fontWeight: 600,
                                        padding: '4px 10px',
                                        borderRadius: 6,
                                        background: pending ? '#FDF8EC' : '#ECFDF3',
                                        color: pending ? '#7A5312' : '#166534',
                                        border: `1px solid ${pending ? '#E5D2A3' : '#A7D7B8'}`,
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {pending ? 'Belum Dijadwalkan' : 'Sudah Dijadwalkan'}
                                    </span>
                                  </td>

                                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                    <button
                                      type="button"
                                      onClick={() => handleSelectCase(c)}
                                      className="ui-table-detail-btn"
                                      title={pending ? 'Perlu Aksi: Jadwalkan' : 'Ubah Jadwal'}
                                    >
                                      <CalendarDays size={14} /> {pending ? 'Jadwalkan' : 'Ubah Jadwal'}
                                      {pending && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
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

      {/* Slide-Over Drawer Penjadwalan Gelar Kasus (createPortal) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedCase && (
              <motion.div
                key="kepala-gelar-backdrop"
                className="ui-case-drawer-backdrop"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setSelectedCase(null);
                }}
              >
                <DrawerQuickNav
                  items={groupedClients.flatMap((g) => g.items)}
                  currentIndex={groupedClients.flatMap((g) => g.items).findIndex((c) => c.id === selectedCase.id)}
                  onSelectIndex={(idx) => {
                    const list = groupedClients.flatMap((g) => g.items);
                    if (list[idx]) handleSelectCase(list[idx]);
                  }}
                  getItemLabel={(item) => `${item.client?.name || 'Pemohon'} · ${item.code || ''}`}
                  disabled={loading || previewOpen}
                />
                <motion.aside
                  key={`kepala-gelar-drawer-${selectedCase.id}`}
                  className="ui-case-drawer"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Penjadwalan Gelar Kasus ${selectedCase.code}`}
                  initial={prefersReducedMotion ? false : { x: '100%' }}
                  animate={{ x: 0 }}
                  exit={prefersReducedMotion ? undefined : { x: '100%' }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Drawer Header */}
                  <div className="ui-case-drawer-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 7 }}>
                          <span
                            style={{
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: 6,
                              background: 'rgba(216,194,138,0.18)',
                              color: 'var(--txt-on-dark)',
                              border: '1px solid rgba(216,194,138,0.4)',
                            }}
                          >
                            {selectedCase.code}
                          </span>
                          <span
                            style={{
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                              padding: '3px 9px',
                              borderRadius: 6,
                              background: 'rgba(255,255,255,0.14)',
                              color: 'var(--txt-on-dark)',
                            }}
                          >
                            {selectedCase.bagkNumber ? 'Sudah Dijadwalkan' : 'Penjadwalan Baru'}
                          </span>
                        </div>
                        <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-on-dark)', lineHeight: 1.35 }}>
                          {selectedCase.title}
                        </h2>
                        <div style={{ marginTop: 5, fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)' }}>
                          Pemohon: <strong>{selectedCase.client?.name || '-'}</strong>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedCase(null)}
                        className="ui-case-drawer-close"
                        aria-label="Tutup drawer penjadwalan"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>

                  {/* Drawer Body */}
                  <div className="ui-case-drawer-body">
                    {/* Top Action Bar inside Drawer */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                        Formulir Penjadwalan &amp; Undangan Resmi
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewOpen(true)}
                        className="ui-preview-btn"
                        style={{ padding: '8px 14px', fontSize: 'var(--fs-xs)', borderRadius: 8 }}
                      >
                        <Eye size={14} /> Preview Surat Undangan
                      </button>
                    </div>

                    <form onSubmit={handleSubmitSchedule} noValidate className="ui-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, alignItems: 'start' }}>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', minHeight: 20 }}>Nomor Surat Undangan</span>
                          <input
                            value={selectedCase.invitationNumber || ''}
                            readOnly
                            placeholder="Belum diinput Sekretaris LKBH"
                            style={{
                              ...inputStyle,
                              height: 40,
                              borderColor: selectedCase.invitationNumber ? '#A7D7B8' : '#FCA5A5',
                              background: selectedCase.invitationNumber ? '#ECFDF3' : '#FEF2F2',
                              color: selectedCase.invitationNumber ? '#166534' : '#991B1B',
                              fontWeight: 700,
                            }}
                          />
                          {!selectedCase.invitationNumber && (
                            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-danger)', fontWeight: 600 }}>
                              Sekretaris wajib mengisi Nomor Surat Undangan terlebih dahulu.
                            </span>
                          )}
                        </label>

                        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', minHeight: 20 }}>Nomor Agenda BAGK</span>
                          <input
                            value={bagkNumber}
                            onChange={(e) => setBagkNumber(e.target.value)}
                            required
                            placeholder="BAGK/012/LKBH-STHM/2026"
                            style={{ ...inputStyle, height: 40 }}
                          />
                        </label>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, alignItems: 'start' }}>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minHeight: 20 }}><CalendarDays size={13} color="#1F4E42" /> Hari</span>
                          <input
                            value={dayName}
                            onChange={(e) => setDayName(filterSafeTextInput(e.target.value, setErrorMsg))}
                            required
                            placeholder="Misal: Kamis"
                            style={{ ...inputStyle, height: 40 }}
                          />
                        </label>

                        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', minHeight: 20 }}>Tanggal</span>
                          <input
                            type="date"
                            min={todayStr}
                            value={scheduleDate}
                            onChange={(e) => handleDateChange(e.target.value)}
                            required
                            style={{ ...inputStyle, height: 40 }}
                          />
                        </label>

                        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minHeight: 20 }}><Clock size={13} color="#1F4E42" /> Jam (WIB)</span>
                          <input
                            type="time"
                            value={scheduleTime}
                            onChange={(e) => setScheduleTime(e.target.value)}
                            required
                            style={{ ...inputStyle, height: 40 }}
                          />
                        </label>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, alignItems: 'start' }}>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minHeight: 20 }}><MapPin size={13} color="#1F4E42" /> Lokasi Gelar Kasus</span>
                          <input
                            value={location}
                            onChange={(e) => setLocation(filterSafeTextInput(e.target.value, setErrorMsg))}
                            required
                            placeholder="Contoh: Ruang Rapat Utama LKBH STHM Lt. 2"
                            style={{ ...inputStyle, height: 40 }}
                          />
                        </label>

                        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', minHeight: 20 }}>Pakaian / Dresscode</span>
                          <select
                            value={dresscode}
                            onChange={(e) => setDresscode(e.target.value)}
                            style={{ ...inputStyle, height: 40 }}
                          >
                            {DRESSCODE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                        Agenda / Keterangan Gelar Kasus
                        <textarea
                          rows={3}
                          value={agenda}
                          onChange={(e) => setAgenda(filterSafeTextInput(e.target.value, setErrorMsg))}
                          placeholder="Tuliskan agenda pembahasan, pokok perkara, atau berkas yang perlu disiapkan peserta rapat."
                          style={{ ...inputStyle, lineHeight: 1.5, resize: 'vertical' }}
                        />
                      </label>

                      {/* Penerima Email Pejabat Internal (Sage Header Strip Style) */}
                      <div className="ui-task-card" style={{ borderColor: '#B5CEC4', boxShadow: 'none' }}>
                        <div className="ui-task-card-head" style={{ padding: '10px 13px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                            <Users size={15} color="#1F4E42" /> Pejabat Internal Penerima Undangan ({selectedIds.length}/{internalOfficials.length})
                          </div>
                          <button
                            type="button"
                            onClick={toggleAllRecipients}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              padding: '5px 10px',
                              borderRadius: 7,
                              border: '1px solid #8EB1A3',
                              background: '#FFFFFF',
                              fontSize: 'var(--fs-xs)',
                              fontWeight: 600,
                              cursor: 'pointer',
                              color: 'var(--txt-brand)',
                            }}
                          >
                            {allSelected ? <CheckSquare size={13} /> : <Square size={13} />}
                            {allSelected ? 'Hapus Semua' : 'Pilih Semua'}
                          </button>
                        </div>

                        <div style={{ padding: 10, maxHeight: 205, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, background: '#FAFDFB' }}>
                          {internalOfficials.map((official) => {
                            const checked = selectedIds.includes(official.id);
                            return (
                              <label
                                key={official.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 10,
                                  padding: '7px 10px',
                                  borderRadius: 8,
                                  cursor: 'pointer',
                                  background: checked ? '#FFFFFF' : '#F4F7F5',
                                  border: `1px solid ${checked ? '#7B9E90' : '#D5E0DB'}`,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleRecipient(official.id)}
                                  style={{ width: 15, height: 15, accentColor: '#1F4E42' }}
                                />
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)' }}>{official.name}</div>
                                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <Mail size={11} /> {official.email}
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <InlineNotice
                        notice={formNotice.text ? formNotice : errorMsg ? { type: 'error', text: errorMsg } : null}
                      />

                      <button
                        type="submit"
                        disabled={loading || selectedIds.length === 0 || !selectedCase.invitationNumber}
                        style={{
                          width: '100%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          padding: '11px 18px',
                          borderRadius: 9,
                          border: `1px solid ${!selectedCase.invitationNumber || selectedIds.length === 0 ? '#C8BBAE' : '#1F4E42'}`,
                          background: !selectedCase.invitationNumber || selectedIds.length === 0 ? '#E8E2D7' : '#1F4E42',
                          color: !selectedCase.invitationNumber || selectedIds.length === 0 ? '#64746E' : '#F2EEE3',
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 600,
                          cursor: loading ? 'wait' : !selectedCase.invitationNumber || selectedIds.length === 0 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <Send size={15} />
                        {loading
                          ? 'Menyimpan & Mengirim Undangan...'
                          : `Tetapkan Jadwal & Kirim Undangan (${selectedIds.length} Pejabat)`}
                      </button>
                    </form>
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <SuratUndanganPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        canPrintPhysical={true}
        defaultMode="daring"
        data={
          selectedCase
            ? {
                invitationNumber: selectedCase.invitationNumber,
                bagkNumber,
                caseCode: selectedCase.code,
                caseTitle: selectedCase.title,
                clientName: selectedCase.client?.name,
                dayDateStr: `${dayName || ''}, ${
                  scheduleDate
                    ? new Date(`${scheduleDate}T00:00:00`).toLocaleDateString('id-ID', { dateStyle: 'long' })
                    : '-'
                }`,
                timeStr: scheduleTime,
                location: location || '(Belum diisi)',
                dresscode,
                agenda: agenda || '-',
                officials: internalOfficials
                  .filter((o) => selectedIds.includes(o.id))
                  .map((o) => ({ id: o.id, name: o.name })),
              }
            : null
        }
      />
    </div>
  );
}
