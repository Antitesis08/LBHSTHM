'use client';

import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import {
  FileText,
  Eye,
  Send,
  AlertTriangle,
  Search,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  X,
  UploadCloud,
  CheckCircle2,
  ClipboardList,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import FilePreviewModal from '../../../src/components/FilePreviewModal';
import ZipDownloadButton from '../../../src/components/ZipDownloadButton';
import UploadFileNameInput from '../../../src/components/UploadFileNameInput';
import DrawerQuickNav from '../../../src/components/DrawerQuickNav';
import TaskStatusBadge from '../../../src/components/TaskStatusBadge';
import { showToast } from '../../../src/components/GlobalToast';
import { splitFileName, buildFinalFileName, renameFileObject } from '../../../lib/fileNameHelper';

const ANON_UPLOAD_FORMATS = {
  ALL: {
    label: 'Semua Format (PDF, DOCX, ZIP)',
    accept: '.pdf,.docx,.zip,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip,application/x-zip-compressed',
    exts: ['.pdf', '.docx', '.zip'],
  },
  PDF: {
    label: 'PDF (.pdf)',
    accept: '.pdf,application/pdf',
    exts: ['.pdf'],
  },
  DOCX: {
    label: 'DOCX (.docx)',
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    exts: ['.docx'],
  },
  ZIP: {
    label: 'ZIP (.zip)',
    accept: '.zip,application/zip,application/x-zip-compressed',
    exts: ['.zip'],
  },
};

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function statusBadge(syncStatus, isArchived) {
  if (isArchived || syncStatus === 'SYNCED_LPPM' || syncStatus === 'TERSINKRON') {
    return { label: 'Tersinkron LPPM', bg: 'var(--status-success-bg)', color: 'var(--txt-success)', border: 'var(--status-success-border)' };
  }
  if (syncStatus === 'PERLU_PERBAIKAN') {
    return { label: 'Perlu Perbaikan', bg: 'var(--status-danger-bg)', color: 'var(--txt-danger)', border: 'var(--status-danger-border)' };
  }
  if (syncStatus === 'MENUNGGU_VERIFIKASI_SEKRETARIS') {
    return { label: 'Menunggu ACC Sekretaris', bg: 'var(--bg-tint-green)', color: 'var(--txt-brand)', border: 'var(--border-brand)' };
  }
  return { label: 'Siap Anonimisasi', bg: 'var(--status-warning-bg)', color: 'var(--txt-warning)', border: 'var(--status-warning-border)' };
}

function isCasePendingAnon(c) {
  return !c.isArchived && (!c.report || c.report.syncStatus === 'PERLU_PERBAIKAN');
}

export default function LppmClient({ initialReports = [], finishedCases = [], canWrite = false }) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState(canWrite ? 'CASES' : 'REPORTS');
  const [reports, setReports] = useState(initialReports);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [userFilter, setUserFilter] = useState('ALL');
  const [onlyPending, setOnlyPending] = useState(false);
  const [expandedClients, setExpandedClients] = useState({});

  // Tab 2 (Rekapitulasi LPPM) filters & drawer state
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState('ALL');
  const [reportCategoryFilter, setReportCategoryFilter] = useState('ALL');
  const [selectedReportId, setSelectedReportId] = useState('');
  const [markedRowId, setMarkedRowId] = useState(null);

  // Drawer state
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [anonymizedCode, setAnonymizedCode] = useState('');
  const [researchSummary, setResearchSummary] = useState('');
  const [policyBriefTitle, setPolicyBriefTitle] = useState('');
  const [policyBriefDraft, setPolicyBriefDraft] = useState('');
  const [pickedFiles, setPickedFiles] = useState([]);
  const [localPreview, setLocalPreview] = useState({ open: false, url: '', name: '' });
  const [saving, setSaving] = useState(false);
  const [uploadFormat, setUploadFormat] = useState('ALL');
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    return () => {
      pickedFiles.forEach((p) => {
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      });
    };
  }, [pickedFiles]);

  useEffect(() => {
    if (!selectedCaseId && !selectedReportId) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving && !localPreview.open) {
        setSelectedCaseId('');
        setSelectedReportId('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCaseId, selectedReportId, saving, localPreview.open]);

  function getReportCategory(r) {
    return (
      r.case?.categoryLabel ||
      (r.caseCategory?.toLowerCase().includes('non')
        ? 'Non-Litigasi'
        : r.caseCategory?.toLowerCase().includes('litigasi')
        ? 'Litigasi'
        : r.caseCategory || 'Umum')
    );
  }

  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return reports.filter((r) => {
      const isFinalized = r.case?.isArchived || ['SYNCED_LPPM', 'TERSINKRON'].includes(r.syncStatus);
      const isRevision = r.syncStatus === 'PERLU_PERBAIKAN';
      const isWaiting = !isFinalized && !isRevision;
      const cat = getReportCategory(r);

      if (reportStatusFilter === 'SYNCED' && !isFinalized) return false;
      if (reportStatusFilter === 'WAITING' && !isWaiting) return false;
      if (reportStatusFilter === 'REVISION' && !isRevision) return false;

      if (reportCategoryFilter === 'LITIGASI' && cat.toLowerCase() !== 'litigasi') return false;
      if (reportCategoryFilter === 'NON_LITIGASI' && !cat.toLowerCase().includes('non')) return false;

      if (q) {
        const hay = [
          r.anonymizedCode,
          r.policyBriefTitle,
          r.researchSummary,
          r.case?.code,
          r.case?.dossierNumber,
          cat,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reports, reportSearch, reportStatusFilter, reportCategoryFilter]);

  const selectedReportIndex = useMemo(
    () => filteredReports.findIndex((r) => r.id === selectedReportId),
    [filteredReports, selectedReportId]
  );
  const selectedReport = selectedReportIndex >= 0 ? filteredReports[selectedReportIndex] : null;

  const totalPending = useMemo(
    () => finishedCases.filter(isCasePendingAnon).length,
    [finishedCases]
  );

  const userOptions = useMemo(() => {
    const map = new Map();
    finishedCases.forEach((c) => {
      const key = c.client?.id || c.client?.name || 'unknown';
      const name = c.client?.name || 'Pemohon Umum';
      if (!map.has(key)) map.set(key, { key, name, count: 0 });
      map.get(key).count += 1;
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [finishedCases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return finishedCases.filter((c) => {
      const pending = isCasePendingAnon(c);
      if (statusFilter === 'PENDING' && !pending) return false;
      if (statusFilter === 'WAITING' && c.report?.syncStatus !== 'MENUNGGU_VERIFIKASI_SEKRETARIS') return false;
      if (statusFilter === 'SYNCED' && !(c.isArchived || ['SYNCED_LPPM', 'TERSINKRON'].includes(c.report?.syncStatus || ''))) return false;
      const clientKey = c.client?.id || c.client?.name || 'unknown';
      if (userFilter !== 'ALL' && clientKey !== userFilter) return false;
      if (onlyPending && !pending) return false;
      if (!q) return true;
      return `${c.code || ''} ${c.title || ''} ${c.client?.name || ''} ${c.categoryLabel || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [finishedCases, search, statusFilter, userFilter, onlyPending]);

  const groupedClients = useMemo(() => {
    const map = new Map();
    filteredCases.forEach((c) => {
      const key = c.client?.id || c.client?.name || 'unknown';
      if (!map.has(key)) {
        map.set(key, { key, name: c.client?.name || 'Pemohon Umum', cases: [], pendingCount: 0 });
      }
      const g = map.get(key);
      g.cases.push(c);
      if (isCasePendingAnon(c)) g.pendingCount += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.pendingCount - a.pendingCount || a.name.localeCompare(b.name));
  }, [filteredCases]);

  const orderedCases = useMemo(() => groupedClients.flatMap((g) => g.cases), [groupedClients]);

  const selectedCase = finishedCases.find((c) => c.id === selectedCaseId) || null;
  const selectedCaseIndex = selectedCaseId ? orderedCases.findIndex((c) => c.id === selectedCaseId) : -1;

  const currentReport =
    (selectedCase && reports.find((r) => r.caseId === selectedCase.id || r.case?.id === selectedCase.id)) ||
    selectedCase?.report ||
    null;

  const isSubmittedLocked =
    Boolean(selectedCase?.isArchived) ||
    ['MENUNGGU_VERIFIKASI_SEKRETARIS', 'SYNCED_LPPM', 'TERSINKRON'].includes(
      currentReport?.syncStatus || ''
    );

  const handleSelectCase = (caseId) => {
    setSelectedCaseId(caseId);
    pickedFiles.forEach((p) => {
      if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
    });
    setPickedFiles([]);

    const c = finishedCases.find((item) => item.id === caseId);
    if (c?.report) {
      setAnonymizedCode(c.report.anonymizedCode || '');
      setResearchSummary(c.report.researchSummary || '');
      setPolicyBriefTitle(c.report.policyBriefTitle || '');
      setPolicyBriefDraft(c.report.policyBriefDraft || '');
    } else {
      setAnonymizedCode('');
      setResearchSummary('');
      setPolicyBriefTitle('');
      setPolicyBriefDraft('');
    }
  };

  const processIncomingFiles = (fileList) => {
    if (isSubmittedLocked) return;
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const formatCfg = ANON_UPLOAD_FORMATS[uploadFormat] || ANON_UPLOAD_FORMATS.ALL;
    const invalidFile = files.find((file) => {
      const lowerName = String(file.name || '').toLowerCase();
      return !formatCfg.exts.some((ext) => lowerName.endsWith(ext));
    });

    if (invalidFile) {
      showToast(`Berkas "${invalidFile.name}" tidak sesuai filter format ${formatCfg.label}.`, 'error', 4500);
      return;
    }

    const entries = files.map((file) => {
      const { baseName, ext } = splitFileName(file.name);
      return {
        file,
        customBase: baseName,
        ext,
        previewUrl: file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf') ? URL.createObjectURL(file) : '',
      };
    });
    setPickedFiles((prev) => [...prev, ...entries]);
  };

  const handleFilesChange = (e) => {
    processIncomingFiles(e.target.files);
    e.target.value = '';
  };

  const updatePickedFileName = (idx, nextBase) => {
    setPickedFiles((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, customBase: nextBase } : item))
    );
  };

  const removePickedFile = (idx) => {
    setPickedFiles((prev) => {
      const target = prev[idx];
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmittedLocked) {
      showToast('Dokumen anonimisasi sudah dikirim ke Sekretaris untuk ACC & Dossier.', 'info');
      return;
    }
    if (!selectedCaseId) {
      showToast('Pilih kasus selesai terlebih dahulu.', 'error');
      return;
    }
    if (pickedFiles.length === 0 && (selectedCase?.anonymizedDocuments?.length || 0) === 0) {
      showToast('Unggah minimal 1 dokumen hasil anonimisasi terlebih dahulu.', 'error');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('caseId', selectedCaseId);
      if (anonymizedCode.trim()) fd.append('anonymizedCode', anonymizedCode.trim());
      if (selectedCase?.categoryLabel) fd.append('caseCategory', selectedCase.categoryLabel);
      fd.append('researchSummary', researchSummary.trim());
      fd.append('policyBriefTitle', policyBriefTitle.trim());
      fd.append('policyBriefDraft', policyBriefDraft.trim());
      pickedFiles.forEach((item) => fd.append('files', renameFileObject(item.file, item.customBase)));

      const res = await fetch('/api/klinik-hukum/lppm', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim dokumen anonimisasi.');

      setReports((prev) => {
        const exists = prev.some((r) => r.id === data.report.id);
        return exists ? prev.map((r) => (r.id === data.report.id ? data.report : r)) : [data.report, ...prev];
      });
      pickedFiles.forEach((p) => {
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      });
      setPickedFiles([]);
      setSelectedCaseId('');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      showToast(data.message || 'Dokumen anonimisasi berhasil dikirim ke Sekretaris.', 'success');
      router.refresh();
    } catch (err) {
      showToast(`Gagal: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  }

  const hasActiveFilters = Boolean(search.trim()) || statusFilter !== 'ALL' || userFilter !== 'ALL' || onlyPending;

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 9,
    border: '1.5px solid var(--border-strong)',
    fontSize: 'var(--fs-sm)',
    fontWeight: 400,
    background: isSubmittedLocked ? 'var(--bg-subtle)' : 'var(--bg-card)',
    color: 'var(--txt-primary)',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  };

  return (
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Anonimisasi Berkas &amp; LPPM</h1>
          <p className="cust-page-sub">
            Unduh berkas perkara non-identitas, samarkan data pribadi klien, unggah paket hasil anonimisasi, dan kirim ke Sekretaris untuk penerbitan Dossier &amp; sinkronisasi LPPM (SOP-KH-07).
          </p>
        </div>
        {totalPending > 0 && (
          <span className="portal-action-pill" style={{ padding: '6px 12px', fontSize: 'var(--fs-xs)' }}>
            <span className="portal-action-pill-dot" aria-hidden="true" />
            {totalPending} Siap Anonimisasi
          </span>
        )}
      </div>

      {/* Centered White Floating Pill Tabs */}
      <div className="cust-tabs-bar">
        {canWrite && (
          <button
            type="button"
            className={`cust-tab-btn${activeTab === 'CASES' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('CASES')}
          >
            {activeTab === 'CASES' && (
              <motion.span
                layoutId="klinik-lppm-active-tab"
                className="cust-tab-pill-bg"
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
              />
            )}
            <ShieldCheck size={15} />
            <span>Perkara Anonimisasi ({finishedCases.length})</span>
            {totalPending > 0 && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
          </button>
        )}
        <button
          type="button"
          className={`cust-tab-btn${activeTab === 'REPORTS' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('REPORTS')}
        >
          {activeTab === 'REPORTS' && (
            <motion.span
              layoutId="klinik-lppm-active-tab"
              className="cust-tab-pill-bg"
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 32 }
              }
            />
          )}
          <ClipboardList size={15} />
          <span>Rekapitulasi LPPM ({reports.length})</span>
        </button>
      </div>

      {/* TAB 1: PERKARA ANONIMISASI */}
      {activeTab === 'CASES' && canWrite && (
        <>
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
                placeholder="Cari kode perkara, judul, pemohon, atau kategori..."
              />
            </div>

            <select
              className="ui-filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Semua Status ({finishedCases.length})</option>
              <option value="PENDING">Siap Anonimisasi / Perbaikan ({totalPending})</option>
              <option value="WAITING">Menunggu ACC Sekretaris</option>
              <option value="SYNCED">Tersinkron LPPM</option>
            </select>

            <select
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
              <button
                type="button"
                className="ui-filter-toggle"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                  setUserFilter('ALL');
                  setOnlyPending(false);
                }}
              >
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>

          {groupedClients.length === 0 ? (
            <div className="ui-card" style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--txt-muted)' }}>
              Belum ada perkara selesai yang sesuai filter saat ini.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {groupedClients.map((group, gIdx) => {
                const isOpen = Boolean(expandedClients[group.key]);
                return (
                  <div key={group.key} className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
                    <button
                      type="button"
                      onClick={() => setExpandedClients((prev) => ({ ...prev, [group.key]: !prev[group.key] }))}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: '13px 16px',
                        background: isOpen ? 'var(--bg-subtle)' : 'var(--bg-card)',
                        border: 'none',
                        borderBottom: isOpen ? '1px solid var(--border-subtle)' : 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                        <span style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid var(--border-subtle)', background: 'var(--bg-card)', display: 'grid', placeItems: 'center', color: 'var(--txt-brand)', flexShrink: 0 }}>
                          {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                        </span>
                        <span style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--brand-primary)', color: 'var(--txt-on-dark)', fontSize: 'var(--fs-xs)', fontWeight: 700, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                          {getInitials(group.name)}
                        </span>
                        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <span style={{ color: 'var(--txt-muted)', fontWeight: 600, marginRight: 6 }}>#{gIdx + 1}</span>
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
                        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, padding: '4px 10px', borderRadius: 7, background: 'var(--brand-primary)', color: 'var(--txt-on-dark)' }}>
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
                              <th style={{ width: 140 }}>Kategori &amp; Berkas</th>
                              <th style={{ width: 185 }}>Status</th>
                              <th style={{ width: 145, textAlign: 'center' }}>Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.cases.map((c, cIdx) => {
                              const st = statusBadge(c.report?.syncStatus, c.isArchived);
                              const pending = isCasePendingAnon(c);
                              const isRowSelected = selectedCaseId ? selectedCaseId === c.id : markedRowId === c.id;
                              return (
                                <tr key={c.id} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === c.id ? null : c.id))}>
                                  <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--txt-muted)' }}>{cIdx + 1}</td>
                                  <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                                      <span style={{ display: 'inline-block', fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: 'var(--bg-subtle)', color: 'var(--txt-warning)' }}>
                                        {c.code}
                                      </span>
                                      {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                                    </div>
                                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', lineHeight: 1.4 }}>{c.title}</div>
                                  </td>
                                  <td>
                                    <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>{c.categoryLabel}</div>
                                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>{c.rawDocuments.length} berkas siap</div>
                                  </td>
                                  <td>
                                    <span style={{ display: 'inline-flex', padding: '4px 10px', borderRadius: 999, fontSize: 'var(--fs-xs)', fontWeight: 700, background: st.bg, color: st.color, border: `1px solid ${st.border}`, whiteSpace: 'nowrap' }}>
                                      {st.label}
                                    </span>
                                  </td>
                                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                    <button
                                      type="button"
                                      onClick={() => handleSelectCase(c.id)}
                                      className="ui-table-detail-btn"
                                    >
                                      {pending ? 'Anonimisasi' : 'Detail'}
                                      {pending && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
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
        </>
      )}

      {/* TAB 2: REKAPITULASI LPPM */}
      {activeTab === 'REPORTS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
                placeholder="Cari kode anonim, judul kajian, nomor perkara, atau dossier..."
              />
            </div>

            <select
              className="ui-filter-select"
              value={reportStatusFilter}
              onChange={(e) => setReportStatusFilter(e.target.value)}
            >
              <option value="ALL">Semua Status ({reports.length})</option>
              <option value="SYNCED">Tersinkron LPPM</option>
              <option value="WAITING">Menunggu ACC Sekretaris</option>
              <option value="REVISION">Perlu Perbaikan</option>
            </select>

            <select
              className="ui-filter-select"
              value={reportCategoryFilter}
              onChange={(e) => setReportCategoryFilter(e.target.value)}
            >
              <option value="ALL">Semua Kategori</option>
              <option value="LITIGASI">Litigasi</option>
              <option value="NON_LITIGASI">Non-Litigasi</option>
            </select>

            {(reportSearch || reportStatusFilter !== 'ALL' || reportCategoryFilter !== 'ALL') && (
              <button
                type="button"
                className="ui-filter-toggle"
                onClick={() => {
                  setReportSearch('');
                  setReportStatusFilter('ALL');
                  setReportCategoryFilter('ALL');
                }}
              >
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>

          {/* Numbered Operational Table */}
          <div className="ui-table-card">
            <div className="ui-table-wrap">
              <table className="ui-table">
                <thead>
                  <tr>
                    <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                    <th style={{ minWidth: 280 }}>Kode Anonim &amp; Judul Kajian</th>
                    <th style={{ minWidth: 210 }}>Kategori &amp; No. Dossier</th>
                    <th style={{ minWidth: 150, textAlign: 'center' }}>Status LPPM</th>
                    <th style={{ minWidth: 190, textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--txt-muted)' }}>
                        <ClipboardList size={26} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.55 }} />
                        {reports.length === 0
                          ? 'Belum ada berkas kasus yang dianonimisasi dan dikirim ke Sekretaris.'
                          : 'Tidak ada kajian LPPM yang cocok dengan filter pencarian.'}
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map((r, idx) => {
                      const st = statusBadge(r.syncStatus, r.case?.isArchived);
                      const categoryText = getReportCategory(r);
                      const isFinalized = r.case?.isArchived || ['SYNCED_LPPM', 'TERSINKRON'].includes(r.syncStatus);
                      const needsAction = r.syncStatus === 'PERLU_PERBAIKAN';
                      const isRowSelected = selectedReportId ? selectedReportId === r.id : markedRowId === r.id;
                      return (
                        <tr key={r.id} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === r.id ? null : r.id))}>
                          <td className="ui-table-num">{idx + 1}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginBottom: 4 }}>
                              <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>
                                {r.anonymizedCode}
                              </span>
                              {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                            </div>
                            <div style={{ fontWeight: 700, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)', lineHeight: 1.4 }}>
                              {r.policyBriefTitle}
                            </div>
                            {r.researchSummary && (
                              <div
                                style={{
                                  fontSize: 'var(--fs-xs)',
                                  color: 'var(--txt-muted)',
                                  marginTop: 3,
                                  lineHeight: 1.45,
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                }}
                              >
                                {r.researchSummary}
                              </div>
                            )}
                          </td>
                          <td>
                            <span
                              style={{
                                display: 'inline-block',
                                fontSize: 'var(--fs-xs)',
                                fontWeight: 700,
                                padding: '2px 9px',
                                borderRadius: 999,
                                background: 'var(--bg-tint-green)',
                                color: 'var(--txt-brand)',
                                border: '1px solid var(--border-brand)',
                                marginBottom: 5,
                              }}
                            >
                              {categoryText}
                            </span>
                            {r.case?.code && (
                              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                                {r.case.code}
                              </div>
                            )}
                            {r.case?.dossierNumber && (
                              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 1 }}>
                                {r.case.dossierNumber}
                              </div>
                            )}
                          </td>
                          <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: 'var(--fs-xs)',
                                fontWeight: 700,
                                padding: '4px 10px',
                                borderRadius: 999,
                                background: st.bg,
                                color: st.color,
                                border: `1px solid ${st.border}`,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {st.label}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="ui-table-detail-btn"
                                onClick={() => setSelectedReportId(r.id)}
                              >
                                <Eye size={14} />
                                <span>Detail</span>
                                {needsAction && <span className="ui-btn-action-dot" aria-label="Perlu Perbaikan" />}
                              </button>
                              {isFinalized && r.caseId && (
                                <ZipDownloadButton
                                  href={`/api/cases/${r.caseId}/dossier/download?type=dossier`}
                                  defaultFileName={`Dossier_${r.case?.code || r.anonymizedCode || 'Perkara'}.zip`}
                                  label="ZIP"
                                  style={{
                                    minHeight: 34,
                                    padding: '6px 11px',
                                    fontSize: 'var(--fs-xs)',
                                    fontWeight: 600,
                                    background: 'var(--bg-card)',
                                    color: 'var(--txt-brand)',
                                    border: '1.5px solid var(--brand-primary)',
                                  }}
                                />
                              )}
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
      )}

      {/* Slide-Over Drawer: Detail Rekapitulasi LPPM */}
      {mounted && selectedReport && createPortal(
        <div className="ui-case-drawer-backdrop" onClick={() => setSelectedReportId('')}>
          <DrawerQuickNav
            items={filteredReports}
            currentIndex={selectedReportIndex}
            onSelectIndex={(idx) => {
              if (filteredReports[idx]) setSelectedReportId(filteredReports[idx].id);
            }}
            getItemLabel={(item) => `${item.anonymizedCode || 'LPPM'} · ${item.policyBriefTitle || ''}`}
          />
          <div className="ui-case-drawer" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            {(() => {
              const r = selectedReport;
              const st = statusBadge(r.syncStatus, r.case?.isArchived);
              const categoryText = getReportCategory(r);
              const isFinalized = r.case?.isArchived || ['SYNCED_LPPM', 'TERSINKRON'].includes(r.syncStatus);
              return (
                <>
                  <div className="ui-case-drawer-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 6, background: 'rgba(242,238,227,0.16)', color: 'var(--txt-on-dark)' }}>
                            {r.anonymizedCode}
                          </span>
                          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: 'rgba(242,238,227,0.16)', color: 'var(--txt-on-dark)' }}>
                            {categoryText}
                          </span>
                          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: st.bg, color: st.color }}>
                            {st.label}
                          </span>
                        </div>
                        <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-on-dark)', lineHeight: 1.35 }}>
                          {r.policyBriefTitle}
                        </h2>
                        {(r.case?.code || r.case?.dossierNumber) && (
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 5 }}>
                            {r.case?.code || ''}{r.case?.dossierNumber ? ` · No. Dossier: ${r.case.dossierNumber}` : ''}
                          </div>
                        )}
                      </div>
                      <button type="button" onClick={() => setSelectedReportId('')} className="ui-case-drawer-close" aria-label="Tutup">
                        <X size={17} />
                      </button>
                    </div>
                  </div>

                  <div className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {r.syncStatus === 'PERLU_PERBAIKAN' && r.reviewNotes && (
                      <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--status-danger-bg)', border: '1.5px solid var(--status-danger-border)', color: 'var(--txt-danger)', fontSize: 'var(--fs-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 3 }}>
                            <AlertTriangle size={15} /> Catatan Perbaikan dari Sekretaris
                          </div>
                          <div>{r.reviewNotes}</div>
                        </div>
                        {canWrite && r.caseId && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedReportId('');
                              setActiveTab('CASES');
                              handleSelectCase(r.caseId);
                            }}
                            className="ui-table-detail-btn"
                          >
                            Perbaiki Sekarang <span className="ui-btn-action-dot" />
                          </button>
                        )}
                      </div>
                    )}

                    <div className="ui-task-tray">
                      <div className="ui-task-tray-head">
                        <span className="ui-task-tray-label">
                          <ClipboardList size={14} /> DOKUMEN KAJIAN &amp; POLICY BRIEF LPPM
                        </span>
                      </div>

                      <div className="ui-task-card">
                        <div className="ui-task-card-head">
                          <div className="ui-task-card-title">
                            <span className="ui-task-icon-box">1</span>
                            <span>Ringkasan Riset Anonim</span>
                          </div>
                        </div>
                        <div className="ui-task-card-body">
                          <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                            {r.researchSummary || '-'}
                          </div>
                        </div>
                      </div>

                      <div className="ui-task-card">
                        <div className="ui-task-card-head">
                          <div className="ui-task-card-title">
                            <span className="ui-task-icon-box">2</span>
                            <span>Draf Policy Brief / Rekomendasi</span>
                          </div>
                        </div>
                        <div className="ui-task-card-body">
                          <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                            {r.policyBriefDraft || '-'}
                          </div>
                        </div>
                      </div>

                      {isFinalized && r.caseId && (
                        <div className="ui-task-card">
                          <div className="ui-task-card-head">
                            <div className="ui-task-card-title">
                              <span className="ui-task-icon-box is-done">
                                <CheckCircle2 size={15} />
                              </span>
                              <span>Paket Dossier Anonim LPPM</span>
                            </div>
                            <TaskStatusBadge done doneLabel="Tersinkron" />
                          </div>
                          <div className="ui-task-card-body" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.5 }}>
                              Dossier perkara telah terarsip dan siap diunduh sebagai paket ZIP non-identitas untuk keperluan publikasi/akreditasi LPPM STHM.
                            </div>
                            <ZipDownloadButton
                              href={`/api/cases/${r.caseId}/dossier/download?type=dossier`}
                              defaultFileName={`Dossier_${r.case?.code || r.anonymizedCode || 'Perkara'}.zip`}
                              label="Unduh Dossier (ZIP)"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>,
        document.body
      )}

      {/* Slide-Over Drawer: Workspace Anonimisasi & Form LPPM */}
      {mounted && selectedCase && createPortal(
        <div className="ui-case-drawer-backdrop" onClick={() => !saving && !localPreview.open && setSelectedCaseId('')}>
          <DrawerQuickNav
            items={orderedCases}
            currentIndex={selectedCaseIndex}
            onSelectIndex={(idx) => {
              if (orderedCases[idx]) handleSelectCase(orderedCases[idx].id);
            }}
            getItemLabel={(item) => `${item.client?.name || 'Pemohon'} · ${item.code || ''}`}
            disabled={saving || localPreview.open}
          />
          <div className="ui-case-drawer" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="ui-case-drawer-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 6, background: 'rgba(242,238,227,0.16)', color: 'var(--txt-on-dark)' }}>
                      {selectedCase.code}
                    </span>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: 'rgba(242,238,227,0.16)', color: 'var(--txt-on-dark)' }}>
                      {selectedCase.categoryLabel}
                    </span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>{selectedCase.title}</h2>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark)', opacity: 0.88, marginTop: 4 }}>
                    Pemohon: <strong>{selectedCase.client?.name || '-'}</strong>
                  </div>
                </div>
                <button type="button" onClick={() => !saving && setSelectedCaseId('')} className="ui-case-drawer-close" aria-label="Tutup">
                  <X size={17} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {selectedCase.report?.syncStatus === 'PERLU_PERBAIKAN' && selectedCase.report?.reviewNotes && (
                <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--status-danger-bg)', border: '1.5px solid var(--status-danger-border)', color: 'var(--txt-danger)', fontSize: 'var(--fs-sm)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, marginBottom: 4 }}>
                    <AlertTriangle size={16} /> Catatan Perbaikan dari Sekretaris:
                  </div>
                  <div>{selectedCase.report.reviewNotes}</div>
                </div>
              )}

              {isSubmittedLocked && (
                <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--status-success-bg)', border: '1.5px solid var(--status-success-border)', color: 'var(--txt-success)', fontSize: 'var(--fs-sm)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
                  <span>
                    {selectedCase.isArchived || ['SYNCED_LPPM', 'TERSINKRON'].includes(currentReport?.syncStatus)
                      ? 'Dossier sudah di-ACC Sekretaris dan tersinkron ke LPPM STHM (terkunci).'
                      : 'Dokumen anonimisasi sudah dikirim ke Sekretaris untuk ACC & Dossier (terkunci sampai ada revisi).'}
                  </span>
                </div>
              )}

              <div className="ui-task-tray" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="ui-task-tray-label">
                  <span className="ui-task-tray-dot" />
                  TUGAS KLINIK HUKUM · ANONIMISASI &amp; SINKRONISASI LPPM
                </div>

                {/* Kartu 1: Berkas Perkara Asli */}
                <div className="ui-task-card">
                  <div className="ui-task-card-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="ui-task-icon-box">
                          <FileText size={15} />
                        </div>
                        <div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                            1. Berkas Perkara Asli ({selectedCase.rawDocuments.length} berkas)
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                            Unduh berkas non-KTP/SKTM untuk disamarkan identitasnya.
                          </div>
                        </div>
                      </div>
                      {selectedCase.rawDocuments.length > 0 && (
                        <ZipDownloadButton
                          href={`/api/cases/${selectedCase.id}/dossier/download?type=raw`}
                          defaultFileName={`Berkas_Perkara_${(selectedCase.code || selectedCase.id).replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`}
                          label="Unduh ZIP"
                          style={{ padding: '7px 12px', fontSize: 'var(--fs-xs)' }}
                        />
                      )}
                    </div>
                  </div>
                  <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {selectedCase.rawDocuments.length === 0 ? (
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>Tidak ada dokumen non-KTP/SKTM pada kasus ini.</div>
                    ) : (
                      selectedCase.rawDocuments.map((d) => (
                        <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
                          <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>{d.fileName}</span>
                          <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Kartu 2: Unggah Dokumen Hasil Anonimisasi */}
                <div className="ui-task-card">
                  <div className="ui-task-card-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="ui-task-icon-box">
                          <UploadCloud size={15} />
                        </div>
                        <div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                            2. Unggah Dokumen Hasil Anonimisasi
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                            Format PDF, DOCX, atau ZIP hasil penyamaran identitas klien.
                          </div>
                        </div>
                      </div>
                      <TaskStatusBadge
                        done={isSubmittedLocked || selectedCase.anonymizedDocuments.length > 0 || pickedFiles.length > 0}
                        pendingLabel="Perlu Aksi"
                        doneLabel="Siap"
                      />
                    </div>
                  </div>

                  <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {selectedCase.anonymizedDocuments.length > 0 && (
                      <div className="ui-file-uploaded-banner" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="ui-file-uploaded-badge">
                            <CheckCircle2 size={12} /> Terunggah ({selectedCase.anonymizedDocuments.length})
                          </span>
                          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-info)' }}>
                            Dokumen Anonimisasi Tersimpan di Sistem
                          </span>
                        </div>
                        {selectedCase.anonymizedDocuments.map((d) => (
                          <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '7px 10px', borderRadius: 8, background: 'var(--bg-card)', border: '1px solid var(--status-info-border)' }}>
                            <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-info)' }}>{d.fileName}</span>
                            <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                          </div>
                        ))}
                      </div>
                    )}

                    {!isSubmittedLocked && (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)' }}>Filter Format File:</span>
                          <select
                            value={uploadFormat}
                            disabled={saving}
                            onChange={(e) => setUploadFormat(e.target.value)}
                            style={{ padding: '6px 10px', borderRadius: 8, border: '1.5px solid var(--border-strong)', background: 'var(--bg-card)', color: 'var(--txt-primary)', fontSize: 'var(--fs-xs)', fontWeight: 600 }}
                          >
                            {Object.entries(ANON_UPLOAD_FORMATS).map(([key, cfg]) => (
                              <option key={key} value={key}>{cfg.label}</option>
                            ))}
                          </select>
                        </div>

                        <label
                          onDragOver={(e) => { e.preventDefault(); if (!saving) setDragging(true); }}
                          onDragLeave={(e) => { e.preventDefault(); setDragging(false); }}
                          onDrop={(e) => { e.preventDefault(); setDragging(false); if (!saving) processIncomingFiles(e.dataTransfer?.files); }}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            padding: '20px 16px',
                            borderRadius: 12,
                            border: `1.5px dashed ${dragging ? 'var(--brand-primary)' : 'var(--border-brand)'}`,
                            background: dragging ? 'var(--bg-tint-green)' : 'var(--bg-subtle)',
                            cursor: saving ? 'not-allowed' : 'pointer',
                            textAlign: 'center',
                          }}
                        >
                          <span style={{ width: 44, height: 44, borderRadius: 999, background: 'var(--bg-tint-green)', color: 'var(--txt-brand)', display: 'grid', placeItems: 'center', border: '1px solid var(--border-brand)' }}>
                            <UploadCloud size={22} />
                          </span>
                          <span style={{ padding: '7px 18px', borderRadius: 999, background: 'var(--brand-primary)', color: 'var(--txt-on-dark)', fontSize: 'var(--fs-xs)', fontWeight: 700 }}>
                            Jelajah
                          </span>
                          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                            atau tarik file <strong>{(ANON_UPLOAD_FORMATS[uploadFormat] || ANON_UPLOAD_FORMATS.ALL).label}</strong> ke sini
                          </span>
                          <input
                            type="file"
                            multiple
                            disabled={saving}
                            accept={(ANON_UPLOAD_FORMATS[uploadFormat] || ANON_UPLOAD_FORMATS.ALL).accept}
                            onChange={handleFilesChange}
                            style={{ display: 'none' }}
                          />
                        </label>
                      </>
                    )}

                    {pickedFiles.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {pickedFiles.map((item, idx) => {
                          const finalPreviewName = buildFinalFileName(item.customBase, item.ext, item.file.name);
                          return (
                            <div key={`${item.file.name}-${idx}`} style={{ padding: '10px 12px', borderRadius: 9, background: 'var(--status-info-bg)', border: '1.5px solid var(--status-info-border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                              <UploadFileNameInput
                                baseName={item.customBase}
                                ext={item.ext}
                                disabled={isSubmittedLocked || saving}
                                onChange={(val) => updatePickedFileName(idx, val)}
                                label={`Berkas ${idx + 1} sebelum diunggah`}
                              />
                              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                                {item.previewUrl && (
                                  <button
                                    type="button"
                                    className="ui-preview-btn"
                                    onClick={() => setLocalPreview({ open: true, url: item.previewUrl, name: finalPreviewName })}
                                  >
                                    <Eye size={13} /> Preview
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={isSubmittedLocked || saving}
                                  onClick={() => removePickedFile(idx)}
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 7, border: '1.5px solid var(--status-danger-border)', background: 'var(--status-danger-bg)', color: 'var(--txt-danger)', fontSize: 'var(--fs-xs)', fontWeight: 700, cursor: 'pointer' }}
                                >
                                  <Trash2 size={13} /> Hapus
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Kartu 3: Form Kajian LPPM & Kirim */}
                <div className="ui-task-card">
                  <div className="ui-task-card-head">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="ui-task-icon-box">
                          <Send size={15} />
                        </div>
                        <div>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                            3. Data Riset Anonim &amp; Kirim ke Sekretaris
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                            Lengkapi ringkasan anonim &amp; policy brief untuk LPPM STHM.
                          </div>
                        </div>
                      </div>
                      <TaskStatusBadge done={isSubmittedLocked} pendingLabel="Perlu Aksi" doneLabel="Terkirim" />
                    </div>
                  </div>

                  <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                    <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Kode Anonim (opsional, contoh: ANON-2026-001)
                      <input disabled={isSubmittedLocked || saving} placeholder="Kosongkan untuk kode otomatis" value={anonymizedCode} onChange={(e) => setAnonymizedCode(e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
                    </label>
                    <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Judul Kajian / Policy Brief LPPM
                      <input required disabled={isSubmittedLocked || saving} placeholder="Masukkan judul kajian..." value={policyBriefTitle} onChange={(e) => setPolicyBriefTitle(e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
                    </label>
                    <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Ringkasan Data Riset Anonim
                      <textarea required disabled={isSubmittedLocked || saving} rows={3} placeholder="Pastikan seluruh nama/NIK/identitas klien telah disamarkan..." value={researchSummary} onChange={(e) => setResearchSummary(e.target.value)} style={{ ...inputStyle, marginTop: 4, lineHeight: 1.5 }} />
                    </label>
                    <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Draf Policy Brief / Catatan Anonimisasi
                      <textarea required disabled={isSubmittedLocked || saving} rows={3} placeholder="Tuliskan draf policy brief untuk LPPM STHM..." value={policyBriefDraft} onChange={(e) => setPolicyBriefDraft(e.target.value)} style={{ ...inputStyle, marginTop: 4, lineHeight: 1.5 }} />
                    </label>

                    <button
                      type="submit"
                      disabled={saving || isSubmittedLocked}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        padding: '12px 18px',
                        borderRadius: 10,
                        border: 'none',
                        background: isSubmittedLocked ? '#9CA8A2' : 'var(--brand-primary)',
                        color: 'var(--txt-on-dark)',
                        fontSize: 'var(--fs-sm)',
                        fontWeight: 700,
                        cursor: isSubmittedLocked ? 'not-allowed' : saving ? 'wait' : 'pointer',
                      }}
                    >
                      <Send size={16} />
                      {isSubmittedLocked
                        ? 'Sudah Dikirim ke Sekretaris'
                        : saving
                        ? 'Mengirim ke Sekretaris...'
                        : 'Kirim ke Sekretaris untuk ACC & Dossier'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      <FilePreviewModal
        open={localPreview.open}
        onClose={() => setLocalPreview({ open: false, url: '', name: '' })}
        fileUrl={localPreview.url}
        fileName={localPreview.name || 'Preview.pdf'}
      />
    </div>
  );
}
