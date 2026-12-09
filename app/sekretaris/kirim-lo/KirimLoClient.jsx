'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, FileText, CheckCircle2, Download } from 'lucide-react';
import FileActionButtons from '../../../src/components/FileActionButtons';
import ClientCaseSelector from '../../../src/components/ClientCaseSelector';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import { showToast } from '../../../src/components/GlobalToast';
import { showValidationAlert } from '../../../lib/inputSanitizer';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../../lib/fileLimits';

export default function KirimLoClient({ cases }) {
  const router = useRouter();
  const [selectedCase, setSelectedCase] = useState(null);
  const [loFile, setLoFile] = useState(null);
  const [loDraftPreviewUrl, setLoDraftPreviewUrl] = useState('');
  const [loadingLo, setLoadingLo] = useState(false);

  useEffect(() => {
    if (!loFile) {
      setLoDraftPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(loFile);
    setLoDraftPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [loFile]);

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
      showToast(errMsg, 'error');
      e.target.value = '';
      setLoFile(null);
      return;
    }
    const sizeErr = validateClientFileSize(file, { kind: 'document' });
    if (sizeErr) {
      showValidationAlert(sizeErr);
      showToast(sizeErr, 'error');
      e.target.value = '';
      setLoFile(null);
      return;
    }
    setLoFile(file);
  };

  const handleSelect = (c) => {
    setSelectedCase(c);
    setLoFile(null);
  };

  const handleUploadLo = async (e) => {
    e.preventDefault();
    if (!selectedCase || !loFile) {
      showToast('Pilih file PDF Legal Opinion bertanda tangan Ketua STHM terlebih dahulu.', 'error');
      return;
    }

    setLoadingLo(true);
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

      showToast(data.message || 'PDF Legal Opinion berhasil dikirim ke Kepala LKBH.', 'success');
      setSelectedCase((prev) => (prev ? { ...prev, legalOpinionDoc: data.document } : prev));
      setLoFile(null);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      showToast(err.message || 'Terjadi kesalahan jaringan.', 'error');
    } finally {
      setLoadingLo(false);
    }
  };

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
          { label: 'Kirim LO ke Kepala LKBH' },
        ]}
        backHref="/sekretaris/dashboard"
      />

      <div style={{ marginBottom: 22 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          SOP-02: Pengiriman Legal Opinion (LO) — Sekretaris LKBH
        </span>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0 6px' }}>
          Kirim Legal Opinion (LO) ke Kepala LKBH
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.55 }}>
          Unggah file PDF <strong>Legal Opinion</strong> bertanda tangan Ketua STHM (maks. {MAX_DOCUMENT_SIZE_MB} MB) agar Kepala LKBH dapat meninjau hasil Gelar Kasus dan menyelesaikan tahap Gelar Kasus sebelum Surat Tugas (SPRIN) diterbitkan.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
          <a
            href="/templates/Template_Legal_Opinion_LKBH_STHM.docx"
            download
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 13px', borderRadius: 8, background: '#f0f9ff', border: '1px solid #7dd3fc', color: '#0369a1', fontSize: 12.5, fontWeight: 700, textDecoration: 'none' }}
          >
            <Download size={14} /> Unduh Template Legal Opinion (.docx)
          </a>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 20, alignItems: 'start' }}>
        <ClientCaseSelector
          cases={cases}
          selectedCaseId={selectedCase?.id}
          onSelectCase={handleSelect}
          isPendingFn={(c) => !c.legalOpinionDoc}
          title="Klien — Pengiriman Legal Opinion"
          emptyText="Belum ada perkara terverifikasi untuk pengiriman Legal Opinion."
          accentColor="#16a34a"
          accentBg="#f0fdf4"
          renderCaseBadge={(c) => {
            const hasLo = Boolean(c.legalOpinionDoc);
            return (
              <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: hasLo ? '#dcfce7' : '#fef3c7', color: hasLo ? '#15803d' : '#b45309' }}>
                {hasLo ? 'LO Terkirim' : 'Belum Upload LO'}
              </span>
            );
          }}
          renderCaseMeta={(c) => `Status: ${c.status}`}
        />

        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 22 }}>
          {!selectedCase ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8', fontSize: 13 }}>
              Pilih klien dan perkara di sebelah kiri untuk mengunggah PDF Legal Opinion ke Kepala LKBH.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>{selectedCase.code}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0' }}>
                    Klien: {selectedCase.client?.name || '-'}
                  </span>
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 700 }}>{selectedCase.title}</h2>
                <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                  Petugas Ditugaskan: <strong>{selectedCase.consultant?.user?.name || 'Belum ditugaskan'}</strong>
                </div>
              </div>

              <form onSubmit={handleUploadLo} style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#14532d' }}>
                  File PDF Legal Opinion (Bertanda Tangan Ketua STHM) *
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    required
                    onChange={handleLoFileChange}
                  />
                </label>

                {loFile && loDraftPreviewUrl && (
                  <div style={{ border: '1.5px solid #86efac', borderRadius: 10, padding: 14, background: '#fff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: '#166534' }}>
                        <FileText size={15} /> Preview Draft Legal Opinion: {loFile.name} ({Math.max(1, Math.round(loFile.size / 1024))} KB)
                      </div>
                      <FileActionButtons
                        fileUrl={loDraftPreviewUrl}
                        fileName={loFile.name}
                        previewLabel="Preview Layar Penuh"
                        downloadLabel="Unduh Draft PDF"
                      />
                    </div>
                    <iframe
                      src={loDraftPreviewUrl}
                      title="Preview Draft PDF Legal Opinion"
                      style={{ width: '100%', height: 360, border: '1px solid #bbf7d0', borderRadius: 8, background: '#fff' }}
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loadingLo || !loFile}
                  style={{
                    alignSelf: 'flex-start',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 16px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#16a34a',
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: loadingLo || !loFile ? 'not-allowed' : 'pointer',
                  }}
                >
                  <UploadCloud size={15} /> {loadingLo ? 'Mengirim Legal Opinion...' : loSentUrl ? 'Perbarui & Kirim Ulang PDF Legal Opinion' : 'Kirim PDF Legal Opinion ke Kepala LKBH'}
                </button>
              </form>

              {loSentUrl && (
                <div style={{ border: '1px solid #bbf7d0', borderRadius: 10, padding: 14, background: '#f0fdf4' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#166534' }}>
                      <CheckCircle2 size={16} /> Preview Legal Opinion Terkirim ({selectedCase.legalOpinionDoc?.fileName})
                    </div>
                    <FileActionButtons
                      docId={selectedCase.legalOpinionDoc?.id}
                      fileUrl={loSentUrl}
                      fileName={selectedCase.legalOpinionDoc?.fileName || `Legal_Opinion_${selectedCase.code}.pdf`}
                      previewLabel="Preview Layar Penuh"
                      downloadLabel="Unduh PDF"
                    />
                  </div>
                  <iframe
                    src={loSentUrl}
                    title="Preview PDF Legal Opinion Terkirim"
                    style={{ width: '100%', height: 380, border: '1px solid #bbf7d0', borderRadius: 8, background: '#fff' }}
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
