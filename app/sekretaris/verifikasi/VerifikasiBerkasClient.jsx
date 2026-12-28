'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import FileActionButtons from '../../../src/components/FileActionButtons';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import {
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  X,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import { showToast } from '../../../src/components/GlobalToast';
import TaskStatusBadge from '../../../src/components/TaskStatusBadge';

const SERVICE_LABELS = {
  KONSULTASI_HUKUM: 'Konsultasi Hukum',
  PENDAMPINGAN_HUKUM: 'Pendampingan Hukum',
  LEGAL_OPINION: 'Legal Opinion',
  MEDIASI: 'Mediasi Perkara',
  PENDAFTARAN_HKI: 'Pendaftaran HKI',
  PRO_BONO: 'Bantuan Hukum Pro Bono',
};

export default function VerifikasiBerkasClient({ pendingCases = [], historyCases = [] }) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState('PENDING'); // 'PENDING' | 'HISTORY'
  const [mounted, setMounted] = useState(false);

  // Modal ACC State
  const [accCase, setAccCase] = useState(null);
  const [submittingAcc, setSubmittingAcc] = useState(false);

  // Modal Reject State
  const [rejectCase, setRejectCase] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [submittingReject, setSubmittingReject] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!accCase && !rejectCase) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (!submittingAcc) setAccCase(null);
        if (!submittingReject) setRejectCase(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [accCase, rejectCase, submittingAcc, submittingReject]);

  const notify = (text, type = 'info') => {
    showToast(text, type, 4500);
  };

  // Submit ACC
  const handleConfirmAcc = async () => {
    if (!accCase) return;
    setSubmittingAcc(true);
    try {
      const res = await fetch(`/api/cases/${accCase.id}/review-completion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ACC' }),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Perkara [${accCase.code}] berhasil di-ACC! Status resmi menjadi SELESAI dan masuk ke Buku Induk Dossier.`, 'success');
        setAccCase(null);
        window.dispatchEvent(new Event('lbh:refresh-badges'));
        router.refresh();
      } else {
        notify(`Gagal: ${data.error}`, 'error');
      }
    } catch {
      notify('Terjadi kesalahan jaringan saat memproses ACC.', 'error');
    } finally {
      setSubmittingAcc(false);
    }
  };

  // Submit Reject
  const handleConfirmReject = async (e) => {
    e?.preventDefault();
    if (!rejectCase) return;
    const reasonErr = validateSafeText(rejectionReason, {
      label: 'Catatan alasan penolakan',
      minLength: 10,
    });
    if (reasonErr) {
      showValidationAlert(reasonErr);
      notify(reasonErr, 'error');
      return;
    }

    setSubmittingReject(true);
    try {
      const res = await fetch(`/api/cases/${rejectCase.id}/review-completion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REJECT',
          rejectionReason: rejectionReason.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Berkas perkara [${rejectCase.code}] telah ditolak dan dikembalikan ke petugas untuk direvisi.`, 'info');
        setRejectCase(null);
        setRejectionReason('');
        window.dispatchEvent(new Event('lbh:refresh-badges'));
        router.refresh();
      } else {
        notify(`Gagal: ${data.error}`, 'error');
      }
    } catch {
      notify('Terjadi kesalahan jaringan saat memproses penolakan berkas.', 'error');
    } finally {
      setSubmittingReject(false);
    }
  };

  const casesToDisplay = activeTab === 'PENDING' ? pendingCases : historyCases;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Verifikasi Akhir Hasil Perkara' },
        ]}
        backHref="/sekretaris/dashboard"
      />

      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Verifikasi Berkas Hasil Penanganan</h1>
          <p className="cust-page-sub">
            Penelaahan berkas bukti penyelesaian kasus (Berita Acara, Salinan Putusan, atau Laporan Akhir) dari Petugas LKBH STHM sebelum diteruskan ke Buku Induk Dossier.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
        <div className="ui-card" style={{ padding: '16px 20px', borderLeft: '4px solid var(--status-danger-solid)' }}>
          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
            Menunggu Verifikasi Sekretaris
          </div>
          <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800, color: 'var(--txt-danger)', marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
            {pendingCases.length}
          </div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
            Berkas perlu ditelaah &amp; diputuskan
          </div>
        </div>

        <div className="ui-card" style={{ padding: '16px 20px', borderLeft: '4px solid var(--status-success-solid)' }}>
          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
            Perkara Telah Disetujui (Selesai)
          </div>
          <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800, color: 'var(--txt-success)', marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
            {historyCases.length}
          </div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
            Telah diteruskan ke Buku Induk Dossier
          </div>
        </div>
      </div>

      {/* Centered Floating Pill Tabs */}
      <div className="cust-tabs-bar">
        <button
          type="button"
          className={`cust-tab-btn${activeTab === 'PENDING' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('PENDING')}
        >
          {activeTab === 'PENDING' && (
            <motion.span
              layoutId="sekretaris-verifikasi-active-tab"
              className="cust-tab-pill-bg"
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 32 }
              }
            />
          )}
          <Clock size={15} />
          <span>Menunggu Verifikasi ({pendingCases.length})</span>
        </button>
        <button
          type="button"
          className={`cust-tab-btn${activeTab === 'HISTORY' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('HISTORY')}
        >
          {activeTab === 'HISTORY' && (
            <motion.span
              layoutId="sekretaris-verifikasi-active-tab"
              className="cust-tab-pill-bg"
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 32 }
              }
            />
          )}
          <CheckCircle2 size={15} />
          <span>Riwayat Telah di-ACC ({historyCases.length})</span>
        </button>
      </div>

      {/* Cases List */}
      <div className="ui-card" style={{ padding: 18 }}>
        <GroupedCaseAccordion
          cases={casesToDisplay}
          groupByUser={true}
          pendingMode="VERIFIKASI"
          emptyMessage={
            activeTab === 'PENDING'
              ? 'Tidak ada pengajuan berkas yang menunggu verifikasi.'
              : 'Belum ada riwayat berkas yang disetujui.'
          }
          renderDetail={(item) => {
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Metadata */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 10,
                    padding: 14,
                    borderRadius: 12,
                    background: 'var(--bg-subtle)',
                    border: '1px solid #E2DDD1',
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--txt-muted)', display: 'block', fontSize: 'var(--fs-xs)', fontWeight: 600, textTransform: 'uppercase' }}>Petugas Bertugas</span>
                    <strong style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>{item.consultant?.user?.name || '-'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--txt-muted)', display: 'block', fontSize: 'var(--fs-xs)', fontWeight: 600, textTransform: 'uppercase' }}>Layanan &amp; SPRIN</span>
                    <strong style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>{SERVICE_LABELS[item.serviceType] || item.serviceType || '-'}</strong>
                    {item.sprinNumber && <span style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>{item.sprinNumber}</span>}
                  </div>
                  {item.closingSubmittedAt && (
                    <div>
                      <span style={{ color: 'var(--txt-muted)', display: 'block', fontSize: 'var(--fs-xs)', fontWeight: 600, textTransform: 'uppercase' }}>Diajukan Petugas</span>
                      <strong style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>
                        {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.closingSubmittedAt))}
                      </strong>
                    </div>
                  )}
                </div>

                {/* Task Tray: Keputusan Verifikasi */}
                {item.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS' ? (
                  <div className="ui-task-tray">
                    <div className="ui-task-tray-label">
                      <span className="ui-task-tray-dot" />
                      TUGAS SEKRETARIS · KEPUTUSAN VERIFIKASI BERKAS AKHIR
                    </div>
                    <div className="ui-task-card">
                      <div className="ui-task-card-head">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', width: '100%' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div className="ui-task-icon-box">
                              <ShieldCheck size={16} />
                            </div>
                            <div>
                              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                                Telaah &amp; Putuskan Penyelesaian Perkara
                              </div>
                              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                                Pastikan berkas laporan akhir &amp; bukti penyelesaian di bawah telah sesuai SOP.
                              </div>
                            </div>
                          </div>
                          <TaskStatusBadge done={false} pendingLabel="Perlu Aksi" />
                        </div>
                      </div>
                      <div className="ui-task-card-body" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectCase(item);
                            setRejectionReason('');
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '9px 15px',
                            background: 'var(--status-danger-bg)',
                            color: 'var(--txt-danger)',
                            border: '1.5px solid var(--status-danger-border)',
                            borderRadius: 9,
                            fontSize: 'var(--fs-sm)',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <XCircle size={15} /> Minta Perbaikan
                        </button>
                        <button
                          type="button"
                          onClick={() => setAccCase(item)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '9px 18px',
                            background: 'var(--brand-primary)',
                            color: 'var(--txt-on-dark)',
                            border: 'none',
                            borderRadius: 9,
                            fontSize: 'var(--fs-sm)',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <CheckCircle2 size={15} /> Setujui (ACC) Selesai
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                      padding: '12px 15px',
                      borderRadius: 11,
                      background: 'var(--status-success-bg)',
                      border: '1.5px solid var(--status-success-border)',
                    }}
                  >
                    <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-success)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle2 size={16} /> Telah di-ACC:{' '}
                      {item.closingApprovedAt
                        ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.closingApprovedAt))
                        : '-'}
                    </span>
                    <button
                      type="button"
                      onClick={() => router.push('/sekretaris/dossier')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '7px 13px',
                        background: 'var(--brand-primary)',
                        color: 'var(--txt-on-dark)',
                        border: 'none',
                        borderRadius: 8,
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Building2 size={14} /> Buka Buku Induk Dossier
                    </button>
                  </div>
                )}

                {item.closingNotes && (
                  <div style={{ background: 'var(--status-warning-bg)', borderRadius: 10, padding: 14, border: '1px solid var(--status-warning-border)' }}>
                    <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-warning)', marginBottom: 4, textTransform: 'uppercase' }}>
                      Ringkasan Petugas
                    </div>
                    <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--txt-warning)', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                      {item.closingNotes}
                    </p>
                  </div>
                )}

                {item.documents?.length > 0 && (
                  <div style={{ background: 'var(--bg-card)', borderRadius: 11, padding: 14, border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 7 }}>
                      <FileText size={15} color="#1F4E42" /> Berkas Perkara Terlampir ({item.documents.length})
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {item.documents.map((d) => (
                        <div
                          key={d.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            flexWrap: 'wrap',
                            padding: '8px 10px',
                            borderRadius: 8,
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border-subtle)',
                            fontSize: 'var(--fs-sm)',
                          }}
                        >
                          <span style={{ color: 'var(--txt-primary)', fontWeight: 600 }}>{d.fileName}</span>
                          <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          }}
        />
      </div>

      {/* Modal Konfirmasi ACC (Portaled) */}
      {mounted && accCase && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 42, 36, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 10050,
          }}
          onClick={() => !submittingAcc && setAccCase(null)}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              borderRadius: 16,
              width: '100%',
              maxWidth: 500,
              overflow: 'hidden',
              border: '1.5px solid var(--border-brand)',
              boxShadow: '0 24px 48px rgba(15, 42, 36, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                background: 'var(--brand-primary)',
                color: 'var(--txt-on-dark)',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircle2 size={20} color="#F2EEE3" />
                <div>
                  <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>
                    Konfirmasi ACC Penyelesaian Perkara
                  </h3>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark)', opacity: 0.85 }}>Kode Perkara: {accCase.code}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !submittingAcc && setAccCase(null)}
                style={{ background: 'rgba(242,238,227,0.14)', border: 'none', color: 'var(--txt-on-dark)', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '20px 22px' }}>
              <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', lineHeight: 1.6, margin: '0 0 20px' }}>
                Apakah Anda yakin telah menelaah dan menyetujui dokumen hasil <strong>&ldquo;{accCase.closingDocName || 'Dokumen Hasil'}&rdquo;</strong> untuk perkara ini? Status perkara akan resmi berubah menjadi <strong>SELESAI</strong> dan berkas akan siap untuk diarsipkan ke Buku Induk Dossier.
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setAccCase(null)}
                  disabled={submittingAcc}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1.5px solid var(--border-strong)',
                    padding: '9px 16px',
                    borderRadius: 9,
                    fontSize: 'var(--fs-sm)',
                    color: 'var(--txt-muted)',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAcc}
                  disabled={submittingAcc}
                  style={{
                    background: 'var(--brand-primary)',
                    color: 'var(--txt-on-dark)',
                    border: 'none',
                    padding: '9px 18px',
                    borderRadius: 9,
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 700,
                    cursor: submittingAcc ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <CheckCircle2 size={15} />
                  {submittingAcc ? 'Memproses ACC...' : 'Ya, Setujui (ACC) Perkara'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal Penolakan / Permintaan Revisi (Portaled) */}
      {mounted && rejectCase && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 42, 36, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 10050,
          }}
          onClick={() => !submittingReject && setRejectCase(null)}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              borderRadius: 16,
              width: '100%',
              maxWidth: 520,
              overflow: 'hidden',
              border: '1.5px solid var(--status-danger-border)',
              boxShadow: '0 24px 48px rgba(15, 42, 36, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                background: 'var(--status-danger-solid)',
                color: 'var(--txt-on-dark)',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <XCircle size={20} color="#F2EEE3" />
                <div>
                  <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>
                    Minta Perbaikan Berkas Akhir
                  </h3>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark)', opacity: 0.85 }}>Kode Perkara: {rejectCase.code}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !submittingReject && setRejectCase(null)}
                style={{ background: 'rgba(242,238,227,0.14)', border: 'none', color: 'var(--txt-on-dark)', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '20px 22px' }}>
              <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', lineHeight: 1.55, margin: '0 0 16px' }}>
                Status perkara akan dikembalikan ke <strong>PROSES</strong> pada workspace petugas ({rejectCase.consultant?.user?.name || 'Petugas'}). Petugas akan menerima notifikasi beserta catatan alasan perbaikan di bawah ini.
              </p>

              <form onSubmit={handleConfirmReject} noValidate>
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)', marginBottom: 6 }}>
                    Catatan Alasan Penolakan / Poin Revisi:
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                    placeholder="Misal: Berkas dokumen Berita Acara Mediasi belum memuat tanda tangan pihak termohon, atau format laporan akhir belum sesuai pedoman SOP."
                    style={{
                      width: '100%',
                      padding: '10px 13px',
                      borderRadius: 9,
                      border: '1.5px solid var(--border-strong)',
                      fontSize: 'var(--fs-sm)',
                      lineHeight: 1.5,
                      fontFamily: 'inherit',
                      boxSizing: 'border-box',
                    }}
                  />
                  <span style={{ fontSize: 'var(--fs-xs)', color: rejectionReason.trim().length < 10 ? 'var(--txt-danger)' : 'var(--txt-success)', display: 'block', marginTop: 4 }}>
                    Minimal 10 karakter ({rejectionReason.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setRejectCase(null)}
                    disabled={submittingReject}
                    style={{
                      background: 'var(--bg-card)',
                      border: '1.5px solid var(--border-strong)',
                      padding: '9px 16px',
                      borderRadius: 9,
                      fontSize: 'var(--fs-sm)',
                      color: 'var(--txt-muted)',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReject}
                    style={{
                      background: 'var(--status-danger-solid)',
                      color: 'var(--txt-on-dark)',
                      border: 'none',
                      padding: '9px 18px',
                      borderRadius: 9,
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 700,
                      cursor: submittingReject ? 'wait' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <XCircle size={15} />
                    {submittingReject ? 'Mengirimkan...' : 'Kirim Permintaan Perbaikan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
