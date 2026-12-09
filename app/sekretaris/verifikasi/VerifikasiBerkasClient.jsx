'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import FileActionButtons from '../../../src/components/FileActionButtons';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import {
  FileCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  AlertCircle,
  FileText,
  User,
  Scale,
  Calendar,
  Eye,
  X,
  Send,
  ShieldCheck,
  Building2
} from 'lucide-react';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import { showToast } from '../../../src/components/GlobalToast';

const SERVICE_LABELS = {
  KONSULTASI_HUKUM: 'Konsultasi Hukum',
  PENDAMPINGAN_HUKUM: 'Pendampingan Hukum',
  LEGAL_OPINION: 'Legal Opinion',
  MEDIASI: 'Mediasi Perkara',
  PENDAFTARAN_HKI: 'Pendaftaran HKI',
  PRO_BONO: 'Bantuan Hukum Cuma-Cuma (Pro Bono)',
};

export default function VerifikasiBerkasClient({ pendingCases = [], historyCases = [] }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('PENDING'); // 'PENDING' | 'HISTORY'
  const [loadingId, setLoadingId] = useState(null);
  const [notice, setNotice] = useState({ text: '', type: 'info' });
  const [downloadingId, setDownloadingId] = useState(null);

  // Modal ACC State
  const [accCase, setAccCase] = useState(null);
  const [submittingAcc, setSubmittingAcc] = useState(false);

  // Modal Reject State
  const [rejectCase, setRejectCase] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [submittingReject, setSubmittingReject] = useState(false);

  const notify = (text, type = 'info') => {
    showToast(text, type, 4500);
  };

  const handleDownloadDoc = async (docId, fileName) => {
    setDownloadingId(docId);
    try {
      const res = await fetch(`/api/documents/${docId}/download`);
      const data = await res.json();
      if (res.ok) {
        window.open(data.url, '_blank');
      } else {
        notify(`Gagal mengunduh: ${data.error}`, 'error');
      }
    } catch {
      notify('Gagal mengunduh berkas dokumen.', 'error');
    } finally {
      setDownloadingId(null);
    }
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
        notify(`Berkas perkara [${rejectCase.code}] telah ditolak dan dikembalikan ke konsultan untuk direvisi.`, 'info');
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
    <div style={{ maxWidth: 1200, margin: '0 auto', paddingBottom: 60 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Verifikasi Akhir Hasil Perkara' },
        ]}
        backHref="/sekretaris/dashboard"
      />
      {/* Page Header */}
      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          SOP-06: Verifikasi Hasil Penanganan Perkara & Administrasi Dossier
        </span>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a', margin: '4px 0 8px' }}>
          Verifikasi Berkas Hasil Penanganan Perkara
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: '#64748b' }}>
          Penelaahan berkas bukti penyelesaian kasus (Berita Acara, Salinan Putusan, atau Laporan Akhir) yang diajukan oleh Advokat/Konsultan LKBH STHM. Berkas yang disetujui (ACC) akan resmi berstatus SELESAI dan diteruskan ke pengarsipan Dossier.
        </p>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 24 }}>
        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 10, border: '1px solid #fed7aa' }}>
          <span style={{ fontSize: 12, color: '#c2410c', fontWeight: 700, textTransform: 'uppercase' }}>
            Menunggu Verifikasi Sekretaris
          </span>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#c2410c', marginTop: 4 }}>
            {pendingCases.length}
          </div>
          <span style={{ fontSize: 11, color: '#9a3412' }}>Berkas butuh ditelaah & diputuskan</span>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 10, border: '1px solid #bbf7d0' }}>
          <span style={{ fontSize: 12, color: '#16a34a', fontWeight: 700, textTransform: 'uppercase' }}>
            Perkara Telah di-ACC (Selesai)
          </span>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#15803d', marginTop: 4 }}>
            {historyCases.length}
          </div>
          <span style={{ fontSize: 11, color: '#166534' }}>Telah diarsipkan ke Buku Induk Dossier</span>
        </div>
      </div>

      {/* Tabs Control */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <button
          onClick={() => setActiveTab('PENDING')}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '10px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600,
            cursor: 'pointer', border: '1px solid',
            borderColor: activeTab === 'PENDING' ? '#c2410c' : '#cbd5e1',
            background: activeTab === 'PENDING' ? '#fff7ed' : '#fff',
            color: activeTab === 'PENDING' ? '#c2410c' : '#475569',
          }}
        >
          <Clock size={16} /> Berkas Menunggu Verifikasi ({pendingCases.length})
        </button>

        <button
          onClick={() => setActiveTab('HISTORY')}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '10px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600,
            cursor: 'pointer', border: '1px solid',
            borderColor: activeTab === 'HISTORY' ? '#16a34a' : '#cbd5e1',
            background: activeTab === 'HISTORY' ? '#f0fdf4' : '#fff',
            color: activeTab === 'HISTORY' ? '#16a34a' : '#475569',
          }}
        >
          <CheckCircle2 size={16} /> Riwayat Telah di-ACC ({historyCases.length})
        </button>
      </div>

      {/* Cases List — 2-level Grouped by Client */}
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
          const closingDoc = item.documents?.find(
            (d) => d.fileName === item.closingDocName || d.fileUrl === item.closingDocUrl
          );
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, fontSize: 12 }}>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontWeight: 600 }}>Konsultan Bertugas</span>
                  <strong>{item.consultant?.user?.name || '-'}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontWeight: 600 }}>Layanan & SPRIN</span>
                  <strong>{SERVICE_LABELS[item.serviceType] || item.serviceType || '-'}</strong>
                  {item.sprinNumber && <span style={{ display: 'block', color: '#475569' }}>{item.sprinNumber}</span>}
                </div>
                {item.closingSubmittedAt && (
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontWeight: 600 }}>Diajukan Konsultan</span>
                    <strong>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.closingSubmittedAt))}</strong>
                  </div>
                )}
              </div>

              <div style={{ background: '#fefce8', borderRadius: 8, padding: 12, border: '1px solid #fef08a' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#713f12' }}>
                    <FileText size={16} color="#854d0e" /> {item.closingDocName || 'Dokumen Bukti Hasil'}
                  </div>
                  {(closingDoc || item.closingDocUrl) && (
                    <FileActionButtons
                      docId={closingDoc?.id}
                      fileUrl={closingDoc?.fileUrl || item.closingDocUrl}
                      fileName={item.closingDocName || closingDoc?.fileName || 'Dokumen_Hasil.pdf'}
                      previewLabel="Preview & Telaah"
                      downloadLabel="Unduh PDF"
                      variant="dark"
                    />
                  )}
                </div>
                {item.closingNotes && (
                  <p style={{ margin: '8px 0 0', fontSize: 12, color: '#713f12', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                    <strong>Ringkasan Konsultan:</strong> {item.closingNotes}
                  </p>
                )}
              </div>

              {item.documents?.length > 0 && (
                <div style={{ background: '#fff', borderRadius: 8, padding: 10, border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8 }}>
                    Berkas Perkara Terlampir ({item.documents.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {item.documents.map((d) => (
                      <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12 }}>
                        <span style={{ color: '#0f172a', fontWeight: 500 }}>{d.fileName}</span>
                        <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {item.status === 'MENUNGGU_VERIFIKASI_SEKRETARIS' ? (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectCase(item);
                      setRejectionReason('');
                    }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                  >
                    <XCircle size={14} /> Minta Perbaikan
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccCase(item)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                  >
                    <CheckCircle2 size={14} /> Setujui (ACC) Selesai
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 12, color: '#16a34a', fontWeight: 600 }}>
                    Telah di-ACC: {item.closingApprovedAt ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.closingApprovedAt)) : '-'}
                  </span>
                  <button
                    type="button"
                    onClick={() => router.push('/sekretaris/dossier')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: '#fff', color: '#334155', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                  >
                    <Building2 size={13} /> Buka Buku Induk Dossier
                  </button>
                </div>
              )}
            </div>
          );
        }}
      />

      {/* Modal Konfirmasi ACC */}
      {accCase && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'grid', placeItems: 'center', padding: 20, zIndex: 1000,
          }}
          onClick={() => setAccCase(null)}
        >
          <div
            style={{
              background: '#fff', borderRadius: 14, padding: '26px 28px',
              width: '100%', maxWidth: 500, boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: '#dcfce7', color: '#16a34a', display: 'grid', placeItems: 'center' }}>
                <CheckCircle2 size={24} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0f172a' }}>
                  Konfirmasi ACC Penyelesaian Perkara
                </h3>
                <span style={{ fontSize: 12, color: '#64748b' }}>Kode Perkara: {accCase.code}</span>
              </div>
            </div>

            <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.6, marginBottom: 18 }}>
              Apakah Anda yakin telah menelaah dan menyetujui dokumen hasil <strong>"{accCase.closingDocName || 'Dokumen Hasil'}"</strong> untuk perkara ini? Status perkara akan resmi berubah menjadi <strong>SELESAI</strong> dan berkas akan siap untuk diarsipkan ke Buku Induk Dossier.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setAccCase(null)}
                disabled={submittingAcc}
                style={{
                  background: 'none', border: '1px solid #cbd5e1',
                  padding: '8px 16px', borderRadius: 8, fontSize: 13,
                  color: '#64748b', cursor: 'pointer', fontWeight: 600
                }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmAcc}
                disabled={submittingAcc}
                style={{
                  background: '#16a34a', color: '#fff',
                  border: 'none', padding: '9px 18px', borderRadius: 8,
                  fontSize: 13, fontWeight: 700, cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', gap: 6
                }}
              >
                <CheckCircle2 size={16} />
                {submittingAcc ? 'Memproses ACC...' : 'Ya, Setujui (ACC) Perkara'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Penolakan / Permintaan Revisi */}
      {rejectCase && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'grid', placeItems: 'center', padding: 20, zIndex: 1000,
          }}
          onClick={() => setRejectCase(null)}
        >
          <div
            style={{
              background: '#fff', borderRadius: 14, padding: '26px 28px',
              width: '100%', maxWidth: 520, boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: '#fee2e2', color: '#dc2626', display: 'grid', placeItems: 'center' }}>
                <XCircle size={24} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#991b1b' }}>
                  Minta Perbaikan Berkas Akhir
                </h3>
                <span style={{ fontSize: 12, color: '#64748b' }}>Kode Perkara: {rejectCase.code}</span>
              </div>
            </div>

            <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.5, marginBottom: 16 }}>
              Status perkara akan dikembalikan ke <strong>PROSES</strong> pada workspace konsultan ({rejectCase.consultant?.user?.name || 'Konsultan'}). Konsultan akan menerima notifikasi beserta catatan alasan perbaikan yang Anda masukkan di bawah ini.
            </p>

            <form onSubmit={handleConfirmReject} noValidate>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Catatan Alasan Penolakan / Poin Revisi: <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                  placeholder="Misal: Berkas dokumen Berita Acara Mediasi belum memuat tanda tangan pihak termohon, atau format laporan akhir belum sesuai pedoman SOP."
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1px solid #cbd5e1', fontSize: 13, lineHeight: 1.5,
                    fontFamily: 'inherit', boxSizing: 'border-box'
                  }}
                />
                <span style={{ fontSize: 11, color: rejectionReason.trim().length < 10 ? '#dc2626' : '#16a34a', display: 'block', marginTop: 4 }}>
                  Minimal 10 karakter ({rejectionReason.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setRejectCase(null)}
                  disabled={submittingReject}
                  style={{
                    background: 'none', border: '1px solid #cbd5e1',
                    padding: '8px 16px', borderRadius: 8, fontSize: 13,
                    color: '#64748b', cursor: 'pointer', fontWeight: 600
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingReject}
                  style={{
                    background: '#dc2626', color: '#fff',
                    border: 'none', padding: '9px 18px', borderRadius: 8,
                    fontSize: 13, fontWeight: 700, cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', gap: 6
                  }}
                >
                  <XCircle size={16} />
                  {submittingReject ? 'Mengirimkan...' : 'Kirim Permintaan Perbaikan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
