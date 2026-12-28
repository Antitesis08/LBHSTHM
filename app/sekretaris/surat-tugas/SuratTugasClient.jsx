'use client';

import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  Download,
  Search,
  ChevronDown,
  ChevronRight,
  X,
  Lock,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import { showValidationAlert } from '../../../lib/inputSanitizer';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../../lib/fileLimits';
import { splitFileName, buildFinalFileName, renameFileObject } from '../../../lib/fileNameHelper';
import InlineNotice from '../../../src/components/InlineNotice';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import UploadFileNameInput from '../../../src/components/UploadFileNameInput';
import PdfDropzoneInput from '../../../src/components/PdfDropzoneInput';
import DrawerQuickNav from '../../../src/components/DrawerQuickNav';
import TaskStatusBadge from '../../../src/components/TaskStatusBadge';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function SuratTugasClient({ cases = [] }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [userFilter, setUserFilter] = useState('ALL');
  const [onlyPending, setOnlyPending] = useState(false);
  const [expandedClients, setExpandedClients] = useState({});

  const [selectedCase, setSelectedCase] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfBaseName, setPdfBaseName] = useState('');
  const [pdfExt, setPdfExt] = useState('.pdf');
  const [draftPreviewUrl, setDraftPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [sprinMsg, setSprinMsg] = useState({ type: '', text: '' });
  const [showReplaceSprin, setShowReplaceSprin] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedCase) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) setSelectedCase(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCase, loading]);

  const showSprinMsg = (type, text) => {
    setSprinMsg({ type, text });
    if (text) setTimeout(() => setSprinMsg({ type: '', text: '' }), 5000);
  };

  useEffect(() => {
    if (!pdfFile) {
      setDraftPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(pdfFile);
    setDraftPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pdfFile]);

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
      const hasSprin = Boolean(c.powerOfAttorneyUrl);
      if (statusFilter === 'PENDING' && hasSprin) return false;
      if (statusFilter === 'SENT' && !hasSprin) return false;
      const clientKey = c.client?.id || c.client?.name || 'unknown';
      if (userFilter !== 'ALL' && clientKey !== userFilter) return false;
      if (onlyPending && (hasSprin || !c.hasCompletedGelarKasus)) return false;
      if (!q) return true;
      const hay = `${c.code || ''} ${c.title || ''} ${c.client?.name || ''} ${c.sprinNumber || ''}`.toLowerCase();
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
      if (!c.powerOfAttorneyUrl && c.hasCompletedGelarKasus) g.pendingCount += 1;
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

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setPdfFile(null);
      setPdfBaseName('');
      setPdfExt('.pdf');
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      const errMsg = 'File Surat Perintah (SPRIN) wajib berformat PDF (.pdf).';
      showValidationAlert(errMsg);
      showSprinMsg('error', errMsg);
      e.target.value = '';
      setPdfFile(null);
      setPdfBaseName('');
      setPdfExt('.pdf');
      return;
    }
    const sizeErr = validateClientFileSize(file, { kind: 'document' });
    if (sizeErr) {
      showValidationAlert(sizeErr);
      showSprinMsg('error', sizeErr);
      e.target.value = '';
      setPdfFile(null);
      setPdfBaseName('');
      setPdfExt('.pdf');
      return;
    }
    setSprinMsg({ type: '', text: '' });
    const parts = splitFileName(file.name, '.pdf');
    setPdfFile(file);
    setPdfBaseName(parts.baseName);
    setPdfExt(parts.ext || '.pdf');
  };

  const handleSelect = (c) => {
    setSelectedCase(c);
    setPdfFile(null);
    setPdfBaseName('');
    setPdfExt('.pdf');
    setSprinMsg({ type: '', text: '' });
    setShowReplaceSprin(false);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedCase || !pdfFile) {
      showSprinMsg('error', 'Pilih file PDF Surat Perintah / Surat Kuasa terlebih dahulu.');
      return;
    }

    setLoading(true);
    setSprinMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.set('file', renameFileObject(pdfFile, pdfBaseName));

      const res = await fetch(`/api/cases/${selectedCase.id}/surat-tugas`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim PDF Surat Perintah (SPRIN).');

      showSprinMsg('success', data.message);
      setSelectedCase((prev) =>
        prev ? { ...prev, powerOfAttorneyUrl: data.case.powerOfAttorneyUrl } : prev
      );
      setPdfFile(null);
      setPdfBaseName('');
      setPdfExt('.pdf');
      setShowReplaceSprin(false);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      showSprinMsg('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const previewUrl = selectedCase?.powerOfAttorneyUrl
    ? selectedCase.powerOfAttorneyUrl.startsWith('/') || selectedCase.powerOfAttorneyUrl.startsWith('http')
      ? selectedCase.powerOfAttorneyUrl
      : `/${selectedCase.powerOfAttorneyUrl}`
    : '';

  const pendingUploadCount = cases.filter((c) => !c.powerOfAttorneyUrl && c.hasCompletedGelarKasus).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Surat Perintah (SPRIN)' },
        ]}
        backHref="/sekretaris/dashboard"
      />

      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Pengiriman Surat Perintah (SPRIN)</h1>
          <p className="cust-page-sub">
            Unggah dan kirim PDF Surat Perintah (SPRIN) bertanda tangan Ketua STHM ke Kepala LKBH (maks. {MAX_DOCUMENT_SIZE_MB} MB).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {pendingUploadCount > 0 && (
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
              <AlertCircle size={14} /> {pendingUploadCount} Siap Upload SPRIN
            </span>
          )}
          <a
            href="/templates/Template_Surat_Tugas_SPRIN_LKBH_STHM.docx"
            download
            className="btn-primary"
            style={{ textDecoration: 'none' }}
          >
            <Download size={15} /> Template SPRIN (.docx)
          </a>
        </div>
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
            placeholder="Cari kode perkara, judul, pemohon, atau nomor SPRIN..."
          />
        </div>
        <select
          className="ui-filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">Semua Status ({cases.length})</option>
          <option value="PENDING">Belum Upload PDF</option>
          <option value="SENT">PDF Terkirim</option>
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
          {pendingUploadCount > 0 && <span className="portal-action-pill-dot" aria-hidden="true" />}
          Perlu Aksi Saja ({pendingUploadCount})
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
          Belum ada perkara terverifikasi yang membutuhkan Surat Perintah (SPRIN).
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
                          <th style={{ width: 185 }}>Petugas</th>
                          <th style={{ width: 170 }}>Status SPRIN</th>
                          <th style={{ width: 155, textAlign: 'center' }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.cases.map((c, cIdx) => {
                          const hasSprin = Boolean(c.powerOfAttorneyUrl);
                          const readyToUpload = !hasSprin && c.hasCompletedGelarKasus;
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
                                {c.consultant?.user?.name ? (
                                  <span
                                    style={{
                                      display: 'inline-block',
                                      padding: '4px 10px',
                                      borderRadius: 8,
                                      background: 'var(--status-success-bg)',
                                      color: 'var(--txt-success)',
                                      border: '1px solid var(--status-success-border)',
                                      fontSize: 'var(--fs-xs)',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {c.consultant.user.name}
                                  </span>
                                ) : (
                                  <span
                                    style={{
                                      display: 'inline-block',
                                      padding: '4px 10px',
                                      borderRadius: 8,
                                      background: 'var(--status-warning-bg)',
                                      color: 'var(--txt-warning)',
                                      border: '1px solid var(--status-warning-border)',
                                      fontSize: 'var(--fs-xs)',
                                      fontWeight: 600,
                                    }}
                                  >
                                    Belum ditugaskan
                                  </span>
                                )}
                              </td>
                              <td>
                                {hasSprin ? (
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 5,
                                      padding: '4px 10px',
                                      borderRadius: 999,
                                      fontSize: 'var(--fs-xs)',
                                      fontWeight: 700,
                                      background: 'var(--status-success-bg)',
                                      color: 'var(--txt-success)',
                                      border: '1px solid var(--status-success-border)',
                                    }}
                                  >
                                    PDF Terkirim
                                  </span>
                                ) : !c.hasCompletedGelarKasus ? (
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 5,
                                      padding: '4px 10px',
                                      borderRadius: 999,
                                      fontSize: 'var(--fs-xs)',
                                      fontWeight: 700,
                                      background: 'var(--bg-subtle)',
                                      color: 'var(--txt-muted)',
                                      border: '1px solid var(--border-subtle)',
                                    }}
                                  >
                                    <Lock size={12} /> Tunggu Gelar Kasus
                                  </span>
                                ) : (
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 5,
                                      padding: '4px 10px',
                                      borderRadius: 999,
                                      fontSize: 'var(--fs-xs)',
                                      fontWeight: 700,
                                      background: 'var(--status-warning-bg)',
                                      color: 'var(--txt-warning)',
                                      border: '1px solid var(--status-warning-border)',
                                    }}
                                  >
                                    Belum Upload PDF
                                  </span>
                                )}
                              </td>
                              <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                <button
                                  type="button"
                                  onClick={() => handleSelect(c)}
                                  className="ui-table-detail-btn"
                                  title={readyToUpload ? 'Perlu Aksi: Upload SPRIN' : 'Lihat Detail'}
                                >
                                  {readyToUpload ? 'Upload SPRIN' : 'Detail'}
                                  {readyToUpload && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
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
          onClick={() => !loading && setSelectedCase(null)}
        >
          <DrawerQuickNav
            items={orderedCases}
            currentIndex={selectedCaseIndex}
            onSelectIndex={(idx) => {
              const next = orderedCases[idx];
              if (next) handleSelect(next);
            }}
            getItemLabel={(item) => `${item.client?.name || 'Pemohon'} · ${item.code || ''}`}
            disabled={loading}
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
                      {selectedCase.powerOfAttorneyUrl ? 'SPRIN Terkirim' : 'Menunggu Upload SPRIN'}
                    </span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-on-dark)', lineHeight: 1.35 }}>
                    {selectedCase.title}
                  </h2>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark)', opacity: 0.88, marginTop: 4 }}>
                    Pemohon: <strong>{selectedCase.client?.name || '-'}</strong> · Petugas: <strong>{selectedCase.consultant?.user?.name || 'Belum ditugaskan'}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !loading && setSelectedCase(null)}
                  aria-label="Tutup panel"
                  className="ui-case-drawer-close"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Drawer Body */}
            <div className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {previewUrl && (
                <div className="ui-file-uploaded-banner">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1, flexWrap: 'wrap' }}>
                    <span className="ui-file-uploaded-badge">
                      <CheckCircle2 size={12} /> Terkirim
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-info)' }}>
                        PDF Surat Perintah (SPRIN) Terkirim
                      </div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-info)', opacity: 0.85 }}>
                        {selectedCase.sprinNumber || 'Dokumen SPRIN Resmi'}
                      </div>
                    </div>
                  </div>
                  <FileActionButtons
                    fileUrl={previewUrl}
                    fileName={`Surat_Perintah_${selectedCase.code}.pdf`}
                    previewLabel="Preview"
                    downloadLabel="Unduh PDF"
                  />
                </div>
              )}

              {!selectedCase.hasCompletedGelarKasus ? (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    background: 'var(--status-warning-bg)',
                    border: '1.5px solid var(--status-warning-border)',
                    color: 'var(--txt-warning)',
                    fontSize: 'var(--fs-sm)',
                    lineHeight: 1.6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 6 }}>
                    <Lock size={16} /> Tahapan Surat Perintah (SPRIN) Terkunci
                  </div>
                  Perkara ini belum menyelesaikan fase <strong>Rapat Gelar Kasus</strong>. Pastikan jadwal Gelar Kasus telah dilaksanakan, PDF Legal Opinion bertanda tangan Ketua STHM diunggah, dan Kepala LKBH telah menyebarkan Legal Opinion terlebih dahulu.
                </div>
              ) : (
                <div className="ui-task-tray">
                  <div className="ui-task-tray-head">
                    <div className="ui-task-tray-label">
                      <span className="ui-task-tray-dot" />
                      TUGAS SEKRETARIS · UNGGAH PDF SURAT PERINTAH (SPRIN)
                    </div>
                    <a
                      href="/templates/Template_Surat_Tugas_SPRIN_LKBH_STHM.docx"
                      download
                      className="ui-preview-btn"
                      style={{ padding: '6px 12px', fontSize: 'var(--fs-xs)', textDecoration: 'none' }}
                    >
                      <Download size={13} /> Download Template SPRIN (.docx)
                    </a>
                  </div>
                  <div className="ui-task-card">
                    <div className="ui-task-card-head">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', width: '100%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="ui-task-icon-box">
                            <UploadCloud size={15} />
                          </div>
                          <div>
                            <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                              {previewUrl ? 'Perbarui PDF Surat Perintah (SPRIN)' : 'Unggah PDF Surat Perintah (SPRIN)'}
                            </div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                              Format PDF bertanda tangan Ketua STHM (maks. {MAX_DOCUMENT_SIZE_MB} MB)
                            </div>
                          </div>
                        </div>
                        <TaskStatusBadge done={Boolean(previewUrl)} pendingLabel="Perlu Aksi" doneLabel="Terkirim" />
                      </div>
                    </div>
                    {previewUrl && !showReplaceSprin ? (
                      <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="ui-file-replace-box">
                          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.5 }}>
                            PDF SPRIN sudah terkirim ke Kepala LKBH. Perlu mengunggah file perbaikan?
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowReplaceSprin(true)}
                            className="btn-secondary"
                            style={{ padding: '7px 13px', fontSize: 'var(--fs-xs)', display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
                          >
                            <RotateCcw size={13} /> Ganti / Perbarui PDF SPRIN
                          </button>
                        </div>
                        <InlineNotice notice={sprinMsg} style={{ margin: 0 }} />
                      </div>
                    ) : (
                      <form onSubmit={handleUpload} className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <PdfDropzoneInput
                          file={pdfFile}
                          onChange={handleFileChange}
                          disabled={loading}
                          required={true}
                          title="Klik untuk memilih PDF Surat Perintah (SPRIN)"
                          subtitle={`Format PDF bertanda tangan Ketua STHM · Maksimal ${MAX_DOCUMENT_SIZE_MB} MB`}
                        />

                        {pdfFile && (
                          <div
                            style={{
                              padding: '12px 14px',
                              borderRadius: 10,
                              background: 'var(--bg-subtle)',
                              border: '1px solid var(--border-subtle)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10,
                            }}
                          >
                            <UploadFileNameInput
                              baseName={pdfBaseName}
                              ext={pdfExt}
                              disabled={loading}
                              onChange={setPdfBaseName}
                              label="Nama File sebelum diunggah"
                            />
                            {draftPreviewUrl && (
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  flexWrap: 'wrap',
                                  gap: 10,
                                  paddingTop: 10,
                                  borderTop: '1px dashed var(--border-subtle)',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-info)', minWidth: 0 }}>
                                  <FileText size={15} />
                                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {buildFinalFileName(pdfBaseName, pdfExt, pdfFile.name)} ({Math.max(1, Math.round(pdfFile.size / 1024))} KB)
                                  </span>
                                </div>
                                <FileActionButtons
                                  fileUrl={draftPreviewUrl}
                                  fileName={buildFinalFileName(pdfBaseName, pdfExt, pdfFile.name)}
                                  previewLabel="Preview Draft"
                                  downloadLabel="Unduh"
                                />
                              </div>
                            )}
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                          <button
                            type="submit"
                            disabled={loading || !pdfFile}
                            style={{
                              flex: 1,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 8,
                              padding: '11px 18px',
                              borderRadius: 10,
                              border: 'none',
                              background: loading || !pdfFile ? '#9CA8A2' : 'var(--brand-primary)',
                              color: 'var(--txt-on-dark)',
                              fontSize: 'var(--fs-sm)',
                              fontWeight: 700,
                              cursor: loading || !pdfFile ? 'not-allowed' : 'pointer',
                            }}
                          >
                            <UploadCloud size={16} />
                            {loading
                              ? 'Mengirim...'
                              : previewUrl
                              ? 'Perbarui & Kirim Ulang PDF ke Kepala LKBH'
                              : 'Kirim PDF Surat Perintah (SPRIN) ke Kepala LKBH'}
                          </button>
                          {previewUrl && (
                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => {
                                setShowReplaceSprin(false);
                                setPdfFile(null);
                                setPdfBaseName('');
                              }}
                              className="btn-secondary"
                              style={{ padding: '10px 16px', fontSize: 'var(--fs-sm)' }}
                            >
                              Batal
                            </button>
                          )}
                        </div>

                        <InlineNotice notice={sprinMsg} style={{ margin: 0 }} />
                      </form>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
