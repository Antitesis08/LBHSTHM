'use client';

import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  FileText,
  Search,
  ChevronDown,
  ChevronRight,
  X,
  Hash,
  ClipboardCheck,
  Send,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import { parseRevisionInfo } from '../../../lib/docRevisionHelper';
import InlineNotice from '../../../src/components/InlineNotice';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import DrawerQuickNav from '../../../src/components/DrawerQuickNav';
import TaskStatusBadge from '../../../src/components/TaskStatusBadge';

const MISSING_DOC_OPTIONS = [
  'Formulir Bantuan Hukum (Lampiran E — Formulir 1)',
  'KTP / Identitas Pemohon',
  'SKTM / Bukti Tidak Mampu',
  'Surat Kronologi Perkara',
  'Bukti Pendukung Lainnya',
];

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getStatusPill(status) {
  if (status === 'DIAJUKAN') {
    return { label: 'Baru Diajukan', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' };
  }
  if (status === 'MENUNGGU_DOKUMEN') {
    return { label: 'Menunggu Perbaikan', bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' };
  }
  return { label: 'Sudah Divalidasi', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' };
}

export default function GelarKasusClient({ cases = [] }) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [userFilter, setUserFilter] = useState('ALL');
  const [onlyPending, setOnlyPending] = useState(false);
  const [expandedClients, setExpandedClients] = useState({});

  const [selectedCase, setSelectedCase] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);
  const [flaggedFiles, setFlaggedFiles] = useState([]);
  const [returnNotes, setReturnNotes] = useState('');
  const [decisionMode, setDecisionMode] = useState('ACC'); // 'REVISI' | 'ACC'
  const [invitationNumber, setInvitationNumber] = useState('');
  const [savingInvNo, setSavingInvNo] = useState(false);
  const [invNotice, setInvNotice] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedCase) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !loading && !savingInvNo) {
        setSelectedCase(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCase, loading, savingInvNo]);

  const showNotice = (text, type = 'info') => {
    setNotice({ text, type });
    setTimeout(() => setNotice({ type: '', text: '' }), 5000);
  };

  const showInvNotice = (text, type = 'success') => {
    setInvNotice({ text, type });
    setTimeout(() => setInvNotice({ type: '', text: '' }), 5000);
  };

  const handleSelectCase = (c) => {
    setSelectedCase(c);
    const rev = parseRevisionInfo(c.rejectionReason || '');
    setFlaggedFiles(rev.flaggedFiles);
    setReturnNotes(rev.notes);
    setDecisionMode(rev.flaggedFiles.length > 0 || c.status === 'MENUNGGU_DOKUMEN' ? 'REVISI' : 'ACC');
    setInvitationNumber(c.invitationNumber || '');
    setNotice({ type: '', text: '' });
    setInvNotice({ type: '', text: '' });
  };

  const userOptions = useMemo(() => {
    const map = new Map();
    for (const c of cases) {
      const key = c.client?.id || c.client?.name || 'unknown';
      const name = c.client?.name || 'Pemohon Umum';
      if (!map.has(key)) map.set(key, { key, name, count: 0 });
      map.get(key).count += 1;
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter === 'PENDING' && c.status !== 'DIAJUKAN') return false;
      if (statusFilter === 'WAIT_FIX' && c.status !== 'MENUNGGU_DOKUMEN') return false;
      if (statusFilter === 'VERIFIED' && ['DIAJUKAN', 'MENUNGGU_DOKUMEN'].includes(c.status)) return false;
      const clientKey = c.client?.id || c.client?.name || 'unknown';
      if (userFilter !== 'ALL' && clientKey !== userFilter) return false;
      if (onlyPending && c.status !== 'DIAJUKAN') return false;
      if (!q) return true;
      const hay = `${c.code || ''} ${c.title || ''} ${c.client?.name || ''} ${c.invitationNumber || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [cases, search, statusFilter, userFilter, onlyPending]);

  const groupedClients = useMemo(() => {
    const map = new Map();
    for (const c of filteredCases) {
      const key = c.client?.id || c.client?.name || 'unknown';
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: c.client?.name || 'Pemohon Umum',
          cases: [],
          pendingCount: 0,
        });
      }
      const g = map.get(key);
      g.cases.push(c);
      if (c.status === 'DIAJUKAN') g.pendingCount += 1;
    }
    return Array.from(map.values()).sort((a, b) => b.pendingCount - a.pendingCount || a.name.localeCompare(b.name));
  }, [filteredCases]);

  const orderedCases = useMemo(
    () => groupedClients.flatMap((g) => g.cases),
    [groupedClients]
  );

  const selectedCaseIndex = useMemo(
    () => (selectedCase ? orderedCases.findIndex((c) => c.id === selectedCase.id) : -1),
    [orderedCases, selectedCase]
  );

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

  const handleSaveInvitationNumber = async () => {
    if (!selectedCase) return;
    if (invitationNumber.trim().length < 5) {
      showInvNotice('Nomor surat undangan wajib diisi minimal 5 karakter (contoh: 012/LKBH-STHM/XII/2026).', 'error');
      return;
    }
    setSavingInvNo(true);
    try {
      const res = await fetch(`/api/cases/${selectedCase.id}/invitation-number`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invitationNumber: invitationNumber.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan nomor surat undangan.');
      setSelectedCase((prev) => (prev ? { ...prev, invitationNumber: data.case.invitationNumber } : prev));
      showInvNotice(data.message, 'success');
      router.refresh();
    } catch (err) {
      showInvNotice(err.message || 'Terjadi kesalahan koneksi.', 'error');
    } finally {
      setSavingInvNo(false);
    }
  };

  const toggleFlaggedFile = (label) => {
    setFlaggedFiles((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleValidate = async (decision) => {
    if (!selectedCase) return;
    if (decision === 'VALID' && (!selectedCase.invitationNumber || selectedCase.invitationNumber.trim().length < 5)) {
      const msg = 'Wajib menyimpan Nomor Surat Undangan Gelar Kasus terlebih dahulu sebelum melakukan ACC dokumen.';
      showValidationAlert(msg);
      showNotice(msg, 'error');
      return;
    }
    if (decision === 'VALID' && flaggedFiles.length > 0) {
      const msg =
        'Tidak dapat mengirim ke Ketua LKBH karena masih ada berkas yang dicentang perlu revisi atau kurang. Hilangkan semua centang terlebih dahulu jika berkas sudah sesuai, atau klik Kembalikan ke Klien.';
      showValidationAlert(msg);
      showNotice(msg, 'error');
      return;
    }
    if (decision === 'INVALID') {
      const notesErr = validateSafeText(returnNotes, { label: 'Pesan pengembalian dokumen', minLength: 10 });
      if (notesErr) {
        showValidationAlert(notesErr);
        showNotice(notesErr, 'error');
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/cases/${selectedCase.id}/validate-docs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          notes: decision === 'INVALID' ? returnNotes.trim() : undefined,
          flaggedFiles: decision === 'INVALID' ? flaggedFiles : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan validasi berkas.');

      showNotice(data.message || 'Validasi berkas berhasil disimpan.', 'success');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      setSelectedCase(null);
      router.refresh();
    } catch (err) {
      showNotice(err.message || 'Terjadi kesalahan koneksi.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const isAlreadySentToKepala = selectedCase
    ? !['DIAJUKAN', 'MENUNGGU_DOKUMEN'].includes(selectedCase.status)
    : false;

  const totalPending = cases.filter((c) => c.status === 'DIAJUKAN').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Validasi Berkas & No. Undangan' },
        ]}
        backHref="/sekretaris/dashboard"
      />

      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Validasi Berkas &amp; No. Undangan</h1>
          <p className="cust-page-sub">
            Periksa kelengkapan berkas permohonan pemohon dan tetapkan nomor surat undangan Gelar Kasus sebelum diteruskan ke Kepala LKBH.
          </p>
        </div>
        {totalPending > 0 && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 999,
              background: 'var(--status-danger-bg)',
              border: '1px solid var(--status-danger-border)',
              color: 'var(--txt-danger)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 700,
            }}
          >
            <AlertCircle size={14} /> {totalPending} Menunggu Validasi
          </span>
        )}
      </div>

      {/* Standard 1-Row Filter Bar */}
      <div className="ui-filter-bar">
        <div className="ui-filter-search">
          <Search
            size={16}
            color="#64746C"
            style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode perkara, judul, pemohon, atau no. undangan..."
          />
        </div>
        <select
          className="ui-filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">Semua Status ({cases.length})</option>
          <option value="PENDING">Baru Diajukan ({totalPending})</option>
          <option value="WAIT_FIX">Menunggu Perbaikan</option>
          <option value="VERIFIED">Sudah Divalidasi</option>
        </select>

        <select
          aria-label="Filter pemohon"
          className="ui-filter-select"
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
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
        <div className="ui-card" style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--txt-muted)' }}>
          Tidak ada permohonan yang sesuai dengan filter saat ini.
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
                    padding: '14px 18px',
                    background: isOpen ? 'var(--bg-subtle)' : 'var(--bg-subtle)',
                    border: 'none',
                    borderBottom: isOpen ? '1px solid var(--border-subtle)' : 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-subtle)',
                        display: 'grid',
                        placeItems: 'center',
                        color: 'var(--txt-brand)',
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
                        background: 'var(--brand-primary)',
                        color: 'var(--txt-on-dark)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 800,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(group.name)}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-brand)' }}>#{gIdx + 1}</span>
                      <span style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {group.name}
                      </span>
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
                      {group.cases.length} Perkara
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="ui-table" style={{ margin: 0 }}>
                      <thead>
                        <tr>
                          <th style={{ width: 52, textAlign: 'center' }}>No</th>
                          <th>Kode &amp; Perkara</th>
                          <th style={{ width: 140 }}>Lampiran</th>
                          <th style={{ width: 200 }}>No. Undangan</th>
                          <th style={{ width: 165 }}>Status</th>
                          <th style={{ width: 155, textAlign: 'center' }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.cases.map((c, cIdx) => {
                          const pill = getStatusPill(c.status);
                          const needsAction = c.status === 'DIAJUKAN';
                          const isRowSelected = selectedCase?.id ? selectedCase?.id === c.id : markedRowId === c.id;
                          return (
                            <tr key={c.id} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === c.id ? null : c.id))}>
                              <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--txt-muted)' }}>{cIdx + 1}</td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                                  <span
                                    style={{
                                      display: 'inline-block',
                                      fontSize: 'var(--fs-xs)',
                                      fontWeight: 700,
                                      padding: '2px 8px',
                                      borderRadius: 6,
                                      background: 'var(--bg-subtle)',
                                      color: 'var(--txt-warning)',
                                    }}
                                  >
                                    {c.code}
                                  </span>
                                  {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                                </div>
                                <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', lineHeight: 1.4 }}>
                                  {c.title}
                                </div>
                              </td>
                              <td>
                                <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                                  {c.documents?.length || 0} dokumen
                                </span>
                              </td>
                              <td>
                                {c.invitationNumber ? (
                                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-success)' }}>
                                    {c.invitationNumber}
                                  </span>
                                ) : (
                                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-warning)', fontStyle: 'italic' }}>
                                    Belum diisi
                                  </span>
                                )}
                              </td>
                              <td>
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    padding: '4px 10px',
                                    borderRadius: 999,
                                    fontSize: 'var(--fs-xs)',
                                    fontWeight: 700,
                                    background: pill.bg,
                                    color: pill.color,
                                    border: `1px solid ${pill.border}`,
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {pill.label}
                                </span>
                              </td>
                              <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                <button
                                  type="button"
                                  onClick={() => handleSelectCase(c)}
                                  className="ui-table-detail-btn"
                                  title={needsAction ? 'Perlu Aksi: Validasi Berkas' : 'Lihat Detail'}
                                >
                                  {needsAction ? 'Validasi' : 'Detail'}
                                  {needsAction && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Portaled Slide-Over Drawer */}
      {mounted && selectedCase && createPortal(
        <div
          className="ui-case-drawer-backdrop"
          onClick={() => !loading && !savingInvNo && setSelectedCase(null)}
        >
          <DrawerQuickNav
            items={orderedCases}
            currentIndex={selectedCaseIndex}
            onSelectIndex={(idx) => {
              const next = orderedCases[idx];
              if (next) handleSelectCase(next);
            }}
            getItemLabel={(item) => `${item.client?.name || 'Pemohon'} · ${item.code || ''}`}
            disabled={loading || savingInvNo}
          />
          <div
            className="ui-case-drawer"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="ui-case-drawer-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span
                      style={{
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        padding: '2px 9px',
                        borderRadius: 6,
                        background: 'rgba(242,238,227,0.16)',
                        color: 'var(--txt-on-dark)',
                      }}
                    >
                      {selectedCase.code}
                    </span>
                    <span
                      style={{
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        padding: '2px 9px',
                        borderRadius: 999,
                        background: 'rgba(242,238,227,0.16)',
                        color: 'var(--txt-on-dark)',
                      }}
                    >
                      {getStatusPill(selectedCase.status).label}
                    </span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-on-dark)', lineHeight: 1.35 }}>
                    {selectedCase.title}
                  </h2>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark)', opacity: 0.88, marginTop: 4 }}>
                    Pemohon: <strong>{selectedCase.client?.name || '-'}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !loading && !savingInvNo && setSelectedCase(null)}
                  aria-label="Tutup panel"
                  className="ui-case-drawer-close"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Drawer Body */}
            <div className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Ringkasan Permohonan */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 11,
                  background: 'var(--bg-subtle)',
                  border: '1px solid #E2DDD1',
                  fontSize: 'var(--fs-sm)',
                  color: 'var(--txt-primary)',
                  lineHeight: 1.6,
                }}
              >
                <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                  Uraian Singkat Perkara
                </div>
                {selectedCase.description || '-'}
              </div>

              {/* Task Tray */}
              <div className="ui-task-tray" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="ui-task-tray-label">
                  <span className="ui-task-tray-dot" />
                  TUGAS SEKRETARIS · VALIDASI &amp; PENOMORAN UNDANGAN
                </div>

                {/* Card 1: Dokumen Lampiran Klien */}
                <div className="ui-task-card">
                  <div className="ui-task-card-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="ui-task-icon-box">
                        <FileText size={15} />
                      </div>
                      <div>
                        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                          1. Dokumen Lampiran Pemohon ({selectedCase.documents?.length || 0})
                        </div>
                        {!isAlreadySentToKepala && (
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                            Periksa setiap berkas. Centang jika tidak sesuai / perlu direvisi oleh klien.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {selectedCase.documents?.length === 0 ? (
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-danger)', fontWeight: 600 }}>
                        Belum ada dokumen yang diunggah klien.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {selectedCase.documents.map((d) => {
                          const isFlagged = !isAlreadySentToKepala && flaggedFiles.includes(d.fileName);
                          return (
                            <div
                              key={d.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 10,
                                flexWrap: 'wrap',
                                padding: '10px 12px',
                                background: isFlagged ? 'var(--status-danger-bg)' : 'var(--bg-subtle)',
                                borderRadius: 9,
                                border: `1.5px solid ${isFlagged ? 'var(--status-danger-border)' : '#E2DDD1'}`,
                              }}
                            >
                              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: isAlreadySentToKepala ? 'default' : 'pointer', minWidth: 0, flex: 1 }}>
                                {!isAlreadySentToKepala && (
                                  <input
                                    type="checkbox"
                                    checked={isFlagged}
                                    onChange={() => toggleFlaggedFile(d.fileName)}
                                    style={{ accentColor: '#991B1B', width: 17, height: 17, flexShrink: 0 }}
                                  />
                                )}
                                <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: isFlagged ? 'var(--txt-danger)' : 'var(--txt-primary)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {d.fileName}
                                </span>
                                {isFlagged && (
                                  <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'var(--status-danger-solid)', color: 'var(--txt-on-dark)', flexShrink: 0 }}>
                                    Perlu Revisi
                                  </span>
                                )}
                              </label>
                              <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Berkas Wajib yang Belum Dilampirkan */}
                    {!isAlreadySentToKepala && (
                      <div style={{ marginTop: 6, paddingTop: 12, borderTop: '1px dashed var(--border-subtle)' }}>
                        <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', marginBottom: 8 }}>
                          Tandai jika ada berkas wajib yang kurang:
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                          {MISSING_DOC_OPTIONS.map((opt) => {
                            const checked = flaggedFiles.includes(opt);
                            return (
                              <label
                                key={opt}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 7,
                                  fontSize: 'var(--fs-xs)',
                                  fontWeight: 600,
                                  padding: '6px 10px',
                                  borderRadius: 8,
                                  cursor: 'pointer',
                                  background: checked ? 'var(--status-danger-bg)' : 'var(--bg-card)',
                                  color: checked ? 'var(--txt-danger)' : '#25332C',
                                  border: `1.5px solid ${checked ? 'var(--status-danger-border)' : 'var(--border-subtle)'}`,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleFlaggedFile(opt)}
                                  style={{ accentColor: '#991B1B', width: 15, height: 15 }}
                                />
                                {opt}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card 2: Penomoran Surat Undangan */}
                <div className="ui-task-card">
                  <div className="ui-task-card-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="ui-task-icon-box">
                          <Hash size={15} />
                        </div>
                        <div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                            2. Nomor Surat Undangan Gelar Kasus
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                            Wajib diisi sebelum ACC. Contoh: <strong>012/LKBH-STHM/XII/2026</strong>
                          </div>
                        </div>
                      </div>
                      <TaskStatusBadge done={Boolean(selectedCase.invitationNumber)} pendingLabel="Perlu Aksi" doneLabel="Tersimpan" />
                    </div>
                  </div>
                  <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={invitationNumber}
                        onChange={(e) => setInvitationNumber(e.target.value)}
                        placeholder="Masukkan No. Surat Undangan..."
                        style={{
                          flex: 1,
                          minWidth: 210,
                          padding: '10px 13px',
                          borderRadius: 9,
                          border: '1.5px solid var(--border-brand)',
                          fontSize: 'var(--fs-sm)',
                          background: 'var(--bg-card)',
                          color: 'var(--txt-primary)',
                        }}
                      />
                      <button
                        type="button"
                        disabled={savingInvNo}
                        onClick={handleSaveInvitationNumber}
                        style={{
                          padding: '10px 16px',
                          borderRadius: 9,
                          border: 'none',
                          background: 'var(--brand-primary)',
                          color: 'var(--txt-on-dark)',
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 700,
                          cursor: savingInvNo ? 'wait' : 'pointer',
                        }}
                      >
                        {savingInvNo ? 'Menyimpan...' : 'Simpan No. Surat'}
                      </button>
                    </div>
                    <InlineNotice notice={invNotice} style={{ margin: 0 }} />
                  </div>
                </div>

                {/* Card 3: Keputusan Validasi */}
                <div className="ui-task-card">
                  <div className="ui-task-card-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="ui-task-icon-box">
                          <ClipboardCheck size={15} />
                        </div>
                        <div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                            3. Keputusan Validasi Berkas
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                            Pilih tindakan: kembalikan ke pemohon untuk revisi atau teruskan ke Kepala LKBH.
                          </div>
                        </div>
                      </div>
                      <TaskStatusBadge done={isAlreadySentToKepala} pendingLabel="Perlu Aksi" doneLabel="Selesai" />
                    </div>
                  </div>
                  <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <InlineNotice notice={notice} style={{ margin: 0 }} />

                    {isAlreadySentToKepala ? (
                      <div
                        style={{
                          padding: '12px 14px',
                          borderRadius: 10,
                          background: 'var(--status-success-bg)',
                          border: '1.5px solid var(--status-success-border)',
                          color: 'var(--txt-success)',
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 9,
                        }}
                      >
                        <CheckCircle2 size={18} /> Berkas sudah divalidasi (ACC) dan diteruskan ke Kepala LKBH.
                      </div>
                    ) : (
                      <>
                        {/* Centered Floating Pill Tabs (Framer Motion — matches Jadwal Gelar Kasus) */}
                        <div className="cust-tabs-bar" style={{ marginBottom: 2 }}>
                          <button
                            type="button"
                            onClick={() => setDecisionMode('REVISI')}
                            className={`cust-tab-btn${decisionMode === 'REVISI' ? ' is-active' : ''}`}
                          >
                            {decisionMode === 'REVISI' && (
                              <motion.span
                                layoutId="sekretaris-validasi-decision-tab"
                                className="cust-tab-pill-bg"
                                style={{ background: 'var(--status-danger-solid)' }}
                                transition={
                                  prefersReducedMotion
                                    ? { duration: 0 }
                                    : { type: 'spring', stiffness: 420, damping: 32 }
                                }
                              />
                            )}
                            <XCircle size={15} />
                            <span>Perlu Revisi (Kembalikan)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDecisionMode('ACC')}
                            className={`cust-tab-btn${decisionMode === 'ACC' ? ' is-active' : ''}`}
                          >
                            {decisionMode === 'ACC' && (
                              <motion.span
                                layoutId="sekretaris-validasi-decision-tab"
                                className="cust-tab-pill-bg"
                                transition={
                                  prefersReducedMotion
                                    ? { duration: 0 }
                                    : { type: 'spring', stiffness: 420, damping: 32 }
                                }
                              />
                            )}
                            <CheckCircle2 size={15} />
                            <span>Berkas Lengkap (ACC)</span>
                          </button>
                        </div>

                        {decisionMode === 'REVISI' ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-danger)' }}>
                              Pesan Pengembalian / Catatan Revisi ke Klien:
                            </div>
                            <textarea
                              rows={3}
                              value={returnNotes}
                              onChange={(e) => setReturnNotes(filterSafeTextInput(e.target.value, (m) => showNotice(m, 'error')))}
                              placeholder="Contoh: Lampiran KTP kurang jelas dan Surat Keterangan Tidak Mampu belum dilampirkan."
                              style={{
                                width: '100%',
                                padding: '10px 12px',
                                borderRadius: 9,
                                border: '1.5px solid var(--status-danger-border)',
                                fontSize: 'var(--fs-sm)',
                                fontWeight: 400,
                                lineHeight: 1.55,
                                color: 'var(--txt-primary)',
                                fontFamily: 'inherit',
                                background: 'var(--bg-card)',
                                boxSizing: 'border-box',
                              }}
                            />
                            <div style={{ fontSize: 'var(--fs-xs)', color: returnNotes.trim().length < 10 ? 'var(--txt-danger)' : 'var(--txt-success)' }}>
                              Minimal 10 karakter ({returnNotes.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
                            </div>
                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => handleValidate('INVALID')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 8,
                                padding: '11px 18px',
                                borderRadius: 10,
                                border: 'none',
                                background: 'var(--status-danger-solid)',
                                color: 'var(--txt-on-dark)',
                                fontSize: 'var(--fs-sm)',
                                fontWeight: 700,
                                cursor: loading ? 'wait' : 'pointer',
                              }}
                            >
                              <XCircle size={16} /> Kembalikan ke Klien (Dokumen Kurang / Salah)
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {/* Ringkasan Kesiapan ACC */}
                            <div
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 6,
                                padding: '11px 13px',
                                borderRadius: 9,
                                background: 'var(--bg-subtle)',
                                border: '1px solid var(--border-subtle)',
                                fontSize: 'var(--fs-xs)',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: selectedCase.invitationNumber ? 'var(--txt-success)' : 'var(--txt-warning)', fontWeight: 600 }}>
                                {selectedCase.invitationNumber ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                                {selectedCase.invitationNumber
                                  ? `Nomor Surat Undangan tersimpan (${selectedCase.invitationNumber})`
                                  : 'Simpan Nomor Surat Undangan pada Langkah 2 terlebih dahulu'}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: flaggedFiles.length === 0 ? 'var(--txt-success)' : 'var(--txt-danger)', fontWeight: 600 }}>
                                {flaggedFiles.length === 0 ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                                {flaggedFiles.length === 0
                                  ? 'Tidak ada berkas yang ditandai perlu revisi'
                                  : `${flaggedFiles.length} berkas masih dicentang perlu revisi — hilangkan centang atau pilih tab Perlu Revisi`}
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={loading || !selectedCase.invitationNumber || flaggedFiles.length > 0}
                              onClick={() => handleValidate('VALID')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 8,
                                padding: '12px 18px',
                                borderRadius: 10,
                                border: 'none',
                                background: !selectedCase.invitationNumber || flaggedFiles.length > 0 ? '#9CA8A2' : 'var(--brand-primary)',
                                color: 'var(--txt-on-dark)',
                                fontSize: 'var(--fs-base)',
                                fontWeight: 700,
                                cursor: loading ? 'wait' : !selectedCase.invitationNumber || flaggedFiles.length > 0 ? 'not-allowed' : 'pointer',
                              }}
                            >
                              <Send size={16} /> Berkas Sesuai → Kirim ke Kepala LKBH
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
