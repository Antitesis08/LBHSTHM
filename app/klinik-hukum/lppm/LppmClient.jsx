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
    return { label: 'Tersinkron LPPM', bg: '#ECFDF3', color: 'var(--txt-success)', border: '#A7D7B8' };
  }
  if (syncStatus === 'PERLU_PERBAIKAN') {
    return { label: 'Perlu Perbaikan', bg: '#FEF2F2', color: 'var(--txt-danger)', border: '#FCA5A5' };
  }
  if (syncStatus === 'MENUNGGU_VERIFIKASI_SEKRETARIS') {
    return { label: 'Menunggu ACC Sekretaris', bg: '#F2F7F5', color: 'var(--txt-brand)', border: '#C3D6CE' };
  }
  return { label: 'Siap Anonimisasi', bg: '#FDF8EC', color: 'var(--txt-warning)', border: '#E5D2A3' };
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
    if (!selectedCaseId) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving && !localPreview.open) setSelectedCaseId('');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCaseId, saving, localPreview.open]);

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
    border: '1.5px solid #C8BBAE',
    fontSize: 'var(--fs-sm)',
    fontWeight: 400,
    background: isSubmittedLocked ? '#F4F1E8' : '#FFFFFF',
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
                        background: isOpen ? '#FBF8F3' : '#FFFFFF',
                        border: 'none',
                        borderBottom: isOpen ? '1px solid #DFDAD0' : 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                        <span style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #D4CEC2', background: '#FFFFFF', display: 'grid', placeItems: 'center', color: 'var(--txt-brand)', flexShrink: 0 }}>
                          {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                        </span>
                        <span style={{ width: 34, height: 34, borderRadius: 9, background: '#1F4E42', color: 'var(--txt-on-dark)', fontSize: 'var(--fs-xs)', fontWeight: 700, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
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
                        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, padding: '4px 10px', borderRadius: 7, background: '#1F4E42', color: 'var(--txt-on-dark)' }}>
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
                              return (
                                <tr key={c.id}>
                                  <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--txt-muted)' }}>{cIdx + 1}</td>
                                  <td>
                                    <span style={{ display: 'inline-block', fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#F4EFE4', color: 'var(--txt-warning)', marginBottom: 4 }}>
                                      {c.code}
                                    </span>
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
          {reports.length === 0 ? (
            <div className="ui-card" style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--txt-muted)' }}>
              Belum ada berkas kasus yang dianonimisasi dan dikirim ke Sekretaris.
            </div>
          ) : (
            reports.map((r, idx) => {
              const st = statusBadge(r.syncStatus, r.case?.isArchived);
              const categoryText =
                r.case?.categoryLabel ||
                (r.caseCategory?.toLowerCase().includes('non')
                  ? 'Non-Litigasi'
                  : r.caseCategory?.toLowerCase().includes('litigasi')
                  ? 'Litigasi'
                  : r.caseCategory);
              const isFinalized = r.case?.isArchived || ['SYNCED_LPPM', 'TERSINKRON'].includes(r.syncStatus);
              return (
                <div key={r.id} className="ui-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 6 }}>
                        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 6, background: '#1F4E42', color: 'var(--txt-on-dark)' }}>
                          #{idx + 1} · {r.anonymizedCode}
                        </span>
                        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 6, background: '#F2F7F5', color: 'var(--txt-brand)', border: '1px solid #C3D6CE' }}>
                          {categoryText}
                        </span>
                        {r.case?.code && (
                          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '2px 9px', borderRadius: 6, background: '#F4EFE4', color: 'var(--txt-warning)' }}>
                            {r.case.code} {r.case.dossierNumber ? `· ${r.case.dossierNumber}` : ''}
                          </span>
                        )}
                      </div>
                      <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>{r.policyBriefTitle}</h3>
                    </div>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '4px 11px', borderRadius: 999, background: st.bg, color: st.color, border: `1px solid ${st.border}`, whiteSpace: 'nowrap' }}>
                      {st.label}
                    </span>
                  </div>

                  {r.syncStatus === 'PERLU_PERBAIKAN' && r.reviewNotes && (
                    <div style={{ padding: '10px 14px', borderRadius: 9, background: '#FEF2F2', border: '1px solid #FCA5A5', color: 'var(--txt-danger)', fontSize: 'var(--fs-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <strong>Catatan Sekretaris:</strong> {r.reviewNotes}
                      </div>
                      {canWrite && r.caseId && (
                        <button
                          type="button"
                          onClick={() => {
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

                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)', lineHeight: 1.55 }}>
                    <strong>Ringkasan Riset Anonim:</strong> {r.researchSummary}
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', background: '#FAF8F2', border: '1px solid #ECE7DC', padding: 12, borderRadius: 9, whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
                    <strong>Draf Policy Brief:</strong>{'\n'}
                    {r.policyBriefDraft}
                  </div>

                  {isFinalized && r.caseId && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <ZipDownloadButton
                        href={`/api/cases/${r.caseId}/dossier/download?type=dossier`}
                        defaultFileName={`Dossier_${r.case?.code || r.anonymizedCode || 'Perkara'}.zip`}
                        label="Unduh Dossier (ZIP)"
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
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
                <div style={{ padding: '12px 14px', borderRadius: 10, background: '#FEF2F2', border: '1.5px solid #FCA5A5', color: 'var(--txt-danger)', fontSize: 'var(--fs-sm)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, marginBottom: 4 }}>
                    <AlertTriangle size={16} /> Catatan Perbaikan dari Sekretaris:
                  </div>
                  <div>{selectedCase.report.reviewNotes}</div>
                </div>
              )}

              {isSubmittedLocked && (
                <div style={{ padding: '12px 14px', borderRadius: 10, background: '#ECFDF3', border: '1.5px solid #A7D7B8', color: 'var(--txt-success)', fontSize: 'var(--fs-sm)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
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
                        <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '8px 10px', borderRadius: 8, background: '#FAF8F2', border: '1px solid #ECE7DC' }}>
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
                      <div style={{ padding: 12, borderRadius: 9, background: '#ECFDF3', border: '1px solid #A7D7B8', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-success)' }}>
                          Sudah Terunggah ({selectedCase.anonymizedDocuments.length}):
                        </div>
                        {selectedCase.anonymizedDocuments.map((d) => (
                          <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '7px 10px', borderRadius: 8, background: '#FFFFFF', border: '1px solid #C3E6CE' }}>
                            <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>{d.fileName}</span>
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
                            style={{ padding: '6px 10px', borderRadius: 8, border: '1.5px solid #C8BBAE', background: '#FFFFFF', color: 'var(--txt-primary)', fontSize: 'var(--fs-xs)', fontWeight: 600 }}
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
                            border: `1.5px dashed ${dragging ? '#1F4E42' : '#8EB1A3'}`,
                            background: dragging ? '#E6F0EC' : '#FAF8F2',
                            cursor: saving ? 'not-allowed' : 'pointer',
                            textAlign: 'center',
                          }}
                        >
                          <span style={{ width: 44, height: 44, borderRadius: 999, background: '#E6F0EC', color: 'var(--txt-brand)', display: 'grid', placeItems: 'center', border: '1px solid #B5CEC4' }}>
                            <UploadCloud size={22} />
                          </span>
                          <span style={{ padding: '7px 18px', borderRadius: 999, background: '#1F4E42', color: 'var(--txt-on-dark)', fontSize: 'var(--fs-xs)', fontWeight: 700 }}>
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
                            <div key={`${item.file.name}-${idx}`} style={{ padding: '10px 12px', borderRadius: 9, background: '#FAF8F2', border: '1px solid #DFDAD0', display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 7, border: '1.5px solid #FCA5A5', background: '#FEF2F2', color: 'var(--txt-danger)', fontSize: 'var(--fs-xs)', fontWeight: 700, cursor: 'pointer' }}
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
                        background: isSubmittedLocked ? '#9CA8A2' : '#1F4E42',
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
