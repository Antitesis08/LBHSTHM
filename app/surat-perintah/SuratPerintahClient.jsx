'use client';

import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import {
  FileCheck,
  FileText,
  Search,
  Lock,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  UploadCloud,
  Download,
  Send,
  ChevronRight,
  ChevronDown,
  Eye,
  X,
  Printer,
} from 'lucide-react';
import PageBreadcrumbs from '../../src/components/PageBreadcrumbs';
import FileActionButtons from '../../src/components/FileActionButtons';
import PdfDropzoneInput from '../../src/components/PdfDropzoneInput';
import UploadFileNameInput from '../../src/components/UploadFileNameInput';
import DrawerQuickNav from '../../src/components/DrawerQuickNav';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
import { showToast } from '../../src/components/GlobalToast';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../lib/fileLimits';
import { splitFileName, buildFinalFileName } from '../../lib/fileNameHelper';

const STATUS_META = {
  BELUM_DIAJUKAN: {
    label: 'Belum Diajukan',
    bg: 'var(--bg-subtle)',
    color: 'var(--txt-secondary)',
    border: 'var(--border-strong)',
  },
  MENUNGGU_ACC_KEPALA: {
    label: 'Menunggu ACC Kepala',
    bg: 'var(--status-warning-bg)',
    color: 'var(--txt-warning)',
    border: 'var(--status-warning-border)',
  },
  PERLU_REVISI: {
    label: 'Perlu Revisi',
    bg: 'var(--status-danger-bg)',
    color: 'var(--txt-danger)',
    border: 'var(--status-danger-border)',
  },
  MENUNGGU_TTD_STHM: {
    label: 'Menunggu TTD Ketua STHM',
    bg: 'var(--status-info-bg)',
    color: 'var(--txt-info)',
    border: 'var(--status-info-border)',
  },
  FINAL_TERBIT: {
    label: 'Final Terbit',
    bg: 'var(--status-success-bg)',
    color: 'var(--txt-success)',
    border: 'var(--status-success-border)',
  },
};

const FILTER_TABS = [
  { key: 'ALL', label: 'Semua' },
  { key: 'ACTION', label: 'Perlu Aksi' },
  { key: 'BELUM_DIAJUKAN', label: 'Belum Diajukan' },
  { key: 'MENUNGGU_ACC_KEPALA', label: 'Menunggu ACC Kepala' },
  { key: 'PERLU_REVISI', label: 'Perlu Revisi' },
  { key: 'MENUNGGU_TTD_STHM', label: 'Menunggu TTD Ketua STHM' },
  { key: 'FINAL_TERBIT', label: 'Final Terbit' },
];

