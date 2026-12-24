'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, UploadCloud, FileText, CheckCircle2, Clock, Download } from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import ClientCaseSelector from '../../../src/components/ClientCaseSelector';
import { showValidationAlert } from '../../../lib/inputSanitizer';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../../lib/fileLimits';
import { splitFileName, buildFinalFileName, renameFileObject } from '../../../lib/fileNameHelper';
import InlineNotice from '../../../src/components/InlineNotice';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import UploadFileNameInput from '../../../src/components/UploadFileNameInput';

export default function SuratTugasClient({ cases }) {
  const router = useRouter();
  const [selectedCase, setSelectedCase] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfBaseName, setPdfBaseName] = useState('');
  const [pdfExt, setPdfExt] = useState('.pdf');
  const [draftPreviewUrl, setDraftPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);

  // Legal Opinion (bertanda tangan Ketua STHM)
  const [loFile, setLoFile] = useState(null);
  const [loDraftPreviewUrl, setLoDraftPreviewUrl] = useState('');
  const [loadingLo, setLoadingLo] = useState(false);

  const [sprinMsg, setSprinMsg] = useState({ type: '', text: '' });
  const [loMsg, setLoMsg] = useState({ type: '', text: '' });

  const showSprinMsg = (type, text) => {
    setSprinMsg({ type, text });
    if (text) setTimeout(() => setSprinMsg({ type: '', text: '' }), 5000);
  };

  const showLoMsg = (type, text) => {
    setLoMsg({ type, text });
    if (text) setTimeout(() => setLoMsg({ type: '', text: '' }), 5000);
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

  useEffect(() => {
    if (!loFile) {
      setLoDraftPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(loFile);
    setLoDraftPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [loFile]);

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

  const handleLoFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setLoFile(null);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      const errMsg = 'File Legal Opinion wajib berformat PDF (.pdf).';
      showValidationAlert(errMsg);
      showLoMsg('error', errMsg);
      e.target.value = '';
      setLoFile(null);
      return;
    }
    const sizeErr = validateClientFileSize(file, { kind: 'document' });
    if (sizeErr) {
      showValidationAlert(sizeErr);
      showLoMsg('error', sizeErr);
      e.target.value = '';
      setLoFile(null);
      return;
    }
    setLoMsg({ type: '', text: '' });
    setLoFile(file);
  };

  const handleSelect = (c) => {
    setSelectedCase(c);
    setPdfFile(null);
    setPdfBaseName('');
    setPdfExt('.pdf');
    setLoFile(null);
    setSprinMsg({ type: '', text: '' });
    setLoMsg({ type: '', text: '' });
  };

  const handleUploadLo = async (e) => {
    e.preventDefault();
    if (!selectedCase || !loFile) {
      showLoMsg('error', 'Pilih file PDF Legal Opinion bertanda tangan Ketua STHM terlebih dahulu.');
      return;
    }

    setLoadingLo(true);
    setLoMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.set('file', loFile);
      fd.set('docKind', 'LEGAL_OPINION');

      const res = await fetch(`/api/cases/${selectedCase.id}/surat-tugas`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim PDF Legal Opinion.');

      showLoMsg('success', data.message);
      setSelectedCase((prev) => (prev ? { ...prev, legalOpinionDoc: data.document } : prev));
      setLoFile(null);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      showLoMsg('error', err.message);
    } finally {
      setLoadingLo(false);
    }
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

  const loSentUrl = selectedCase?.legalOpinionDoc?.fileUrl
    ? selectedCase.legalOpinionDoc.fileUrl.startsWith('/') || selectedCase.legalOpinionDoc.fileUrl.startsWith('http')
      ? selectedCase.legalOpinionDoc.fileUrl
      : `/${selectedCase.legalOpinionDoc.fileUrl}`
    : '';

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', paddingBottom: 48 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Surat Perintah (SPRIN)' },
        ]}
        backHref="/sekretaris/dashboard"
      />
      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
          SOP-03 · Surat Perintah (SPRIN) / Surat Kuasa
        </span>
        <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, color: 'var(--ink)', margin: '6px 0 8px', letterSpacing: '-0.02em' }}>
          Pengiriman Surat Perintah (SPRIN) ke Kepala LKBH
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)', lineHeight: 1.6 }}>
          {!selectedCase
            ? 'Langkah 1: Pilih nama klien dan kasus untuk mengunggah PDF Surat Perintah (SPRIN).'
            : `Langkah 2: Unggah dan pratinjau PDF Surat Perintah (SPRIN) bertanda tangan Ketua STHM (maks. ${MAX_DOCUMENT_SIZE_MB} MB).`}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
          <a
            href="/templates/Template_Surat_Tugas_SPRIN_LKBH_STHM.docx"
            download
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 8, background: '#f0fdf4', border: '1.5px solid #86efac', color: '#15803d', fontSize: 14.5, fontWeight: 700, textDecoration: 'none' }}
          >
            <Download size={16} /> Unduh Template Surat Perintah / SPRIN (.docx)
          </a>
        </div>
      </div>

      {!selectedCase ? (
        <ClientCaseSelector
          cases={cases}
          selectedCaseId={null}
          onSelectCase={handleSelect}
          isPendingFn={(c) => !c.powerOfAttorneyUrl}
          title="Klien — Surat Perintah (SPRIN)"
          emptyText="Belum ada perkara terverifikasi yang membutuhkan Surat Perintah (SPRIN)."
          accentColor="#0369a1"
          accentBg="#f0f9ff"
          large={true}
          renderCaseBadge={(c) => {
            const hasSprin = Boolean(c.powerOfAttorneyUrl);
            return (
              <span style={{ fontSize: 13, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: hasSprin ? '#dcfce7' : '#fef3c7', color: hasSprin ? '#15803d' : '#b45309' }}>
                {hasSprin ? 'PDF Terkirim' : 'Belum Upload PDF'}
              </span>
            );
          }}
          renderCaseMeta={(c) => `Status: ${c.status}`}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <button
              type="button"
              onClick={() => setSelectedCase(null)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 16px',
                borderRadius: 8,
                border: '1.5px solid #cbd5e1',
                background: '#fff',
                color: '#0f172a',
                fontSize: 15,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={18} /> Kembali ke Daftar Klien
            </button>
          </div>

          <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 26, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                <span style={{ fontSize: 14.5, fontWeight: 700, color: '#475569' }}>{selectedCase.code}</span>
                <span style={{ fontSize: 14, fontWeight: 700, padding: '4px 12px', borderRadius: 999, background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd' }}>
                  Klien: {selectedCase.client?.name || '-'}
                </span>
              </div>
              <h2 style={{ margin: '4px 0 6px', fontSize: 22, fontWeight: 800, color: '#0f172a' }}>{selectedCase.title}</h2>
              <div style={{ fontSize: 15, color: '#475569' }}>
                Petugas Ditugaskan: <strong>{selectedCase.consultant?.user?.name || 'Belum ditugaskan'}</strong>
              </div>
            </div>

            {!selectedCase.hasCompletedGelarKasus ? (
              <div style={{ padding: 18, borderRadius: 10, background: '#fffbeb', border: '1.5px solid #f59e0b', color: '#92400e', fontSize: 15, lineHeight: 1.6 }}>
                <strong>Tahapan Surat Perintah (SPRIN) Terkunci untuk Perkara {selectedCase.code}:</strong>
                <div style={{ marginTop: 6 }}>
                  Perkara ini belum menyelesaikan fase <strong>Rapat Gelar Kasus</strong>. Pastikan jadwal Gelar Kasus telah dilaksanakan, PDF Legal Opinion bertanda tangan Ketua STHM diunggah, dan Kepala LKBH telah menyelesaikan &amp; menyebarkan Legal Opinion terlebih dahulu.
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 18, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                  File PDF Surat Perintah / Surat Kuasa (Bertanda Tangan Ketua STHM)
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    required
                    onChange={handleFileChange}
                    style={{ fontSize: 14.5 }}
                  />
                </label>

                {pdfFile && (
                  <UploadFileNameInput
                    baseName={pdfBaseName}
                    ext={pdfExt}
                    disabled={loading}
                    onChange={setPdfBaseName}
                    label="Nama File sebelum diunggah"
                  />
                )}

                {pdfFile && draftPreviewUrl && (
                  <div style={{ border: '1.5px solid #93c5fd', borderRadius: 10, padding: 16, background: '#eff6ff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, fontWeight: 700, color: '#1e40af' }}>
                        <FileText size={17} /> Preview Draft Sebelum Dikirim: {buildFinalFileName(pdfBaseName, pdfExt, pdfFile.name)} ({Math.max(1, Math.round(pdfFile.size / 1024))} KB)
                      </div>
                      <FileActionButtons
                        fileUrl={draftPreviewUrl}
                        fileName={buildFinalFileName(pdfBaseName, pdfExt, pdfFile.name)}
                        previewLabel="Preview Layar Penuh"
                        downloadLabel="Unduh Draft PDF"
                      />
                    </div>
                    <iframe
                      src={draftPreviewUrl}
                      title="Preview Draft PDF Surat Perintah / Surat Kuasa"
                      style={{ width: '100%', height: 400, border: '1px solid #bfdbfe', borderRadius: 8, background: '#fff' }}
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !pdfFile}
                  style={{
                    alignSelf: 'flex-start',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '13px 20px',
                    borderRadius: 10,
                    border: 'none',
                    background: loading || !pdfFile ? '#94a3b8' : '#0369a1',
                    color: '#fff',
                    fontSize: 15.5,
                    fontWeight: 700,
                    cursor: loading || !pdfFile ? 'not-allowed' : 'pointer',
                  }}
                >
                  <UploadCloud size={18} /> {loading ? 'Mengirim...' : previewUrl ? 'Perbarui & Kirim Ulang PDF ke Kepala LKBH' : 'Kirim PDF Surat Perintah (SPRIN) ke Kepala LKBH'}
                </button>
                <InlineNotice notice={sprinMsg} style={{ marginTop: 0 }} />
              </form>
            )}

            {previewUrl && (
              <div style={{ border: '1px solid #cbd5e1', borderRadius: 10, padding: 16, background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 700, color: '#166534' }}>
                    <CheckCircle2 size={18} /> Preview PDF Surat Perintah (SPRIN) Terkirim ({selectedCase.sprinNumber || 'SPRIN'})
                  </div>
                  <FileActionButtons
                    fileUrl={previewUrl}
                    fileName={`Surat_Perintah_${selectedCase.code}.pdf`}
                    previewLabel="Preview Layar Penuh"
                    downloadLabel="Unduh PDF"
                  />
                </div>
                <iframe
                  src={previewUrl}
                  title="Preview PDF Surat Perintah / Surat Kuasa"
                  style={{ width: '100%', height: 400, border: '1px solid #cbd5e1', borderRadius: 8, background: '#fff' }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
