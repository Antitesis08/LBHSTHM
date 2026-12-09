'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, FileText, CheckCircle2, Clock, Download } from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import ClientCaseSelector from '../../../src/components/ClientCaseSelector';
import { showValidationAlert } from '../../../lib/inputSanitizer';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../../lib/fileLimits';
import InlineNotice from '../../../src/components/InlineNotice';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';

export default function SuratTugasClient({ cases }) {
  const router = useRouter();
  const [selectedCase, setSelectedCase] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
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
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      const errMsg = 'Ketentuan sistem: file Surat Tugas / SPRIN wajib berformat PDF (.pdf).';
      showValidationAlert(errMsg);
      showSprinMsg('error', errMsg);
      e.target.value = '';
      setPdfFile(null);
      return;
    }
    const sizeErr = validateClientFileSize(file, { kind: 'document' });
    if (sizeErr) {
      showValidationAlert(sizeErr);
      showSprinMsg('error', sizeErr);
      e.target.value = '';
      setPdfFile(null);
      return;
    }
    setSprinMsg({ type: '', text: '' });
    setPdfFile(file);
  };

  const handleLoFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setLoFile(null);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      const errMsg = 'Ketentuan sistem: file Legal Opinion wajib berformat PDF (.pdf).';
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
      fd.set('file', pdfFile);

      const res = await fetch(`/api/cases/${selectedCase.id}/surat-tugas`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim PDF Surat Tugas.');

      showSprinMsg('success', data.message);
      setSelectedCase((prev) =>
        prev ? { ...prev, powerOfAttorneyUrl: data.case.powerOfAttorneyUrl } : prev
      );
      setPdfFile(null);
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
    <div>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Sekretaris', href: '/sekretaris/dashboard' },
          { label: 'Surat Tugas (SPRIN)' },
        ]}
        backHref="/sekretaris/dashboard"
      />
      <div style={{ marginBottom: 22 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          SOP-03: Surat Perintah (SPRIN) / Surat Kuasa — Khusus SPRIN
        </span>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0 6px' }}>
          Pengiriman Surat Tugas (SPRIN) ke Kepala LKBH
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.55 }}>
          Halaman ini khusus untuk pengunggahan PDF <strong>Surat Perintah / Surat Tugas (SPRIN)</strong> bertanda tangan Ketua STHM (maks. {MAX_DOCUMENT_SIZE_MB} MB) setelah Gelar Kasus selesai. Untuk pengiriman Legal Opinion (LO), gunakan menu terpisah <strong>Kirim LO ke Kepala LKBH</strong>.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
          <a
            href="/templates/Template_Surat_Tugas_SPRIN_LKBH_STHM.docx"
            download
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 13px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #86efac', color: '#15803d', fontSize: 12.5, fontWeight: 700, textDecoration: 'none' }}
          >
            <Download size={14} /> Unduh Template Surat Tugas / SPRIN (.docx)
          </a>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 20, alignItems: 'start' }}>
        <ClientCaseSelector
          cases={cases}
          selectedCaseId={selectedCase?.id}
          onSelectCase={handleSelect}
          isPendingFn={(c) => !c.powerOfAttorneyUrl}
          title="Klien — Surat Tugas"
          emptyText="Belum ada perkara terverifikasi yang membutuhkan Surat Tugas."
          accentColor="#0369a1"
          accentBg="#f0f9ff"
          renderCaseBadge={(c) => {
            const hasSprin = Boolean(c.powerOfAttorneyUrl);
            return (
              <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: hasSprin ? '#dcfce7' : '#fef3c7', color: hasSprin ? '#15803d' : '#b45309' }}>
                {hasSprin ? 'PDF Terkirim' : 'Belum Upload PDF'}
              </span>
            );
          }}
          renderCaseMeta={(c) => `Status: ${c.status}`}
        />

        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 22 }}>
          {!selectedCase ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8', fontSize: 13 }}>
              Klik nama klien di sebelah kiri untuk membuka daftar kasusnya, lalu pilih kasus untuk unggah PDF Surat Tugas.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>{selectedCase.code}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd' }}>
                    Klien: {selectedCase.client?.name || '-'}
                  </span>
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 700 }}>{selectedCase.title}</h2>
                <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                  Petugas Ditugaskan: <strong>{selectedCase.consultant?.user?.name || 'Belum ditugaskan'}</strong>
                </div>
              </div>

              {!selectedCase.hasCompletedGelarKasus ? (
                <div style={{ padding: 16, borderRadius: 10, background: '#fffbeb', border: '1px solid #f59e0b', color: '#92400e', fontSize: 13, lineHeight: 1.55 }}>
                  <strong>Tahapan Surat Tugas (SPRIN) Terkunci untuk Perkara {selectedCase.code}:</strong>
                  <div style={{ marginTop: 4 }}>
                    Perkara ini belum menyelesaikan fase <strong>Rapat Gelar Kasus</strong>. Pastikan jadwal Gelar Kasus telah dilaksanakan, PDF Legal Opinion diunggah, dan Kepala LKBH telah menandai Gelar Kasus selesai terlebih dahulu. <em>(Kunci ini hanya berlaku untuk perkara ini dan tidak membatasi perkara lain.)</em>
                  </div>
                </div>
              ) : (
              <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
                  File PDF Surat Perintah / Surat Kuasa (Bertanda Tangan Ketua STHM) *
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    required
                    onChange={handleFileChange}
                  />
                </label>

                {pdfFile && draftPreviewUrl && (
                  <div style={{ border: '1.5px solid #93c5fd', borderRadius: 10, padding: 14, background: '#eff6ff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: '#1e40af' }}>
                        <FileText size={15} /> Preview Draft Sebelum Dikirim: {pdfFile.name} ({Math.max(1, Math.round(pdfFile.size / 1024))} KB)
                      </div>
                      <FileActionButtons
                        fileUrl={draftPreviewUrl}
                        fileName={pdfFile.name}
                        previewLabel="Preview Layar Penuh"
                        downloadLabel="Unduh Draft PDF"
                      />
                    </div>
                    <iframe
                      src={draftPreviewUrl}
                      title="Preview Draft PDF Surat Perintah / Surat Kuasa"
                      style={{ width: '100%', height: 360, border: '1px solid #bfdbfe', borderRadius: 8, background: '#fff' }}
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
                    gap: 8,
                    padding: '10px 16px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#0369a1',
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: loading || !pdfFile ? 'not-allowed' : 'pointer',
                  }}
                >
                  <UploadCloud size={15} /> {loading ? 'Mengirim...' : previewUrl ? 'Perbarui & Kirim Ulang PDF ke Kepala LKBH' : 'Kirim PDF Surat Tugas ke Kepala LKBH'}
                </button>
                <InlineNotice notice={sprinMsg} style={{ marginTop: 0 }} />
              </form>
              )}

              {previewUrl && (
                <div style={{ border: '1px solid #cbd5e1', borderRadius: 10, padding: 14, background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#166534' }}>
                      <CheckCircle2 size={16} /> Preview PDF Surat Tugas Terkirim ({selectedCase.sprinNumber || 'SPRIN'})
                    </div>
                    <FileActionButtons
                      fileUrl={previewUrl}
                      fileName={`Surat_Tugas_${selectedCase.code}.pdf`}
                      previewLabel="Preview Layar Penuh"
                      downloadLabel="Unduh PDF"
                    />
                  </div>
                  <iframe
                    src={previewUrl}
                    title="Preview PDF Surat Perintah / Surat Kuasa"
                    style={{ width: '100%', height: 380, border: '1px solid #cbd5e1', borderRadius: 8, background: '#fff' }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