function formatDateTime(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

function getEffectiveStatus(c) {
  if (c.powerOfAttorneyUrl) return 'FINAL_TERBIT';
  return c.sprinStatus || 'BELUM_DIAJUKAN';
}

function needsActionForRole(c, role) {
  const st = getEffectiveStatus(c);
  if (role === 'SEKRETARIS') {
    return c.hasCompletedGelarKasus && (st === 'BELUM_DIAJUKAN' || st === 'PERLU_REVISI');
  }
  if (role === 'KEPALA_LKBH') {
    return st === 'MENUNGGU_ACC_KEPALA' || st === 'MENUNGGU_TTD_STHM';
  }
  return false;
}

function getStepIndex(st) {
  if (st === 'FINAL_TERBIT') return 4;
  if (st === 'MENUNGGU_TTD_STHM') return 3;
  if (st === 'MENUNGGU_ACC_KEPALA') return 2;
  return 1;
}

export default function SuratPerintahClient({ initialCases = [], role }) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [cases, setCases] = useState(initialCases);
  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [userFilter, setUserFilter] = useState('ALL');
  const [onlyPending, setOnlyPending] = useState(false);
  const [expandedClients, setExpandedClients] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedId) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedId, loading]);

  // Sekretaris draft submission form
  const [sprinNumberInput, setSprinNumberInput] = useState('');
  const [draftFile, setDraftFile] = useState(null);
  const [draftBaseName, setDraftBaseName] = useState('');
  const [draftExt, setDraftExt] = useState('.pdf');
  const [draftPreviewUrl, setDraftPreviewUrl] = useState('');

  // Kepala LKBH revision form
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [revisionNotes, setRevisionNotes] = useState('');

  // Kepala LKBH final signed PDF form
  const [finalFile, setFinalFile] = useState(null);
  const [finalBaseName, setFinalBaseName] = useState('');
  const [finalExt, setFinalExt] = useState('.pdf');
  const [finalPreviewUrl, setFinalPreviewUrl] = useState('');
  const [showReplaceFinal, setShowReplaceFinal] = useState(false);

  useEffect(() => {
    setCases(initialCases);
  }, [initialCases]);

  useEffect(() => {
    if (!draftFile) {
      setDraftPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(draftFile);
    setDraftPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [draftFile]);

  useEffect(() => {
    if (!finalFile) {
      setFinalPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(finalFile);
    setFinalPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [finalFile]);

  const selectedCase = useMemo(
    () => cases.find((c) => c.id === selectedId) || null,
    [cases, selectedId]
  );

  const openCase = (c) => {
    setSelectedId(c.id);
    setSprinNumberInput(c.sprinNumber || '');
    setDraftFile(null);
    setDraftBaseName('');
    setDraftExt('.pdf');
    setShowRevisionForm(false);
    setRevisionNotes('');
    setFinalFile(null);
    setFinalBaseName('');
    setFinalExt('.pdf');
    setShowReplaceFinal(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackToList = () => {
    if (loading) return;
    setSelectedId(null);
  };

  const actionCount = useMemo(
    () => cases.filter((c) => needsActionForRole(c, role)).length,
    [cases, role]
  );

  const counts = useMemo(() => {
    const summary = {
      ALL: cases.length,
      ACTION: actionCount,
      BELUM_DIAJUKAN: 0,
      MENUNGGU_ACC_KEPALA: 0,
      PERLU_REVISI: 0,
      MENUNGGU_TTD_STHM: 0,
      FINAL_TERBIT: 0,
    };
    for (const c of cases) {
      const st = getEffectiveStatus(c);
      if (typeof summary[st] === 'number') summary[st] += 1;
    }
    return summary;
  }, [cases, actionCount]);

  const userOptions = useMemo(() => {
    const map = new Map();
    for (const c of cases) {
      const name = c.clientName || 'Pemohon Umum';
      const key = c.clientId || name;
      if (!map.has(key)) map.set(key, { key, name, count: 0 });
      map.get(key).count += 1;
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      const st = getEffectiveStatus(c);
      if (onlyPending && !needsActionForRole(c, role)) return false;
      if (statusFilter === 'ACTION' && !needsActionForRole(c, role)) return false;
      if (statusFilter !== 'ALL' && statusFilter !== 'ACTION' && st !== statusFilter) return false;
      const clientKey = c.clientId || c.clientName || 'Pemohon Umum';
      if (userFilter !== 'ALL' && clientKey !== userFilter) return false;
      if (!q) return true;
      const hay = `${c.code || ''} ${c.title || ''} ${c.clientName || ''} ${c.sprinNumber || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [cases, search, statusFilter, userFilter, onlyPending, role]);

  const groupedClients = useMemo(() => {
    const map = new Map();
    for (const c of filteredCases) {
      const name = c.clientName || 'Pemohon Umum';
      const key = c.clientId || name;
      if (!map.has(key)) {
        map.set(key, { key, name, items: [], pendingCount: 0 });
      }
      const g = map.get(key);
      g.items.push(c);
      if (needsActionForRole(c, role)) g.pendingCount += 1;
    }
    return Array.from(map.values());
  }, [filteredCases, role]);

  const orderedCases = useMemo(() => groupedClients.flatMap((g) => g.items), [groupedClients]);
  const selectedCaseIndex = useMemo(
    () => (selectedId ? orderedCases.findIndex((c) => c.id === selectedId) : -1),
    [orderedCases, selectedId]
  );

  const isAutoExpand = Boolean(search.trim()) || statusFilter !== 'ALL' || userFilter !== 'ALL' || onlyPending;
  const hasActiveFilters = isAutoExpand;
  const allExpanded =
    groupedClients.length > 0 && groupedClients.every((g) => isAutoExpand || Boolean(expandedClients[g.key]));

  const toggleClient = (key) => {
    setExpandedClients((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAllGroups = () => {
    if (allExpanded) {
      setExpandedClients({});
    } else {
      const next = {};
      for (const g of groupedClients) next[g.key] = true;
      setExpandedClients(next);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setUserFilter('ALL');
    setOnlyPending(false);
  };

  const mergeUpdatedCase = (updatedCase) => {
    if (!updatedCase?.id) return;
    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== updatedCase.id) return item;
        return {
          ...item,
          sprinNumber: updatedCase.sprinNumber ?? item.sprinNumber,
          sprinStatus: updatedCase.powerOfAttorneyUrl
            ? 'FINAL_TERBIT'
            : updatedCase.sprinStatus || 'BELUM_DIAJUKAN',
          sprinDraftUrl: updatedCase.sprinDraftUrl ?? item.sprinDraftUrl,
          sprinDraftName: updatedCase.sprinDraftName ?? item.sprinDraftName,
          sprinRevisionNotes: updatedCase.sprinRevisionNotes ?? '',
          powerOfAttorneyUrl: updatedCase.powerOfAttorneyUrl ?? item.powerOfAttorneyUrl,
          sprinSubmittedAt: updatedCase.sprinSubmittedAt ?? item.sprinSubmittedAt,
          sprinApprovedAt: updatedCase.sprinApprovedAt ?? item.sprinApprovedAt,
          sprinFinalAt: updatedCase.sprinFinalAt ?? item.sprinFinalAt,
        };
      })
    );
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('lbh:refresh-badges'));
    }
    router.refresh();
  };

  const handlePickPdf = (e, kind) => {
    const picked = e.target.files?.[0] || null;
    if (!picked) {
      if (kind === 'draft') {
        setDraftFile(null);
        setDraftBaseName('');
        setDraftExt('.pdf');
      } else {
        setFinalFile(null);
        setFinalBaseName('');
        setFinalExt('.pdf');
      }
      return;
    }

    const isPdf = picked.type === 'application/pdf' || picked.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      showToast('Berkas wajib berformat PDF (.pdf).', 'error');
      return;
    }

    const sizeErr = validateClientFileSize(picked, 'document');
    if (sizeErr) {
      showToast(sizeErr, 'error');
      return;
    }

    const parts = splitFileName(picked.name);
    if (kind === 'draft') {
      setDraftFile(picked);
      setDraftBaseName(parts.base);
      setDraftExt(parts.ext || '.pdf');
    } else {
      setFinalFile(picked);
      setFinalBaseName(parts.base);
      setFinalExt(parts.ext || '.pdf');
    }
  };

  const handleSubmitDraft = async (e) => {
    e.preventDefault();
    if (!selectedCase || loading) return;

    const cleanNo = sprinNumberInput.trim();
    if (cleanNo.length < 3) {
      showToast('Nomor SPRIN wajib diisi minimal 3 karakter.', 'error');
      return;
    }
    if (!draftFile && !selectedCase.sprinDraftUrl) {
      showToast('Berkas Draf SPRIN berformat PDF wajib diunggah.', 'error');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('action', 'SUBMIT_DRAFT');
      formData.append('sprinNumber', cleanNo);
      if (draftFile) {
        const finalName = buildFinalFileName(draftBaseName, draftExt || '.pdf');
        formData.append('file', draftFile);
        formData.append('customFileName', finalName);
      }

      const res = await fetch(`/api/cases/${selectedCase.id}/sprin`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal mengirim draf SPRIN.', 'error');
        return;
      }
      mergeUpdatedCase(data.case);
      setDraftFile(null);
      setDraftBaseName('');
      showToast(data.message || 'Draf SPRIN berhasil dikirim ke Kepala LKBH.', 'success');
    } catch {
      showToast('Terjadi kendala saat mengirim draf SPRIN. Silakan coba kembali.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveDraft = async () => {
    if (!selectedCase || loading) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/cases/${selectedCase.id}/sprin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'APPROVE_DRAFT' }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menyetujui draf SPRIN.', 'error');
        return;
      }
      mergeUpdatedCase(data.case);
      setShowRevisionForm(false);
      setRevisionNotes('');
      showToast(data.message || 'Draf SPRIN disetujui.', 'success');
    } catch {
      showToast('Terjadi kendala saat menyetujui draf SPRIN.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestRevision = async (e) => {
    e.preventDefault();
    if (!selectedCase || loading) return;
    const notes = revisionNotes.trim();
    if (notes.length < 10) {
      showToast('Catatan revisi wajib diisi minimal 10 karakter.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/cases/${selectedCase.id}/sprin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REQUEST_REVISION', revisionNotes: notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal mengirim permintaan revisi.', 'error');
        return;
      }
      mergeUpdatedCase(data.case);
      setShowRevisionForm(false);
      setRevisionNotes('');
      showToast(data.message || 'Draf SPRIN dikembalikan ke Sekretaris untuk direvisi.', 'success');
    } catch {
      showToast('Terjadi kendala saat meminta revisi draf SPRIN.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadFinal = async (e) => {
    e.preventDefault();
    if (!selectedCase || loading) return;
    if (!finalFile) {
      showToast('Pilih berkas PDF SPRIN final bertanda tangan Ketua STHM terlebih dahulu.', 'error');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('action', 'UPLOAD_FINAL');
      const finalName = buildFinalFileName(finalBaseName, finalExt || '.pdf');
      formData.append('file', finalFile);
      formData.append('customFileName', finalName);

      const res = await fetch(`/api/cases/${selectedCase.id}/sprin`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal mengunggah SPRIN final.', 'error');
        return;
      }
      mergeUpdatedCase(data.case);
      setFinalFile(null);
      setFinalBaseName('');
      setShowReplaceFinal(false);
      showToast(
        data.message || 'SPRIN final berhasil diunggah dan terhubung ke Penugasan.',
        'success'
      );
    } catch {
      showToast('Terjadi kendala saat mengunggah SPRIN final.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const renderStatusBadge = (st) => {
    const meta = STATUS_META[st] || STATUS_META.BELUM_DIAJUKAN;
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 12px',
          borderRadius: 999,
          fontSize: 'var(--fs-xs)',
          fontWeight: 700,
          background: meta.bg,
          color: meta.color,
          border: `1px solid ${meta.border}`,
          whiteSpace: 'nowrap',
        }}
      >
        {meta.label}
      </span>
    );
  };

  // ==================== ISI DRAWER DETAIL SPRIN ====================
  const renderDrawer = () => {
    if (!mounted || !selectedCase) return null;
    const st = getEffectiveStatus(selectedCase);
    const stepIndex = getStepIndex(st);
    const isSekretaris = role === 'SEKRETARIS';
    const isKepala = role === 'KEPALA_LKBH';

    const steps = [
      { idx: 1, title: 'Draf SPRIN Sekretaris', desc: 'Nomor dan PDF draf diajukan' },
      { idx: 2, title: 'ACC Kepala LKBH', desc: 'Tinjau, revisi, atau setujui' },
      { idx: 3, title: 'TTD Basah Ketua STHM', desc: 'Proses luring di luar aplikasi' },
      { idx: 4, title: 'SPRIN Final & Penugasan', desc: 'Terhubung ke Manajemen Perkara' },
    ];

    return createPortal(
      <div
        className="ui-case-drawer-backdrop"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !loading) handleBackToList();
        }}
      >
        <DrawerQuickNav
          items={orderedCases}
          currentIndex={selectedCaseIndex}
          onSelectIndex={(idx) => {
            const next = orderedCases[idx];
            if (next) openCase(next);
          }}
        />
        <div className="ui-case-drawer" role="dialog" aria-modal="true" aria-label={`Detail SPRIN ${selectedCase.code}`}>
          {/* Sticky Forest Green Drawer Header */}
          <div className="ui-case-drawer-head" style={{ background: 'var(--brand-primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span
                    style={{
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 700,
                      padding: '2px 9px',
                      borderRadius: 6,
                      background: 'rgba(255,255,255,0.16)',
                      color: 'var(--txt-on-dark)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {selectedCase.code}
                  </span>
                  {renderStatusBadge(st)}
                </div>
                <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-on-dark)', lineHeight: 1.35 }}>
                  {selectedCase.title}
                </h2>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 5, lineHeight: 1.5 }}>
                  Pemohon: <strong style={{ color: 'var(--txt-on-dark)' }}>{selectedCase.clientName}</strong>
                  {selectedCase.sprinNumber ? (
                    <>
                      {' · '}Nomor SPRIN: <strong style={{ color: 'var(--txt-on-dark)' }}>{selectedCase.sprinNumber}</strong>
                    </>
                  ) : null}
                  {selectedCase.advocateNames.length > 0 ? (
                    <>
                      {' · '}Petugas: <strong style={{ color: 'var(--txt-on-dark)' }}>{selectedCase.advocateNames.join(', ')}</strong>
                    </>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                onClick={() => !loading && handleBackToList()}
                aria-label="Tutup panel"
                className="ui-case-drawer-close"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {/* Scrollable Drawer Body */}
          <div className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="ui-card" style={{ padding: 14 }}>
          {/* 4 Langkah Visual */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 10,
            }}
          >
            {steps.map((s) => {
              const isDone = st === 'FINAL_TERBIT' || s.idx < stepIndex;
              const isCurrent = st !== 'FINAL_TERBIT' && s.idx === stepIndex;
              return (
                <div
                  key={s.idx}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: `1.5px solid ${isDone ? 'var(--status-success-border)' : isCurrent ? 'var(--brand-primary)' : 'var(--card-border)'}`,
                    background: isDone ? 'var(--status-success-bg)' : isCurrent ? '#F3F7F5' : 'var(--bg-subtle)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                  }}
                >
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 999,
                      background: isDone ? 'var(--status-success-solid)' : isCurrent ? 'var(--brand-primary)' : '#E2DDD1',
                      color: isDone || isCurrent ? 'var(--txt-on-dark)' : 'var(--txt-muted)',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {isDone ? <CheckCircle2 size={16} /> : s.idx}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', lineHeight: 1.3 }}>
                      {s.title}
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                      {s.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Kartu Berkas & Tindakan */}
        {!selectedCase.hasCompletedGelarKasus ? (
          <div
            className="ui-card"
            style={{
              background: 'var(--status-danger-bg)',
              border: '1.5px solid var(--status-danger-border)',
              color: 'var(--txt-danger)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              padding: 20,
            }}
          >
            <Lock size={22} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.65 }}>
              <strong>Pengajuan SPRIN Belum Terbuka.</strong>
              <p style={{ margin: '4px 0 0' }}>
                Perkara ini belum menyelesaikan Rapat Gelar Kasus. Pastikan jadwal Gelar Kasus telah dilaksanakan dan Kepala LKBH telah menandai Gelar Kasus selesai sebelum mengajukan Surat Perintah (SPRIN).
              </p>
            </div>
          </div>
        ) : null}

        {/* Ringkasan Berkas Tersimpan */}
        {(selectedCase.sprinDraftUrl || selectedCase.powerOfAttorneyUrl) && (
          <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-primary)' }}>
              Dokumen Surat Perintah (SPRIN)
            </h2>

            {selectedCase.sprinDraftUrl && (
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 10,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--card-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <FileText size={22} color="#1F4E42" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Draf SPRIN {selectedCase.sprinNumber ? `(${selectedCase.sprinNumber})` : ''}
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                      {selectedCase.sprinDraftName || 'Draf_SPRIN.pdf'}
                      {selectedCase.sprinSubmittedAt ? ` · Diajukan ${formatDateTime(selectedCase.sprinSubmittedAt)}` : ''}
                    </div>
                  </div>
                </div>
                <FileActionButtons
                  fileUrl={selectedCase.sprinDraftUrl}
                  fileName={selectedCase.sprinDraftName || `Draf_SPRIN_${selectedCase.code}.pdf`}
                  previewLabel="Preview Draf"
                  downloadLabel="Unduh Draf"
                />
              </div>
            )}

            {selectedCase.powerOfAttorneyUrl && (
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 10,
                  background: 'var(--status-success-bg)',
                  border: '1.5px solid var(--status-success-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <FileCheck size={22} color="#15803D" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-success)' }}>
                      SPRIN Final — Bertanda Tangan Ketua STHM
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-success)', opacity: 0.9, marginTop: 2 }}>
                      Nomor: {selectedCase.sprinNumber || '-'}
                      {selectedCase.sprinFinalAt ? ` · Terbit ${formatDateTime(selectedCase.sprinFinalAt)}` : ''}
                    </div>
                  </div>
                </div>
                <FileActionButtons
                  fileUrl={selectedCase.powerOfAttorneyUrl}
                  fileName={`SPRIN_Final_${selectedCase.sprinNumber || selectedCase.code}.pdf`}
                  previewLabel="Preview Final"
                  downloadLabel="Unduh Final"
                  variant="green"
                />
              </div>
            )}
          </div>
        )}

        {/* PANEL AKSI: SEKRETARIS */}
        {isSekretaris && selectedCase.hasCompletedGelarKasus && (st === 'BELUM_DIAJUKAN' || st === 'PERLU_REVISI') && (
          <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  {st === 'PERLU_REVISI' ? 'Revisi & Kirim Ulang Draf SPRIN' : 'Ajukan Draf SPRIN ke Kepala LKBH'}
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)' }}>
                  Isi Nomor SPRIN dan unggah berkas draf berformat PDF (maksimal {MAX_DOCUMENT_SIZE_MB} MB).
                </p>
              </div>
              <Link
                href="/dokumen-template"
                className="btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 'var(--fs-sm)' }}
              >
                <Download size={16} /> Unduh Format SPRIN
              </Link>
            </div>

            {st === 'PERLU_REVISI' && selectedCase.sprinRevisionNotes && (
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 10,
                  background: 'var(--status-danger-bg)',
                  border: '1.5px solid var(--status-danger-border)',
                  color: 'var(--txt-danger)',
                  fontSize: 'var(--fs-sm)',
                  lineHeight: 1.6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 4 }}>
                  <AlertCircle size={18} /> Catatan Revisi dari Kepala LKBH
                </div>
                <div>{selectedCase.sprinRevisionNotes}</div>
              </div>
            )}

            <form onSubmit={handleSubmitDraft} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label
                  htmlFor="sprin-number-input"
                  style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}
                >
                  Nomor SPRIN
                </label>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                  Contoh: Sprin/012/X/2026/LKBH-STHM
                </div>
                <input
                  id="sprin-number-input"
                  type="text"
                  value={sprinNumberInput}
                  disabled={loading}
                  onChange={(e) => setSprinNumberInput(e.target.value)}
                  placeholder="Nomor SPRIN"
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    fontSize: 'var(--fs-md)',
                    fontWeight: 600,
                    color: 'var(--txt-primary)',
                    border: '1.5px solid var(--card-border)',
                    borderRadius: 8,
                    background: 'var(--bg-card)',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  {st === 'PERLU_REVISI'
                    ? 'Unggah Ulang Draf SPRIN PDF (kosongkan jika hanya mengubah Nomor SPRIN)'
                    : 'Unggah Berkas Draf SPRIN (PDF)'}
                </span>
                <PdfDropzoneInput
                  file={draftFile}
                  disabled={loading}
                  onChange={(e) => handlePickPdf(e, 'draft')}
                  onClear={() => {
                    setDraftFile(null);
                    setDraftBaseName('');
                    setDraftExt('.pdf');
                  }}
                />
                {draftFile && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
                    <UploadFileNameInput
                      baseName={draftBaseName}
                      ext={draftExt}
                      onChange={setDraftBaseName}
                      disabled={loading}
                      label="Nama Berkas Draf sebelum dikirim"
                    />
                    {draftPreviewUrl && (
                      <div>
                        <FileActionButtons
                          fileUrl={draftPreviewUrl}
                          fileName={buildFinalFileName(draftBaseName, draftExt || '.pdf')}
                          previewLabel="Preview Berkas Terpilih"
                          downloadLabel="Unduh Salinan"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary"
                  style={{
                    minHeight: 46,
                    padding: '0 22px',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Send size={16} />
                  {loading
                    ? 'Mengirim...'
                    : st === 'PERLU_REVISI'
                    ? 'Kirim Ulang Draf Revisi ke Kepala LKBH'
                    : 'Ajukan Draf SPRIN ke Kepala LKBH'}
                </button>
              </div>
            </form>
          </div>
        )}

        {isSekretaris && st === 'MENUNGGU_ACC_KEPALA' && (
          <div className="ui-card" style={{ background: 'var(--status-warning-bg)', border: '1.5px solid var(--status-warning-border)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Clock size={22} color="#B45309" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-warning)', lineHeight: 1.6 }}>
              <strong>Draf SPRIN sedang ditinjau oleh Kepala LKBH.</strong> Anda akan mendapat pemberitahuan bila draf disetujui atau memerlukan revisi.
            </div>
          </div>
        )}

        {isSekretaris && st === 'MENUNGGU_TTD_STHM' && (
          <div className="ui-card" style={{ background: 'var(--status-info-bg)', border: '1.5px solid var(--status-info-border)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Printer size={22} color="#1E40AF" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-info)', lineHeight: 1.6 }}>
              <strong>Draf SPRIN telah disetujui Kepala LKBH.</strong> Saat ini menunggu proses tanda tangan basah Ketua STHM dan pengunggahan SPRIN final oleh Kepala LKBH.
            </div>
          </div>
        )}

        {/* PANEL AKSI: KEPALA LKBH */}
        {isKepala && (st === 'BELUM_DIAJUKAN' || st === 'PERLU_REVISI') && (
          <div className="ui-card" style={{ background: 'var(--bg-subtle)', border: '1.5px solid var(--card-border)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Clock size={22} color="#57534E" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.6 }}>
              {st === 'PERLU_REVISI' ? (
                <>
                  <strong>Menunggu Revisi Sekretaris.</strong> Draf telah dikembalikan untuk diperbaiki dengan catatan: <em>{selectedCase.sprinRevisionNotes || '-'}</em>
                </>
              ) : (
                <>
                  <strong>Menunggu Pengajuan Sekretaris.</strong> Sekretaris belum mengirimkan draf Surat Perintah (SPRIN) untuk perkara ini.
                </>
              )}
            </div>
          </div>
        )}

        {isKepala && st === 'MENUNGGU_ACC_KEPALA' && (
          <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                Tinjau &amp; Persetujuan Draf SPRIN
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.6 }}>
                Periksa kesesuaian Nomor SPRIN dan isi berkas PDF draf di atas. Pilih setujui untuk melanjutkan ke tanda tangan basah Ketua STHM, atau kembalikan ke Sekretaris jika perlu perbaikan.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={loading}
                onClick={handleApproveDraft}
                className="btn-primary"
                style={{
                  minHeight: 46,
                  padding: '0 22px',
                  fontSize: 'var(--fs-sm)',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <CheckCircle2 size={17} /> {loading ? 'Memproses...' : 'ACC Draf SPRIN'}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => setShowRevisionForm((v) => !v)}
                className="btn-secondary"
                style={{
                  minHeight: 46,
                  padding: '0 22px',
                  fontSize: 'var(--fs-sm)',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  color: 'var(--txt-danger)',
                  borderColor: 'var(--status-danger-border)',
                  background: 'var(--status-danger-bg)',
                }}
              >
                <RotateCcw size={16} /> Kembalikan untuk Revisi
              </button>
            </div>

            {showRevisionForm && (
              <form
                onSubmit={handleRequestRevision}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  padding: 16,
                  borderRadius: 10,
                  background: 'var(--status-danger-bg)',
                  border: '1.5px solid var(--status-danger-border)',
                }}
              >
                <label
                  htmlFor="sprin-revision-notes"
                  style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-danger)' }}
                >
                  Catatan Revisi untuk Sekretaris
                </label>
                <textarea
                  id="sprin-revision-notes"
                  rows={4}
                  value={revisionNotes}
                  disabled={loading}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  placeholder="Tuliskan bagian yang perlu diperbaiki pada draf SPRIN (minimal 10 karakter)"
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    fontSize: 'var(--fs-sm)',
                    borderRadius: 8,
                    border: '1.5px solid var(--status-danger-border)',
                    background: 'var(--bg-card)',
                    color: 'var(--txt-primary)',
                    boxSizing: 'border-box',
                    resize: 'vertical',
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-danger)' }}>
                    Minimal 10 karakter ({revisionNotes.trim().length} karakter)
                  </span>
                  <button
                    type="submit"
                    disabled={loading || revisionNotes.trim().length < 10}
                    style={{
                      minHeight: 42,
                      padding: '0 20px',
                      borderRadius: 8,
                      border: 'none',
                      background: 'var(--status-danger-solid)',
                      color: 'var(--txt-on-dark)',
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 700,
                      cursor: loading || revisionNotes.trim().length < 10 ? 'not-allowed' : 'pointer',
                      opacity: loading || revisionNotes.trim().length < 10 ? 0.55 : 1,
                    }}
                  >
                    {loading ? 'Mengirim...' : 'Kirim Permintaan Revisi'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {isKepala && (st === 'MENUNGGU_TTD_STHM' || (st === 'FINAL_TERBIT' && showReplaceFinal)) && (
          <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 10,
                background: 'var(--status-info-bg)',
                border: '1.5px solid var(--status-info-border)',
                color: 'var(--txt-info)',
                fontSize: 'var(--fs-sm)',
                lineHeight: 1.65,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 4 }}>
                <Printer size={18} /> Tahap Tanda Tangan Basah Ketua STHM (Di Luar Aplikasi)
              </div>
              <div>
                1. Unduh dan cetak draf SPRIN di atas.<br />
                2. Mintakan tanda tangan basah Ketua / Ketua Pembina STHM secara luring.<br />
                3. Pindai dokumen yang sudah ditandatangani menjadi berkas PDF (maksimal {MAX_DOCUMENT_SIZE_MB} MB), lalu unggah di bawah ini agar otomatis masuk ke halaman Penugasan Manajemen Perkara.
              </div>
            </div>

            <form onSubmit={handleUploadFinal} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Unggah PDF SPRIN Final Bertanda Tangan Ketua STHM
                </span>
                <PdfDropzoneInput
                  file={finalFile}
                  disabled={loading}
                  onChange={(e) => handlePickPdf(e, 'final')}
                  onClear={() => {
                    setFinalFile(null);
                    setFinalBaseName('');
                    setFinalExt('.pdf');
                  }}
                />
                {finalFile && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
                    <UploadFileNameInput
                      baseName={finalBaseName}
                      ext={finalExt}
                      onChange={setFinalBaseName}
                      disabled={loading}
                      label="Nama Berkas Final sebelum diunggah"
                    />
                    {finalPreviewUrl && (
                      <div>
                        <FileActionButtons
                          fileUrl={finalPreviewUrl}
                          fileName={buildFinalFileName(finalBaseName, finalExt || '.pdf')}
                          previewLabel="Preview Berkas Terpilih"
                          downloadLabel="Unduh Salinan"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                {showReplaceFinal && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setShowReplaceFinal(false);
                      setFinalFile(null);
                    }}
                    className="btn-secondary"
                    style={{ minHeight: 46, padding: '0 20px', fontSize: 'var(--fs-sm)' }}
                  >
                    Batal
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loading || !finalFile}
                  className="btn-primary"
                  style={{
                    minHeight: 46,
                    padding: '0 22px',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    opacity: loading || !finalFile ? 0.55 : 1,
                    cursor: loading || !finalFile ? 'not-allowed' : 'pointer',
                  }}
                >
                  <UploadCloud size={17} />
                  {loading ? 'Mengunggah...' : 'Unggah SPRIN Final & Teruskan ke Penugasan'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* BANNER FINAL TERBIT */}
        {st === 'FINAL_TERBIT' && !showReplaceFinal && (
          <div
            className="ui-card"
            style={{
              background: 'var(--status-success-bg)',
              border: '1.5px solid var(--status-success-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: '1 1 360px' }}>
              <CheckCircle2 size={24} color="#15803D" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-success)', lineHeight: 1.6 }}>
                <strong>SPRIN Final Telah Terbit &amp; Terhubung ke Penugasan.</strong>
                <p style={{ margin: '4px 0 0' }}>
                  Dokumen SPRIN Nomor <strong>{selectedCase.sprinNumber || '-'}</strong> bertanda tangan Ketua STHM sudah otomatis masuk ke modul Manajemen Perkara pada bagian Penugasan Tim Advokat.
                </p>
              </div>
            </div>

            {isKepala && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setShowReplaceFinal(true)}
                  className="btn-secondary"
                  style={{ minHeight: 42, fontSize: 'var(--fs-sm)' }}
                >
                  Ganti PDF Final
                </button>
                <Link
                  href={`/admin/kasus/${selectedCase.id}`}
                  className="btn-primary"
                  style={{
                    minHeight: 42,
                    padding: '0 18px',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  Buka Penugasan di Manajemen Perkara <ArrowRight size={16} />
                </Link>
              </div>
            )}
          </div>
        )}
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // ==================== TAMPILAN DAFTAR PERKARA (TABEL BERKELOMPOK + SLIDE-OVER DRAWER) ====================
  const canTakeAction = role === 'SEKRETARIS' || role === 'KEPALA_LKBH';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs items={[{ label: 'Surat Perintah (SPRIN)' }]} />

      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Surat Perintah (SPRIN)</h1>
          <p className="cust-page-sub">
            {role === 'SEKRETARIS'
              ? 'Ajukan Nomor SPRIN dan draf PDF setelah Rapat Gelar Kasus selesai untuk ditinjau dan disetujui Kepala LKBH.'
              : role === 'KEPALA_LKBH'
              ? 'Tinjau draf SPRIN dari Sekretaris, setujui untuk tanda tangan basah Ketua STHM, lalu unggah berkas final agar otomatis masuk ke Penugasan.'
              : 'Pantau status pengajuan, persetujuan, dan penerbitan Surat Perintah (SPRIN) untuk setiap perkara.'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {actionCount > 0 && (
            <span className="portal-action-pill" style={{ padding: '6px 12px', fontSize: 'var(--fs-xs)' }}>
              <span className="portal-action-pill-dot" aria-hidden="true" />
              {actionCount} Perlu Aksi
            </span>
          )}
          <span
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-strong)',
              color: 'var(--txt-primary)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {cases.length} Perkara
          </span>
        </div>
      </div>

      {/* 1-Row Compact Operational Filter Toolbar */}
      <div className="ui-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="ui-filter-bar" style={{ marginBottom: 0 }}>
          <div className="ui-filter-search">
            <Search size={15} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode perkara, judul, pemohon, atau nomor SPRIN..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="ui-filter-select"
            aria-label="Filter Status SPRIN"
          >
            <option value="ALL">Semua Status ({counts.ALL})</option>
            <option value="BELUM_DIAJUKAN">Belum Diajukan ({counts.BELUM_DIAJUKAN})</option>
            <option value="MENUNGGU_ACC_KEPALA">Menunggu ACC Kepala ({counts.MENUNGGU_ACC_KEPALA})</option>
            <option value="PERLU_REVISI">Perlu Revisi ({counts.PERLU_REVISI})</option>
            <option value="MENUNGGU_TTD_STHM">Menunggu TTD Ketua STHM ({counts.MENUNGGU_TTD_STHM})</option>
            <option value="FINAL_TERBIT">Final Terbit ({counts.FINAL_TERBIT})</option>
          </select>

          <select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="ui-filter-select"
            aria-label="Filter Pemohon"
          >
            <option value="ALL">Semua Pemohon ({userOptions.length})</option>
            {userOptions.map((u) => (
              <option key={u.key} value={u.key}>
                {u.name} ({u.count})
              </option>
            ))}
          </select>

          {canTakeAction && (
            <button
              type="button"
              onClick={() => setOnlyPending((prev) => !prev)}
              className={`ui-filter-toggle${onlyPending ? ' is-active' : ''}`}
            >
              {actionCount > 0 && <span className="portal-action-pill-dot" aria-hidden="true" />}
              Perlu Aksi Saja ({actionCount})
            </button>
          )}

          {groupedClients.length > 0 && (
            <button
              type="button"
              onClick={toggleAllGroups}
              className="ui-filter-toggle"
            >
              {allExpanded ? 'Tutup Semua' : 'Buka Semua'}
            </button>
          )}

          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="ui-filter-toggle">
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        {/* Grouped Pemohon Accordion + Numbered Table */}
        {groupedClients.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: 'var(--txt-muted)',
              background: 'var(--bg-subtle)',
              borderRadius: 12,
              border: '1px dashed var(--border-strong)',
            }}
          >
            <FileCheck size={34} style={{ margin: '0 auto 10px', opacity: 0.45 }} />
            <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
              Tidak ada perkara yang sesuai filter
            </div>
            <div style={{ fontSize: 'var(--fs-sm)', marginTop: 4 }}>
              Ubah kata kunci pencarian atau reset filter untuk melihat seluruh daftar SPRIN.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {groupedClients.map((group, gIdx) => {
              const isOpen = isAutoExpand || Boolean(expandedClients[group.key]);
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
                      padding: '13px 18px',
                      background: isOpen ? 'var(--bg-subtle)' : 'var(--bg-card)',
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
                          fontWeight: 700,
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(group.name)}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-brand)' }}>
                          #{gIdx + 1}
                        </span>
                        <span
                          style={{
                            fontSize: 'var(--fs-md)',
                            fontWeight: 700,
                            color: 'var(--txt-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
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
                          background: 'var(--brand-primary)',
                          color: 'var(--txt-on-dark)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {group.items.length} Perkara
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="ui-table-wrap">
                      <table className="ui-table" style={{ margin: 0 }}>
                        <thead>
                          <tr>
                            <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                            <th style={{ minWidth: 290 }}>Kode &amp; Perkara</th>
                            <th style={{ minWidth: 210 }}>Nomor SPRIN &amp; Petugas</th>
                            <th style={{ minWidth: 185 }}>Status SPRIN</th>
                            <th style={{ textAlign: 'center', width: 132 }}>Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.items.map((c, idx) => {
                            const st = getEffectiveStatus(c);
                            const needAction = needsActionForRole(c, role);
                            const isRowSelected = selectedId ? selectedId === c.id : markedRowId === c.id;

                            return (
                              <tr
                                key={c.id}
                                className={`is-clickable${isRowSelected ? ' is-selected' : ''}`}
                                onClick={() => setMarkedRowId((prev) => (prev === c.id ? null : c.id))}
                              >
                                <td className="ui-table-num">{idx + 1}</td>

                                <td style={{ maxWidth: 440 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                                    <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)', padding: '2px 8px' }}>
                                      {c.code}
                                    </span>
                                    {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                                    {!c.hasCompletedGelarKasus && (
                                      <span
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 4,
                                          fontSize: 'var(--fs-2xs)',
                                          fontWeight: 700,
                                          color: 'var(--txt-danger)',
                                        }}
                                      >
                                        <Lock size={12} /> Menunggu Gelar Kasus
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-sm)', lineHeight: 1.45 }}>
                                    {c.title}
                                  </div>
                                </td>

                                <td>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                    <span
                                      style={{
                                        fontSize: 'var(--fs-xs)',
                                        fontWeight: 700,
                                        color: c.sprinNumber ? 'var(--txt-primary)' : 'var(--txt-muted)',
                                        fontVariantNumeric: 'tabular-nums',
                                      }}
                                    >
                                      {c.sprinNumber || 'Belum ada nomor SPRIN'}
                                    </span>
                                    <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                                      {c.advocateNames?.length > 0 ? c.advocateNames.join(', ') : 'Petugas belum ditugaskan'}
                                    </span>
                                  </div>
                                </td>

                                <td>
                                  {renderStatusBadge(st)}
                                </td>

                                <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openCase(c);
                                    }}
                                    className="ui-table-detail-btn"
                                    title={needAction ? 'Perlu Aksi SPRIN' : 'Lihat Detail SPRIN'}
                                  >
                                    <Eye size={14} strokeWidth={1.85} /> Detail
                                    {needAction && <span className="ui-btn-action-dot" aria-label="Perlu Aksi" />}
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
      </div>

      {renderDrawer()}
    </div>
  );
}
