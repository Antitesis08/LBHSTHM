'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Printer,
} from 'lucide-react';
import PageBreadcrumbs from '../../src/components/PageBreadcrumbs';
import FileActionButtons from '../../src/components/FileActionButtons';
import PdfDropzoneInput from '../../src/components/PdfDropzoneInput';
import UploadFileNameInput from '../../src/components/UploadFileNameInput';
import { showToast } from '../../src/components/GlobalToast';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../lib/fileLimits';
import { splitFileName, buildFinalFileName } from '../../lib/fileNameHelper';

const STATUS_META = {
  BELUM_DIAJUKAN: {
    label: 'Belum Diajukan',
    bg: '#FBF8F3',
    color: 'var(--txt-secondary)',
    border: '#C8BBAE',
  },
  MENUNGGU_ACC_KEPALA: {
    label: 'Menunggu ACC Kepala',
    bg: '#FDF8EC',
    color: 'var(--txt-warning)',
    border: '#E5D2A3',
  },
  PERLU_REVISI: {
    label: 'Perlu Revisi',
    bg: '#FEF2F2',
    color: 'var(--txt-danger)',
    border: '#FCA5A5',
  },
  MENUNGGU_TTD_STHM: {
    label: 'Menunggu TTD Ketua STHM',
    bg: '#EFF6FF',
    color: 'var(--txt-info)',
    border: '#BFDBFE',
  },
  FINAL_TERBIT: {
    label: 'Final Terbit',
    bg: '#ECFDF3',
    color: 'var(--txt-success)',
    border: '#A7D7B8',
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
  const [cases, setCases] = useState(initialCases);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);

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

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      const st = getEffectiveStatus(c);
      if (statusFilter === 'ACTION' && !needsActionForRole(c, role)) return false;
      if (statusFilter !== 'ALL' && statusFilter !== 'ACTION' && st !== statusFilter) return false;
      if (!q) return true;
      const hay = `${c.code || ''} ${c.title || ''} ${c.clientName || ''} ${c.sprinNumber || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [cases, search, statusFilter, role]);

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

  // ==================== TAMPILAN DETAIL PERKARA ====================
  if (selectedCase) {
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

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <PageBreadcrumbs
          items={[
            { label: 'Surat Perintah (SPRIN)', href: '/surat-perintah' },
            { label: selectedCase.code },
          ]}
        />

        <div>
          <button
            type="button"
            onClick={handleBackToList}
            disabled={loading}
            className="btn-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              fontSize: 'var(--fs-sm)',
              fontWeight: 700,
            }}
          >
            <ArrowLeft size={16} /> Kembali ke Daftar Perkara
          </button>
        </div>

        {/* Header Perkara */}
        <div className="ui-card ui-card-accent-forest" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ minWidth: 0, flex: '1 1 420px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="cust-case-code" style={{ fontSize: 'var(--fs-sm)' }}>
                  {selectedCase.code}
                </span>
                {renderStatusBadge(st)}
              </div>
              <h1 style={{ margin: '0 0 8px', fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--txt-primary)', lineHeight: 1.35 }}>
                {selectedCase.title}
              </h1>
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.6 }}>
                Pemohon: <strong style={{ color: 'var(--txt-primary)' }}>{selectedCase.clientName}</strong>
                {selectedCase.sprinNumber ? (
                  <>
                    {' · '}Nomor SPRIN: <strong style={{ color: 'var(--txt-primary)' }}>{selectedCase.sprinNumber}</strong>
                  </>
                ) : null}
                {selectedCase.advocateNames.length > 0 ? (
                  <>
                    {' · '}Petugas Ditugaskan: <strong style={{ color: 'var(--txt-primary)' }}>{selectedCase.advocateNames.join(', ')}</strong>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          {/* 4 Langkah Visual */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 10,
              paddingTop: 12,
              borderTop: '1px solid var(--card-border)',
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
                    border: `1.5px solid ${isDone ? '#86EFAC' : isCurrent ? '#1F4E42' : 'var(--card-border)'}`,
                    background: isDone ? '#ECFDF3' : isCurrent ? '#F3F7F5' : '#FAF8F2',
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
                      background: isDone ? '#15803D' : isCurrent ? '#1F4E42' : '#E2DDD1',
                      color: isDone || isCurrent ? '#FFFFFF' : '#57534E',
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
              background: '#FEF2F2',
              border: '1.5px solid #FCA5A5',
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
                  background: '#FAF8F2',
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
                  background: '#ECFDF3',
                  border: '1.5px solid #86EFAC',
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
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: '#166534' }}>
                      SPRIN Final — Bertanda Tangan Ketua STHM
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: '#166534', opacity: 0.9, marginTop: 2 }}>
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
                  background: '#FEF2F2',
                  border: '1.5px solid #FCA5A5',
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
                    background: '#FFFFFF',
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
          <div className="ui-card" style={{ background: '#FDF8EC', border: '1.5px solid #E5D2A3', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Clock size={22} color="#B45309" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-warning)', lineHeight: 1.6 }}>
              <strong>Draf SPRIN sedang ditinjau oleh Kepala LKBH.</strong> Anda akan mendapat pemberitahuan bila draf disetujui atau memerlukan revisi.
            </div>
          </div>
        )}

        {isSekretaris && st === 'MENUNGGU_TTD_STHM' && (
          <div className="ui-card" style={{ background: '#EFF6FF', border: '1.5px solid #BFDBFE', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Printer size={22} color="#1E40AF" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-info)', lineHeight: 1.6 }}>
              <strong>Draf SPRIN telah disetujui Kepala LKBH.</strong> Saat ini menunggu proses tanda tangan basah Ketua STHM dan pengunggahan SPRIN final oleh Kepala LKBH.
            </div>
          </div>
        )}

        {/* PANEL AKSI: KEPALA LKBH */}
        {isKepala && (st === 'BELUM_DIAJUKAN' || st === 'PERLU_REVISI') && (
          <div className="ui-card" style={{ background: '#FAF8F2', border: '1.5px solid var(--card-border)', display: 'flex', alignItems: 'center', gap: 12 }}>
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
                  borderColor: '#FCA5A5',
                  background: '#FEF2F2',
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
                  background: '#FEF2F2',
                  border: '1.5px solid #FCA5A5',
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
                    border: '1.5px solid #FCA5A5',
                    background: '#FFFFFF',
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
                      background: '#B91C1C',
                      color: '#FFFFFF',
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
                background: '#EFF6FF',
                border: '1.5px solid #BFDBFE',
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
              background: '#ECFDF3',
              border: '1.5px solid #86EFAC',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: '1 1 360px' }}>
              <CheckCircle2 size={24} color="#15803D" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 'var(--fs-sm)', color: '#166534', lineHeight: 1.6 }}>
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
    );
  }

  // ==================== TAMPILAN DAFTAR PERKARA ====================
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs items={[{ label: 'Surat Perintah (SPRIN)' }]} />

      {/* Header Halaman */}
      <div className="ui-card ui-card-accent-forest" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ flex: '1 1 420px' }}>
          <h1 style={{ margin: 0, fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--txt-primary)' }}>
            Surat Perintah (SPRIN)
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', lineHeight: 1.55 }}>
            {role === 'SEKRETARIS'
              ? 'Ajukan Nomor SPRIN dan draf PDF setelah Rapat Gelar Kasus selesai untuk ditinjau dan disetujui Kepala LKBH.'
              : role === 'KEPALA_LKBH'
              ? 'Tinjau draf SPRIN dari Sekretaris, setujui untuk tanda tangan basah Ketua STHM, lalu unggah berkas final agar otomatis masuk ke Penugasan.'
              : 'Pantau status pengajuan, persetujuan, dan penerbitan Surat Perintah (SPRIN) untuk setiap perkara.'}
          </p>
        </div>
        {actionCount > 0 && (
          <div
            style={{
              padding: '10px 16px',
              borderRadius: 10,
              background: '#FEF2F2',
              border: '1.5px solid #FCA5A5',
              color: 'var(--txt-danger)',
              fontSize: 'var(--fs-sm)',
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            {actionCount} Perkara Perlu Aksi
          </div>
        )}
      </div>

      {/* Pencarian & Filter */}
      <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ position: 'relative' }}>
          <Search
            size={18}
            color="#78716C"
            style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode perkara, judul, nama pemohon, atau nomor SPRIN..."
            style={{
              width: '100%',
              padding: '12px 14px 12px 42px',
              fontSize: 'var(--fs-sm)',
              borderRadius: 9,
              border: '1.5px solid var(--card-border)',
              background: '#FFFFFF',
              color: 'var(--txt-primary)',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {FILTER_TABS.filter((tab) =>
            tab.key === 'ACTION' ? role === 'SEKRETARIS' || role === 'KEPALA_LKBH' : true
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 999,
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: `1.5px solid ${active ? '#1F4E42' : 'var(--card-border)'}`,
                  background: active ? '#1F4E42' : '#FAF8F2',
                  color: active ? '#F2EEE3' : 'var(--txt-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    padding: '1px 7px',
                    borderRadius: 999,
                    fontSize: 'var(--fs-2xs)',
                    background: active ? 'rgba(255,255,255,0.22)' : '#E8E3D9',
                    color: active ? '#FFFFFF' : 'var(--txt-primary)',
                  }}
                >
                  {counts[tab.key] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Daftar Perkara */}
      {filteredCases.length === 0 ? (
        <div className="ui-card" style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--txt-muted)' }}>
          <FileCheck size={36} style={{ margin: '0 auto 10px', opacity: 0.45 }} />
          <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
            Tidak ada perkara yang sesuai filter
          </div>
          <div style={{ fontSize: 'var(--fs-sm)', marginTop: 4 }}>
            Ubah kata kunci pencarian atau pilih tab status lainnya.
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredCases.map((c) => {
            const st = getEffectiveStatus(c);
            const needAction = needsActionForRole(c, role);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => openCase(c)}
                className="ui-card"
                style={{
                  width: '100%',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  padding: '18px 20px',
                  border: needAction ? '1.5px solid #D97706' : '1px solid var(--card-border)',
                  background: needAction ? '#FFFDF7' : '#FFFFFF',
                  transition: 'border-color 150ms ease, box-shadow 150ms ease',
                }}
              >
                <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="cust-case-code" style={{ fontSize: 'var(--fs-xs)' }}>
                      {c.code}
                    </span>
                    {renderStatusBadge(st)}
                    {!c.hasCompletedGelarKasus && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 600,
                          color: 'var(--txt-danger)',
                        }}
                      >
                        <Lock size={13} /> Menunggu Gelar Kasus Selesai
                      </span>
                    )}
                    {needAction && (
                      <span
                        style={{
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 700,
                          color: '#B45309',
                        }}
                      >
                        Perlu Tindakan
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)', lineHeight: 1.35 }}>
                    {c.title}
                  </div>

                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-secondary)', display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                    <span>Pemohon: <strong style={{ color: 'var(--txt-primary)' }}>{c.clientName}</strong></span>
                    {c.sprinNumber ? (
                      <span>Nomor SPRIN: <strong style={{ color: 'var(--txt-primary)' }}>{c.sprinNumber}</strong></span>
                    ) : null}
                  </div>
                </div>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 700,
                    color: '#1F4E42',
                    flexShrink: 0,
                  }}
                >
                  Buka <ChevronRight size={18} />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
