'use client';

import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Calendar,
  FileEdit,
  CheckCircle2,
  AlertCircle,
  Save,
  X,
  UploadCloud,
  Eye,
  FileText,
  Search,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  UserCheck,
  MapPin,
  Layers,
  RotateCcw,
} from 'lucide-react';
import DocumentList from '../../../src/components/DocumentList';
import UploadFileNameInput from '../../../src/components/UploadFileNameInput';
import FilePreviewModal from '../../../src/components/FilePreviewModal';
import DrawerQuickNav from '../../../src/components/DrawerQuickNav';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../../lib/fileLimits';
import { splitFileName, renameFileObject } from '../../../lib/fileNameHelper';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';

function getInitials(name) {
  if (!name) return 'K';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

function getStatusBadge(status) {
  switch (status) {
    case 'DIPROSES':
      return { label: 'Sedang Diproses', bg: '#EFF6FF', color: 'var(--txt-info)', border: '#BFDBFE' };
    case 'SELESAI':
      return { label: 'Selesai', bg: '#ECFDF3', color: 'var(--txt-success)', border: '#A7D7B8' };
    case 'DITUGASKAN':
      return { label: 'Ditugaskan', bg: '#ECFDF3', color: 'var(--txt-success)', border: '#A7D7B8' };
    case 'DIVERIFIKASI':
      return { label: 'Diverifikasi', bg: '#EFF6FF', color: 'var(--txt-info)', border: '#BFDBFE' };
    case 'PERLU_REVISI':
      return { label: 'Perlu Revisi', bg: '#FEF2F2', color: 'var(--txt-danger)', border: '#FCA5A5' };
    default:
      return { label: status || '-', bg: '#FDF8EC', color: 'var(--txt-warning)', border: '#E5D2A3' };
  }
}

export default function ObservasiClient({ initialCases = [], user }) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [cases, setCases] = useState(initialCases);
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);
  const [drawerTab, setDrawerTab] = useState('observasi'); // 'observasi' | 'dokumen'

  // Filter & accordion state (collapsed by default)
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [userFilter, setUserFilter] = useState('ALL');
  const [onlyPending, setOnlyPending] = useState(false);
  const [expandedClients, setExpandedClients] = useState({});

  // Upload document state
  const [docSource, setDocSource] = useState('CONSULTANT_GENERATED');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadBaseName, setUploadBaseName] = useState('');
  const [uploadExt, setUploadExt] = useState('.pdf');
  const [uploadInputKey, setUploadInputKey] = useState(0);
  const [draftPreviewUrl, setDraftPreviewUrl] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Inline observation editor state (inside drawer)
  const [activeHearingId, setActiveHearingId] = useState(null);
  const [notesInput, setNotesInput] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const canUpload = user?.role === 'PARALEGAL' || user?.role === 'KEPALA_LKBH';

  const selectedCase = useMemo(
    () => cases.find((c) => c.id === selectedCaseId) || null,
    [cases, selectedCaseId]
  );

  const isCasePending = (c) => (c.hearings || []).some((h) => !h.notes);

  useEffect(() => {
    if (!uploadFile) {
      setDraftPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(uploadFile);
    setDraftPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [uploadFile]);

  // Esc key & body scroll lock while drawer is open
  useEffect(() => {
    if (!selectedCaseId) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !previewOpen) {
        setSelectedCaseId(null);
        setActiveHearingId(null);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedCaseId, previewOpen]);

  const notify = (text, type = 'info') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
  };

  const openCaseDrawer = (c) => {
    setSelectedCaseId(c.id);
    setDrawerTab(isCasePending(c) ? 'observasi' : 'dokumen');
    setActiveHearingId(null);
    setNotesInput('');
    setUploadFile(null);
    setUploadBaseName('');
    setUploadExt('.pdf');
  };

  const toggleClient = (key) => {
    setExpandedClients((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const totalPendingCases = useMemo(
    () => cases.filter((c) => isCasePending(c)).length,
    [cases]
  );

  const statusOptions = useMemo(() => {
    const set = new Set();
    for (const c of cases) {
      if (c.status) set.add(c.status);
    }
    return Array.from(set);
  }, [cases]);

  const userOptions = useMemo(() => {
    const map = new Map();
    for (const c of cases) {
      const name = c.clientName || c.client?.name || 'Pemohon';
      const key = c.clientId || name;
      if (!map.has(key)) map.set(key, { key, name, count: 0 });
      map.get(key).count += 1;
    }
    return Array.from(map.values());
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (onlyPending && !isCasePending(c)) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (userFilter !== 'ALL') {
        const key = c.clientId || c.clientName || c.client?.name || 'Pemohon';
        if (key !== userFilter) return false;
      }
      if (!q) return true;
      const hay = `${c.code || ''} ${c.title || ''} ${c.clientName || ''} ${c.advocateNames || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [cases, search, statusFilter, userFilter, onlyPending]);

  const groupedClients = useMemo(() => {
    const map = new Map();
    for (const c of filteredCases) {
      const name = c.clientName || c.client?.name || 'Pemohon';
      const key = c.clientId || name;
      if (!map.has(key)) {
        map.set(key, { key, name, items: [], pendingCount: 0 });
      }
      const g = map.get(key);
      g.items.push(c);
      if (isCasePending(c)) g.pendingCount += 1;
    }
    return Array.from(map.values());
  }, [filteredCases]);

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

  const handleFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    if (!f) {
      setUploadFile(null);
      setUploadBaseName('');
      setUploadExt('.pdf');
      return;
    }
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      notify('Dokumen wajib berformat PDF (.pdf).', 'error');
      e.target.value = '';
      setUploadFile(null);
      return;
    }
    const sizeErr = validateClientFileSize(f, { kind: 'document' });
    if (sizeErr) {
      notify(sizeErr, 'error');
      e.target.value = '';
      setUploadFile(null);
      return;
    }
    const parts = splitFileName(f.name, '.pdf');
    setUploadFile(f);
    setUploadBaseName(parts.baseName);
    setUploadExt(parts.ext || '.pdf');
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!selectedCase || !uploadFile) {
      notify('Pilih file PDF terlebih dahulu.', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set('file', renameFileObject(uploadFile, uploadBaseName));
      fd.set('source', docSource);

      const res = await fetch(`/api/cases/${selectedCase.id}/documents`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah dokumen.');

      const newDoc = {
        ...data.document,
        createdAt: data.document.createdAt || new Date().toISOString(),
      };
      setCases((prev) =>
        prev.map((c) =>
          c.id === selectedCase.id ? { ...c, documents: [newDoc, ...(c.documents || [])] } : c
        )
      );
      setUploadFile(null);
      setUploadBaseName('');
      setUploadExt('.pdf');
      setUploadInputKey((k) => k + 1);
      notify(`Dokumen "${newDoc.fileName}" berhasil dikirim ke perkara ${selectedCase.code}.`, 'success');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const openInlineEditor = (h) => {
    setActiveHearingId(h.id);
    setNotesInput(h.notes || '');
  };

  const handleSaveNotes = async (hearing) => {
    if (!hearing || !selectedCase) return;
    const notesErr = validateSafeText(notesInput, {
      label: 'Catatan observasi kasus',
      minLength: 15,
    });
    if (notesErr) {
      showValidationAlert(notesErr);
      notify(notesErr, 'error');
      return;
    }
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/hearings/${hearing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: notesInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan catatan observasi.');

      setCases((prev) =>
        prev.map((c) =>
          c.id === selectedCase.id
            ? {
                ...c,
                hearings: (c.hearings || []).map((h) =>
                  h.id === hearing.id ? { ...h, notes: notesInput } : h
                ),
              }
            : c
        )
      );
      setActiveHearingId(null);
      setNotesInput('');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      notify('Catatan observasi kasus berhasil disimpan!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Clean Page Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Observasi Kasus &amp; Dokumen Perkara</h1>
          <p className="cust-page-sub">
            Klik tombol Kelola pada perkara untuk mencatat observasi agenda persidangan dan mengunggah dokumen asistensi.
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

          {totalPendingCases > 0 ? (
            <span className="portal-action-pill" style={{ padding: '6px 12px', fontSize: 'var(--fs-xs)' }}>
              <span className="portal-action-pill-dot" aria-hidden="true" />
              {totalPendingCases} Perlu Observasi
            </span>
          ) : (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 8,
                background: 'var(--success-bg, #ECFDF3)',
                color: 'var(--txt-success)',
                border: '1px solid var(--success-border, #A7D7B8)',
                fontSize: 'var(--fs-xs)',
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={14} /> Semua Terobservasi
            </span>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback.text && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            backgroundColor: feedback.type === 'error' ? '#FEF2F2' : '#ECFDF3',
            color: feedback.type === 'error' ? '#991B1B' : '#166534',
            border: `1.5px solid ${feedback.type === 'error' ? '#FCA5A5' : '#A7D7B8'}`,
            fontSize: 'var(--fs-sm)',
            fontWeight: 600,
          }}
        >
          {feedback.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 1-Row Compact Operational Filter Toolbar (Konsisten dengan GroupedCaseAccordion) */}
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
            placeholder="Cari kode, judul, pemohon, atau advokat..."
            aria-label="Cari perkara"
          />
        </div>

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
          {totalPendingCases > 0 && <span className="portal-action-pill-dot" aria-hidden="true" />}
          Perlu Aksi Saja ({totalPendingCases})
        </button>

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

      {/* Per-Client Collapsible Numbered Tables */}
      {groupedClients.length === 0 ? (
        <div className="ui-card" style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--txt-muted)' }}>
          <Calendar size={30} style={{ margin: '0 auto 10px', opacity: 0.45 }} />
          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--txt-primary)' }}>
            Belum ada perkara yang sesuai
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-sm)' }}>
            {onlyPending
              ? 'Seluruh agenda sidang pada perkara yang ditugaskan sudah memiliki catatan observasi.'
              : 'Belum ada perkara aktif yang ditugaskan untuk observasi kasus.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {groupedClients.map((group, gIdx) => {
            const isOpen = Boolean(expandedClients[group.key]);
            return (
              <div key={group.key} className="ui-card" style={{ overflow: 'hidden' }}>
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
                    <div style={{ minWidth: 0 }}>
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
                      key={`obs-group-${group.key}`}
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
                              <th style={{ minWidth: 200 }}>Tim Advokat &amp; Kategori</th>
                              <th style={{ minWidth: 170 }}>Dokumen &amp; Agenda</th>
                              <th style={{ textAlign: 'center', width: 132 }}>Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.items.map((c, idx) => {
                              const needsAction = isCasePending(c);
                              const badge = getStatusBadge(c.status);
                              const unnotedCount = (c.hearings || []).filter((h) => !h.notes).length;
                              const isRowSelected = selectedCaseId ? selectedCaseId === c.id : markedRowId === c.id;

                              return (
                                <tr key={c.id} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === c.id ? null : c.id))}>
                                  <td className="ui-table-num">{idx + 1}</td>

                                  <td style={{ maxWidth: 420 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 5 }}>
                                      <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>
                                        {c.code}
                                      </span>
                                      {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                                      <span
                                        style={{
                                          fontSize: 'var(--fs-xs)',
                                          fontWeight: 600,
                                          padding: '2px 8px',
                                          borderRadius: 6,
                                          background: badge.bg,
                                          color: badge.color,
                                          border: `1px solid ${badge.border}`,
                                        }}
                                      >
                                        {badge.label}
                                      </span>
                                    </div>
                                    <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', lineHeight: 1.45 }}>
                                      {c.title}
                                    </div>
                                  </td>

                                  <td>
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
                                          background: '#ECFDF3',
                                          color: 'var(--txt-success)',
                                          border: '1px solid #A7D7B8',
                                          lineHeight: 1.35,
                                        }}
                                      >
                                        <span
                                          style={{
                                            width: 6,
                                            height: 6,
                                            borderRadius: '50%',
                                            background: '#15803D',
                                            flexShrink: 0,
                                          }}
                                        />
                                        {c.advocateNames || 'Tim Advokat'}
                                      </span>
                                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                                        {c.caseCategory === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}
                                      </span>
                                    </div>
                                  </td>

                                  <td>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--fs-xs)' }}>
                                      <span style={{ fontWeight: 600, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums' }}>
                                        {(c.documents || []).length} Dokumen · {(c.hearings || []).length} Agenda
                                      </span>
                                      {unnotedCount > 0 ? (
                                        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-danger)' }}>
                                          {unnotedCount} agenda belum dicatat
                                        </span>
                                      ) : (
                                        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-success)' }}>
                                          Observasi lengkap
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                    <button
                                      type="button"
                                      onClick={() => openCaseDrawer(c)}
                                      className="ui-table-detail-btn"
                                      title={needsAction ? 'Perlu Aksi: Kelola Observasi' : 'Kelola Observasi'}
                                    >
                                      <FileEdit size={14} strokeWidth={1.85} /> Kelola
                                      {needsAction && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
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

      {/* Slide-Over Detail Drawer (createPortal onto document.body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedCase && (
              <motion.div
                key="obs-drawer-backdrop"
                className="ui-case-drawer-backdrop"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) {
                    setSelectedCaseId(null);
                    setActiveHearingId(null);
                  }
                }}
              >
                <DrawerQuickNav
                  items={groupedClients.flatMap((g) => g.items)}
                  currentIndex={groupedClients.flatMap((g) => g.items).findIndex((c) => c.id === selectedCase.id)}
                  onSelectIndex={(idx) => {
                    const list = groupedClients.flatMap((g) => g.items);
                    if (list[idx]) openCaseDrawer(list[idx]);
                  }}
                  getItemLabel={(item) => `${item.client?.name || 'Pemohon'} · ${item.code || ''}`}
                />
                <motion.aside
                  key={`obs-drawer-${selectedCase.id}`}
                  className="ui-case-drawer"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Observasi Perkara ${selectedCase.code}`}
                  initial={prefersReducedMotion ? false : { x: '100%' }}
                  animate={{ x: 0 }}
                  exit={prefersReducedMotion ? undefined : { x: '100%' }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Drawer Header */}
                  <div className="ui-case-drawer-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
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
                            {getStatusBadge(selectedCase.status).label}
                          </span>
                        </div>
                        <h2
                          style={{
                            margin: 0,
                            fontSize: 'var(--fs-lg)',
                            fontWeight: 700,
                            color: 'var(--txt-on-dark)',
                            lineHeight: 1.35,
                          }}
                        >
                          {selectedCase.title}
                        </h2>
                        <div
                          style={{
                            marginTop: 6,
                            fontSize: 'var(--fs-xs)',
                            color: 'var(--txt-on-dark-muted)',
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 8,
                          }}
                        >
                          <span>Pemohon: <strong>{selectedCase.clientName}</strong></span>
                          <span>·</span>
                          <span>Advokat: <strong>{selectedCase.advocateNames}</strong></span>
                          <span>·</span>
                          <span>{selectedCase.caseCategory === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCaseId(null);
                          setActiveHearingId(null);
                        }}
                        className="ui-case-drawer-close"
                        aria-label="Tutup detail observasi"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>

                  {/* Drawer Body */}
                  <div className="ui-case-drawer-body">
                    {/* Feedback inside drawer */}
                    {feedback.text && (
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: 8,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          backgroundColor: feedback.type === 'error' ? '#FEF2F2' : '#ECFDF3',
                          color: feedback.type === 'error' ? '#991B1B' : '#166534',
                          border: `1px solid ${feedback.type === 'error' ? '#FCA5A5' : '#A7D7B8'}`,
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 600,
                        }}
                      >
                        {feedback.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                        <span>{feedback.text}</span>
                      </div>
                    )}

                    {/* 2 Sliding Tabs */}
                    <div className="cust-tabs-bar" role="tablist">
                      {[
                        {
                          id: 'observasi',
                          label: `Agenda & Observasi (${(selectedCase.hearings || []).length})`,
                          icon: Calendar,
                        },
                        {
                          id: 'dokumen',
                          label: `Dokumen & Unggah (${(selectedCase.documents || []).length})`,
                          icon: FileText,
                        },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const active = drawerTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setDrawerTab(tab.id)}
                            className={`cust-tab-btn${active ? ' is-active' : ''}`}
                          >
                            {active && (
                              <motion.span
                                layoutId="paralegalObsTab"
                                className="cust-tab-pill-bg"
                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              />
                            )}
                            <Icon size={15} />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* TAB 1: AGENDA & CATATAN OBSERVASI */}
                    {drawerTab === 'observasi' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {selectedCase.description && (
                          <div className="ui-card" style={{ padding: '12px 15px' }}>
                            <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', marginBottom: 4 }}>
                              Ringkasan Kronologi Perkara
                            </div>
                            <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                              {selectedCase.description}
                            </p>
                          </div>
                        )}

                        {(selectedCase.hearings || []).length === 0 ? (
                          <div className="ui-card" style={{ padding: '28px 18px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                            <Calendar size={26} style={{ margin: '0 auto 8px', opacity: 0.45 }} />
                            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                              Belum ada agenda pendampingan/sidang
                            </div>
                            <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-xs)' }}>
                              Advokat belum menjadwalkan agenda persidangan atau pendampingan pada perkara ini.
                            </p>
                          </div>
                        ) : (
                          selectedCase.hearings.map((h) => {
                            const isEditing = activeHearingId === h.id;
                            const hasNotes = Boolean(h.notes);

                            return (
                              <div
                                key={h.id}
                                className="ui-card"
                                style={{
                                  padding: '14px 16px',
                                  borderColor: isEditing ? 'var(--forest-deep)' : undefined,
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                                  <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginBottom: 4 }}>
                                      <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                                        {h.title}
                                      </span>
                                      {hasNotes ? (
                                        <span
                                          style={{
                                            fontSize: 'var(--fs-2xs)',
                                            fontWeight: 600,
                                            padding: '2px 8px',
                                            borderRadius: 6,
                                            background: '#ECFDF3',
                                            color: 'var(--txt-success)',
                                            border: '1px solid #A7D7B8',
                                          }}
                                        >
                                          Sudah Dicatat
                                        </span>
                                      ) : (
                                        <span className="portal-action-pill" style={{ padding: '2px 8px', fontSize: 'var(--fs-2xs)' }}>
                                          <span className="portal-action-pill-dot" aria-hidden="true" />
                                          Belum Dicatat
                                        </span>
                                      )}
                                    </div>

                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                        <Calendar size={13} />
                                        {new Date(h.date).toLocaleDateString('id-ID', { dateStyle: 'long' })}
                                      </span>
                                      {h.location && (
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                          <MapPin size={13} /> {h.location}
                                        </span>
                                      )}
                                      {h.stage && (
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                          <Layers size={13} /> {h.stage}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {!isEditing && (
                                    <button
                                      type="button"
                                      onClick={() => openInlineEditor(h)}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 6,
                                        padding: '7px 12px',
                                        borderRadius: 7,
                                        fontSize: 'var(--fs-xs)',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        background: hasNotes ? '#ECFDF3' : 'var(--forest-deep)',
                                        color: hasNotes ? '#166534' : 'var(--cream-text)',
                                        border: hasNotes ? '1px solid #A7D7B8' : '1px solid var(--forest-deep)',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      <FileEdit size={14} /> {hasNotes ? 'Perbarui Observasi' : 'Tulis Observasi'}
                                    </button>
                                  )}
                                </div>

                                {!isEditing && h.notes && (
                                  <div
                                    style={{
                                      marginTop: 12,
                                      background: '#FBF8F3',
                                      borderLeft: '3px solid var(--forest-deep)',
                                      padding: '10px 13px',
                                      borderRadius: '0 8px 8px 0',
                                      fontSize: 'var(--fs-sm)',
                                      color: 'var(--txt-secondary)',
                                      lineHeight: 1.6,
                                      whiteSpace: 'pre-line',
                                    }}
                                  >
                                    {h.notes}
                                  </div>
                                )}

                                {isEditing && (
                                  <div
                                    style={{
                                      marginTop: 14,
                                      paddingTop: 14,
                                      borderTop: '1px dashed var(--card-border)',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: 10,
                                    }}
                                  >
                                    <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                                      Catatan Observasi, Fakta Penanganan, dan Pembelajaran Yuridis
                                    </label>
                                    <textarea
                                      rows={5}
                                      value={notesInput}
                                      onChange={(e) =>
                                        setNotesInput(
                                          filterSafeTextInput(e.target.value, (m) => notify(m, 'error'))
                                        )
                                      }
                                      placeholder="Tuliskan hasil pengamatan proses perkara, pokok keterangan, atau catatan pendampingan."
                                      style={{
                                        width: '100%',
                                        padding: '10px 12px',
                                        borderRadius: 8,
                                        border: '1.5px solid var(--card-border)',
                                        fontSize: 'var(--fs-sm)',
                                        lineHeight: 1.55,
                                        background: '#FFFFFF',
                                        color: 'var(--txt-primary)',
                                        resize: 'vertical',
                                      }}
                                    />
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                                      <span
                                        style={{
                                          fontSize: 'var(--fs-xs)',
                                          fontWeight: 600,
                                          color: notesInput.trim().length < 15 ? '#991B1B' : '#166534',
                                        }}
                                      >
                                        Minimal 15 karakter ({notesInput.trim().length} karakter) · Huruf, angka, titik (.), koma (,).
                                      </span>
                                      <div style={{ display: 'flex', gap: 8 }}>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setActiveHearingId(null);
                                            setNotesInput('');
                                          }}
                                          style={{
                                            padding: '7px 13px',
                                            borderRadius: 7,
                                            border: '1px solid var(--card-border)',
                                            background: '#FFFFFF',
                                            color: 'var(--txt-secondary)',
                                            fontSize: 'var(--fs-xs)',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                          }}
                                        >
                                          Batal
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleSaveNotes(h)}
                                          disabled={savingNotes}
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 6,
                                            padding: '7px 14px',
                                            borderRadius: 7,
                                            border: '1px solid var(--forest-deep)',
                                            background: 'var(--forest-deep)',
                                            color: 'var(--txt-on-dark)',
                                            fontSize: 'var(--fs-xs)',
                                            fontWeight: 600,
                                            opacity: savingNotes ? 0.65 : 1,
                                            cursor: savingNotes ? 'not-allowed' : 'pointer',
                                          }}
                                        >
                                          <Save size={14} />
                                          {savingNotes ? 'Menyimpan...' : 'Simpan Catatan'}
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}

                    {/* TAB 2: DOKUMEN & UNGGAH ASISTENSI */}
                    {drawerTab === 'dokumen' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {canUpload && (
                          <form
                            onSubmit={handleUploadDocument}
                            className="ui-card"
                            style={{
                              padding: '16px 18px',
                              background: '#FBF8F3',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 12,
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-brand)' }}>
                              <UploadCloud size={18} /> Kirim / Unggah Dokumen Kasus (Paralegal)
                            </div>
                            <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.55 }}>
                              Unggah berkas hasil telaah, catatan lapangan, atau dokumen pendukung perkara (PDF, maks. {MAX_DOCUMENT_SIZE_MB} MB). Dokumen langsung masuk ke berkas perkara dan ternotifikasi ke tim Advokat.
                            </p>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                                Sumber Dokumen
                                <select
                                  value={docSource}
                                  onChange={(e) => setDocSource(e.target.value)}
                                  style={{
                                    padding: '9px 11px',
                                    borderRadius: 8,
                                    border: '1.5px solid var(--card-border)',
                                    fontSize: 'var(--fs-sm)',
                                    background: '#FFFFFF',
                                    color: 'var(--txt-primary)',
                                  }}
                                >
                                  <option value="CONSULTANT_GENERATED">Dokumen Penanganan &amp; Asistensi</option>
                                  <option value="EXTERNAL_OFFICIAL">Dokumen Resmi Eksternal</option>
                                </select>
                              </label>

                              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                                Pilih File PDF
                                <input
                                  key={uploadInputKey}
                                  type="file"
                                  accept="application/pdf,.pdf"
                                  onChange={handleFileChange}
                                  style={{
                                    fontSize: 'var(--fs-xs)',
                                    padding: '7px 10px',
                                    borderRadius: 8,
                                    border: '1.5px dashed var(--card-border)',
                                    background: '#FFFFFF',
                                  }}
                                />
                              </label>
                            </div>

                            {uploadFile && (
                              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                                <div style={{ flex: '1 1 240px' }}>
                                  <UploadFileNameInput
                                    baseName={uploadBaseName}
                                    ext={uploadExt}
                                    disabled={uploading}
                                    onChange={setUploadBaseName}
                                    label="Nama File sebelum dikirim"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setPreviewOpen(true)}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    padding: '9px 13px',
                                    borderRadius: 8,
                                    border: '1.5px solid var(--forest-deep)',
                                    background: '#FFFFFF',
                                    color: 'var(--txt-brand)',
                                    fontSize: 'var(--fs-xs)',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                  }}
                                >
                                  <Eye size={15} /> Preview PDF
                                </button>
                              </div>
                            )}

                            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                              <button
                                type="submit"
                                disabled={uploading || !uploadFile}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 7,
                                  padding: '9px 16px',
                                  borderRadius: 8,
                                  fontSize: 'var(--fs-sm)',
                                  fontWeight: 600,
                                  background: uploading || !uploadFile ? '#E8E2D7' : 'var(--forest-deep)',
                                  color: uploading || !uploadFile ? '#64746E' : 'var(--cream-text)',
                                  border: `1px solid ${uploading || !uploadFile ? '#C8BBAE' : 'var(--forest-deep)'}`,
                                  cursor: uploading || !uploadFile ? 'not-allowed' : 'pointer',
                                }}
                              >
                                <UploadCloud size={15} />
                                {uploading ? 'Mengirim...' : 'Kirim Dokumen ke Perkara'}
                              </button>
                            </div>
                          </form>
                        )}

                        <div className="ui-card" style={{ padding: '16px 18px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                            <h3 style={{ margin: 0, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                              <FileText size={16} color="var(--forest-deep)" />
                              Seluruh Dokumen Kasus ({(selectedCase.documents || []).length})
                            </h3>
                            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                              Dokumen klien, LO, SPRIN &amp; penanganan
                            </span>
                          </div>
                          <DocumentList
                            docs={selectedCase.documents || []}
                            canArchive={false}
                            hideInternalCategories={false}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <FilePreviewModal
        open={previewOpen && Boolean(draftPreviewUrl)}
        onClose={() => setPreviewOpen(false)}
        fileUrl={draftPreviewUrl}
        fileName={uploadFile ? `${uploadBaseName || uploadFile.name}` : 'Preview.pdf'}
      />
    </div>
  );
}
