'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  UploadCloud,
  Trash2,
  CheckCircle2,
  FileText,
  CheckSquare,
  Square,
  Download,
  Clock,
  Send,
  RotateCcw,
} from 'lucide-react';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../lib/fileLimits';
import { splitFileName, renameFileObject } from '../../lib/fileNameHelper';
import FileActionButtons from './FileActionButtons';
import SafePdfIframe from './SafePdfIframe';
import UploadFileNameInput from './UploadFileNameInput';
import PdfDropzoneInput from './PdfDropzoneInput';
import TaskStatusBadge from './TaskStatusBadge';
import { showToast } from './GlobalToast';

export default function JadwalGelarKasusActions({
  hearingId,
  stage,
  role,
  loFileName,
  loFileUrl,
  invitedOfficials = [],
  allLkbhUsers = [],
  mode = 'all',
}) {
  const router = useRouter();
  const recipientPool = allLkbhUsers.length > 0 ? allLkbhUsers : invitedOfficials;

  const [pdfFile, setPdfFile] = useState(null);
  const [pdfBaseName, setPdfBaseName] = useState('');
  const [pdfExt, setPdfExt] = useState('.pdf');
  const [selectedIds, setSelectedIds] = useState(() => recipientPool.map((u) => u.id));
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [showReplaceLo, setShowReplaceLo] = useState(false);

  useEffect(() => {
    setSelectedIds((allLkbhUsers.length > 0 ? allLkbhUsers : invitedOfficials).map((u) => u.id));
    setShowReplaceLo(false);
  }, [hearingId]);

  const showMsg = (type, text) => {
    setMsg({ type, text });
    if (text) {
      showToast(text, type === 'error' ? 'error' : 'success', 4500);
      setTimeout(() => setMsg({ type: '', text: '' }), 5000);
    }
  };

  const handlePdfPick = (e) => {
    const f = e.target.files?.[0] || null;
    if (f) {
      const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        const errMsg = 'File Legal Opinion wajib berformat PDF (.pdf).';
        showToast(errMsg, 'error', 4500);
        if (e.target && 'value' in e.target) e.target.value = '';
        setPdfFile(null);
        setPdfBaseName('');
        setPdfExt('.pdf');
        return;
      }
      const err = validateClientFileSize(f, { kind: 'document' });
      if (err) {
        showToast(err, 'error', 4500);
        if (e.target && 'value' in e.target) e.target.value = '';
        setPdfFile(null);
        setPdfBaseName('');
        setPdfExt('.pdf');
        return;
      }
      const parts = splitFileName(f.name, '.pdf');
      setPdfBaseName(parts.baseName);
      setPdfExt(parts.ext || '.pdf');
    } else {
      setPdfBaseName('');
      setPdfExt('.pdf');
    }
    setMsg({ type: '', text: '' });
    setPdfFile(f);
  };

  const toggleRecipient = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allSelected = recipientPool.length > 0 && selectedIds.length === recipientPool.length;
  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(recipientPool.map((u) => u.id));
  };

  const handleUploadLo = async (e) => {
    e.preventDefault();
    if (!pdfFile) {
      showToast(
        role === 'KEPALA_LKBH'
          ? 'Pilih file PDF Legal Opinion yang sudah ditandatangani Ketua STHM / Pembina STHM.'
          : 'Pilih file PDF Draf Legal Opinion hasil Gelar Kasus terlebih dahulu.',
        'error',
        4500
      );
      return;
    }
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.set('file', renameFileObject(pdfFile, pdfBaseName));
      const res = await fetch(`/api/gelar-kasus/${hearingId}/legal-opinion`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah Legal Opinion.');
      showMsg('success', data.message);
      setPdfFile(null);
      setPdfBaseName('');
      setPdfExt('.pdf');
      setShowReplaceLo(false);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    if (selectedIds.length === 0) {
      setMsg({ type: 'error', text: 'Pilih minimal satu pengguna LKBH penerima Legal Opinion.' });
      return;
    }
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch(`/api/gelar-kasus/${hearingId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipientIds: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyelesaikan gelar kasus.');
      showMsg('success', data.message);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    const ok = window.confirm(
      'Yakin ingin menghapus jadwal Gelar Kasus ini? Jadwal akan ikut terhapus di seluruh halaman pejabat lainnya.'
    );
    if (!ok) return;

    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch(`/api/gelar-kasus/${hearingId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus jadwal.');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setLoading(false);
    }
  };

  const normalizedLoUrl = loFileUrl
    ? loFileUrl.startsWith('/') || loFileUrl.startsWith('http')
      ? loFileUrl
      : `/${loFileUrl}`
    : '';

  const showLoSection = mode === 'all' || mode === 'lo';
  const showJadwalSection = mode === 'all' || mode === 'jadwal';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {msg.text && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 10,
            fontSize: 'var(--fs-sm)',
            fontWeight: 600,
            background: msg.type === 'error' ? 'var(--status-danger-bg)' : 'var(--status-success-bg)',
            color: msg.type === 'error' ? 'var(--txt-danger)' : 'var(--txt-success)',
            border: `1.5px solid ${msg.type === 'error' ? 'var(--status-danger-border)' : 'var(--status-success-border)'}`,
          }}
        >
          {msg.text}
        </div>
      )}

      {/* SEKRETARIS: Unggah Draf PDF Legal Opinion hasil gelar kasus -> dikirim ke Kepala LKBH */}
      {showLoSection && role === 'SEKRETARIS' && ['GELAR_KASUS', 'GELAR_KASUS_LO_SENT'].includes(stage) && (
        <div className="ui-task-tray" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ui-task-tray-label">
            <span className="ui-task-tray-dot" />
            TUGAS SEKRETARIS · DRAF LEGAL OPINION (LO)
          </div>

          {/* Kartu 1: Template Resmi & Status Draf Terkirim */}
          <div className="ui-task-card">
            <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div className="ui-task-icon-box">
                    <FileText size={15} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      1. Template Resmi Legal Opinion
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                      Unduh format Word (.docx) untuk menyusun draf hasil Rapat Gelar Kasus.
                    </div>
                  </div>
                </div>
                <a
                  href="/templates/Template_Legal_Opinion_LKBH_STHM.docx"
                  download
                  className="ui-download-btn"
                  style={{ textDecoration: 'none', flexShrink: 0 }}
                >
                  <Download size={14} /> Unduh Template (.docx)
                </a>
              </div>

              {stage === 'GELAR_KASUS_LO_SENT' && normalizedLoUrl && (
                <div className="ui-file-uploaded-banner">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1, flexWrap: 'wrap' }}>
                    <span className="ui-file-uploaded-badge">
                      <CheckCircle2 size={12} /> Terkirim
                    </span>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-info)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {loFileName}
                    </div>
                  </div>
                  <FileActionButtons
                    fileUrl={normalizedLoUrl}
                    fileName={loFileName || 'Draf_Legal_Opinion.pdf'}
                    previewLabel="Preview"
                    downloadLabel="Unduh PDF"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Kartu 2: Unggah & Kirim Draf PDF */}
          <div className="ui-task-card">
            <div className="ui-task-card-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="ui-task-icon-box">
                    <UploadCloud size={15} />
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      2. Unggah &amp; Kirim Draf Legal Opinion (PDF)
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                      Kirim PDF draf ke Kepala LKBH (maks. {MAX_DOCUMENT_SIZE_MB} MB) untuk ditandatangani Ketua STHM.
                    </div>
                  </div>
                </div>
                <TaskStatusBadge done={stage === 'GELAR_KASUS_LO_SENT'} pendingLabel="Perlu Aksi" doneLabel="Draf Terkirim" />
              </div>
            </div>

            {loFileUrl && !showReplaceLo ? (
              <div className="ui-task-card-body">
                <div className="ui-file-replace-box">
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.5 }}>
                    Draf PDF sudah terkirim ke Kepala LKBH. Perlu mengganti dengan revisi baru?
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowReplaceLo(true)}
                    className="btn-secondary"
                    style={{ padding: '7px 13px', fontSize: 'var(--fs-xs)', display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
                  >
                    <RotateCcw size={13} /> Ganti / Perbarui Draf PDF
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUploadLo} className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <PdfDropzoneInput
                  file={pdfFile}
                  onChange={handlePdfPick}
                  disabled={loading}
                  title="Klik untuk memilih Draf Legal Opinion (.pdf)"
                  subtitle={`Format PDF (.pdf) · Maksimal ${MAX_DOCUMENT_SIZE_MB} MB`}
                />

                {pdfFile && (
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <UploadFileNameInput
                      baseName={pdfBaseName}
                      ext={pdfExt}
                      disabled={loading}
                      onChange={setPdfBaseName}
                      label="Nama File sebelum diunggah"
                    />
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
                      : loFileUrl
                      ? 'Perbarui & Kirim Ulang Draf ke Kepala LKBH'
                      : 'Kirim Draf Legal Opinion ke Kepala LKBH'}
                  </button>
                  {loFileUrl && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setShowReplaceLo(false);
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
              </form>
            )}
          </div>
        </div>
      )}

      {/* SEKRETARIS: Info jika Kepala LKBH sudah unggah versi bertanda tangan Ketua STHM */}
      {showLoSection && role === 'SEKRETARIS' && stage === 'GELAR_KASUS_LO_SIGNED' && (
        <div
          style={{
            padding: '14px 16px',
            borderRadius: 12,
            background: 'var(--bg-tint-green)',
            border: '1.5px solid var(--border-brand)',
            color: 'var(--txt-brand)',
            fontSize: 'var(--fs-sm)',
            fontWeight: 600,
            lineHeight: 1.6,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <Clock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            Kepala LKBH telah mengunggah PDF Legal Opinion bertanda tangan Ketua STHM / Pembina STHM (<strong>{loFileName}</strong>). Menunggu Kepala LKBH menyebarkannya ke seluruh pengguna LKBH untuk menyelesaikan Gelar Kasus.
          </div>
        </div>
      )}

      {/* KEPALA LKBH: Info jika Draf LO belum diunggah Sekretaris */}
      {showLoSection && role === 'KEPALA_LKBH' && stage === 'GELAR_KASUS' && (
        <div
          style={{
            padding: '14px 16px',
            borderRadius: 12,
            background: 'var(--status-warning-bg)',
            border: '1.5px solid var(--status-warning-border)',
            color: 'var(--txt-warning)',
            fontSize: 'var(--fs-sm)',
            fontWeight: 600,
            lineHeight: 1.6,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <Clock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            Menunggu Sekretaris mengunggah Draf PDF Legal Opinion hasil Gelar Kasus. Setelah dikirimkan, Anda dapat mengunduh draf tersebut untuk dimintakan tanda tangan Ketua STHM / Pembina STHM secara offline.
          </div>
        </div>
      )}

      {/* KEPALA LKBH: Tahap 2A — Preview Draf LO dari Sekretaris + Unggah PDF LO Bertanda Tangan Ketua STHM */}
      {showLoSection && role === 'KEPALA_LKBH' && stage === 'GELAR_KASUS_LO_SENT' && normalizedLoUrl && (
        <div className="ui-task-tray" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ui-task-tray-label">
            <span className="ui-task-tray-dot" />
            TUGAS KEPALA LKBH · TANDA TANGAN &amp; UNGGAH LEGAL OPINION
          </div>

          {/* Kartu 1: Draf LO dari Sekretaris */}
          <div className="ui-task-card">
            <div className="ui-task-card-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div className="ui-task-icon-box">
                    <FileText size={15} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      1. Draf Legal Opinion dari Sekretaris
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {loFileName}
                    </div>
                  </div>
                </div>
                <FileActionButtons
                  fileUrl={normalizedLoUrl}
                  fileName={loFileName || 'Draf_Legal_Opinion.pdf'}
                  previewLabel="Preview Layar Penuh"
                  downloadLabel="Unduh Draf PDF"
                />
              </div>
            </div>
            <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <SafePdfIframe
                src={normalizedLoUrl}
                title={`Preview ${loFileName}`}
                style={{ width: '100%', height: 360, border: '1px solid var(--border-subtle)', borderRadius: 9 }}
              />
              <div
                style={{
                  padding: '11px 13px',
                  borderRadius: 9,
                  background: 'var(--status-warning-bg)',
                  border: '1px solid var(--status-warning-border)',
                  color: 'var(--txt-warning)',
                  fontSize: 'var(--fs-sm)',
                  lineHeight: 1.55,
                }}
              >
                <strong>Langkah Berikutnya:</strong> Unduh dan cetak Draf Legal Opinion di atas untuk dimintakan <strong>tanda tangan Ketua STHM / Pembina STHM secara offline</strong>, lalu unggah versi bertanda tangan di bawah ini.
              </div>
            </div>
          </div>

          {/* Kartu 2: Unggah PDF LO Bertanda Tangan */}
          <div className="ui-task-card">
            <div className="ui-task-card-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="ui-task-icon-box">
                    <UploadCloud size={15} />
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      2. Unggah PDF Legal Opinion Bertanda Tangan
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                      Unggah dokumen LO yang sudah ditandatangani Ketua STHM / Pembina STHM.
                    </div>
                  </div>
                </div>
                <TaskStatusBadge done={false} pendingLabel="Perlu Aksi" />
              </div>
            </div>
            <form onSubmit={handleUploadLo} className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <PdfDropzoneInput
                file={pdfFile}
                onChange={handlePdfPick}
                disabled={loading}
                title="Klik untuk memilih PDF LO Bertanda Tangan"
                subtitle={`Format PDF (.pdf) · Maksimal ${MAX_DOCUMENT_SIZE_MB} MB`}
              />

              {pdfFile && (
                <UploadFileNameInput
                  baseName={pdfBaseName}
                  ext={pdfExt}
                  disabled={loading}
                  onChange={setPdfBaseName}
                  label="Nama File sebelum diunggah"
                />
              )}

              <button
                type="submit"
                disabled={loading || !pdfFile}
                style={{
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
                <UploadCloud size={16} /> {loading ? 'Mengunggah...' : 'Unggah PDF LO Bertanda Tangan'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* KEPALA LKBH: Tahap 2B — Preview LO Bertanda Tangan + Sebarkan ke Seluruh Pengguna LKBH & Selesaikan Gelar Kasus */}
      {showLoSection && role === 'KEPALA_LKBH' && stage === 'GELAR_KASUS_LO_SIGNED' && normalizedLoUrl && (
        <div className="ui-task-tray" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ui-task-tray-label">
            <span className="ui-task-tray-dot" />
            TUGAS KEPALA LKBH · SEBARKAN LEGAL OPINION &amp; SELESAIKAN GELAR KASUS
          </div>

          {/* Kartu 1: Pratinjau LO Bertanda Tangan */}
          <div className="ui-task-card">
            <div className="ui-task-card-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div className="ui-task-icon-box">
                    <FileText size={15} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      1. Legal Opinion Bertanda Tangan Ketua STHM
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {loFileName}
                    </div>
                  </div>
                </div>
                <FileActionButtons
                  fileUrl={normalizedLoUrl}
                  fileName={loFileName || 'Legal_Opinion_TTD.pdf'}
                  previewLabel="Preview Layar Penuh"
                  downloadLabel="Unduh PDF"
                />
              </div>
            </div>

            <div className="ui-task-card-body">
              <SafePdfIframe
                src={normalizedLoUrl}
                title={`Preview ${loFileName}`}
                style={{ width: '100%', height: 360, border: '1px solid var(--border-subtle)', borderRadius: 9 }}
              />
            </div>
          </div>

          {/* Kartu 2: Ganti File LO (Opsional) */}
          <div className="ui-task-card">
            <div className="ui-task-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="ui-task-icon-box">
                  <UploadCloud size={15} />
                </div>
                <div>
                  <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                    2. Ganti File PDF LO Bertanda Tangan (Opsional)
                  </div>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                    Lewati langkah ini jika dokumen di atas sudah sesuai.
                  </div>
                </div>
              </div>
            </div>

            {!showReplaceLo ? (
              <div className="ui-task-card-body">
                <div className="ui-file-replace-box">
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', lineHeight: 1.5 }}>
                    PDF LO bertanda tangan sudah siap disebarkan. Klik jika ingin mengganti file.
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowReplaceLo(true)}
                    className="btn-secondary"
                    style={{ padding: '7px 13px', fontSize: 'var(--fs-xs)', display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
                  >
                    <RotateCcw size={13} /> Ganti File PDF LO
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUploadLo} className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <PdfDropzoneInput
                  file={pdfFile}
                  onChange={handlePdfPick}
                  disabled={loading}
                  title="Klik untuk mengganti file PDF LO bertanda tangan"
                  subtitle={`Format PDF (.pdf) · Maksimal ${MAX_DOCUMENT_SIZE_MB} MB`}
                />
                {pdfFile && (
                  <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
                    <UploadFileNameInput
                      baseName={pdfBaseName}
                      ext={pdfExt}
                      disabled={loading}
                      onChange={setPdfBaseName}
                      label="Nama File"
                    />
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {pdfFile && (
                    <button
                      type="submit"
                      disabled={loading}
                      style={{
                        padding: '9px 16px',
                        borderRadius: 9,
                        border: 'none',
                        background: 'var(--brand-primary)',
                        color: 'var(--txt-on-dark)',
                        fontSize: 'var(--fs-sm)',
                        fontWeight: 700,
                        cursor: loading ? 'wait' : 'pointer',
                      }}
                    >
                      Perbarui PDF
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setShowReplaceLo(false);
                      setPdfFile(null);
                      setPdfBaseName('');
                    }}
                    className="btn-secondary"
                    style={{ padding: '8px 14px', fontSize: 'var(--fs-sm)' }}
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Kartu 3: Sebarkan ke Pengguna LKBH & Selesaikan */}
          <div className="ui-task-card">
            <div className="ui-task-card-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="ui-task-icon-box">
                    <Send size={15} />
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      3. Sebarkan Legal Opinion ({selectedIds.length} / {recipientPool.length})
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                      Pilih penerima internal lalu selesaikan Rapat Gelar Kasus.
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <TaskStatusBadge done={false} pendingLabel="Perlu Aksi" />
                  <button
                    type="button"
                    onClick={toggleAll}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '5px 11px',
                      borderRadius: 7,
                      border: '1px solid var(--border-strong)',
                      background: 'var(--bg-card)',
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 700,
                      cursor: 'pointer',
                      color: 'var(--txt-primary)',
                    }}
                  >
                    {allSelected ? <CheckSquare size={14} /> : <Square size={14} />}
                    {allSelected ? 'Hapus Semua' : 'Pilih Semua'}
                  </button>
                </div>
              </div>
            </div>

            <div className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {recipientPool.map((u) => {
                  const checked = selectedIds.includes(u.id);
                  return (
                    <label
                      key={u.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        padding: '9px 11px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        background: checked ? 'var(--status-success-bg)' : 'var(--bg-subtle)',
                        border: `1.5px solid ${checked ? 'var(--status-success-border)' : '#E2DDD1'}`,
                        fontSize: 'var(--fs-sm)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRecipient(u.id)}
                        style={{ width: 16, height: 16, accentColor: '#1F4E42' }}
                      />
                      <strong style={{ color: 'var(--txt-primary)' }}>{u.name}</strong>
                      {u.roleLabel && (
                        <span
                          style={{
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: 'var(--bg-tint-green)',
                            color: 'var(--txt-brand)',
                            border: '1px solid var(--border-brand)',
                          }}
                        >
                          {u.roleLabel}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={loading || selectedIds.length === 0}
                onClick={handleComplete}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '12px 18px',
                  borderRadius: 10,
                  border: 'none',
                  background: selectedIds.length === 0 ? '#9CA8A2' : 'var(--brand-primary)',
                  color: 'var(--txt-on-dark)',
                  fontSize: 'var(--fs-sm)',
                  fontWeight: 700,
                  cursor: loading ? 'wait' : selectedIds.length === 0 ? 'not-allowed' : 'pointer',
                }}
              >
                <Send size={16} />
                {loading
                  ? 'Menyelesaikan...'
                  : `Selesaikan Gelar Kasus & Sebar Legal Opinion (${selectedIds.length} Pengguna)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KEPALA LKBH: Tombol Hapus hanya tampil jika Legal Opinion belum keluar */}
      {showJadwalSection && role === 'KEPALA_LKBH' && !loFileUrl && stage !== 'GELAR_KASUS_SELESAI' && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            disabled={loading}
            onClick={handleDelete}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 14px',
              borderRadius: 9,
              border: '1.5px solid var(--status-danger-border)',
              background: 'var(--status-danger-bg)',
              color: 'var(--txt-danger)',
              fontSize: 'var(--fs-sm)',
              fontWeight: 700,
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            <Trash2 size={15} /> Hapus Jadwal Gelar Kasus
          </button>
        </div>
      )}
    </div>
  );
}
