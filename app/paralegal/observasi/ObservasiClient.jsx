'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  FileEdit,
  CheckCircle2,
  AlertCircle,
  Save,
  X,
  ArrowLeft,
  UploadCloud,
  Eye,
  FileText,
} from 'lucide-react';
import DocumentList from '../../../src/components/DocumentList';
import ClientCaseSelector from '../../../src/components/ClientCaseSelector';
import UploadFileNameInput from '../../../src/components/UploadFileNameInput';
import FilePreviewModal from '../../../src/components/FilePreviewModal';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../../lib/fileLimits';
import { splitFileName, renameFileObject } from '../../../lib/fileNameHelper';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';

export default function ObservasiClient({ initialCases = [], user }) {
  const router = useRouter();
  const [cases, setCases] = useState(initialCases);
  const [selectedCaseId, setSelectedCaseId] = useState(null);

  // Upload document state
  const [docSource, setDocSource] = useState('CONSULTANT_GENERATED');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadBaseName, setUploadBaseName] = useState('');
  const [uploadExt, setUploadExt] = useState('.pdf');
  const [uploadInputKey, setUploadInputKey] = useState(0);
  const [draftPreviewUrl, setDraftPreviewUrl] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Observation note modal state
  const [activeHearing, setActiveHearing] = useState(null);
  const [notesInput, setNotesInput] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const selectedCase = useMemo(
    () => cases.find((c) => c.id === selectedCaseId) || null,
    [cases, selectedCaseId]
  );

  useEffect(() => {
    if (!uploadFile) {
      setDraftPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(uploadFile);
    setDraftPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [uploadFile]);

  const notify = (text, type = 'info') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
  };

  const handleFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    if (!f) {
      setUploadFile(null);
      setUploadBaseName('');
      setUploadExt('.pdf');
      return;
    }
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      notify('Dokumen wajib berformat PDF (.pdf).', 'error');
      e.target.value = '';
      setUploadFile(null);
      return;
    }
    const sizeErr = validateClientFileSize(f, { kind: 'document' });
    if (sizeErr) {
      notify(sizeErr, 'error');
      e.target.value = '';
      setUploadFile(null);
      return;
    }
    const parts = splitFileName(f.name, '.pdf');
    setUploadFile(f);
    setUploadBaseName(parts.baseName);
    setUploadExt(parts.ext || '.pdf');
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!selectedCase || !uploadFile) {
      notify('Pilih file PDF terlebih dahulu.', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set('file', renameFileObject(uploadFile, uploadBaseName));
      fd.set('source', docSource);

      const res = await fetch(`/api/cases/${selectedCase.id}/documents`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah dokumen.');

      const newDoc = {
        ...data.document,
        createdAt: data.document.createdAt || new Date().toISOString(),
      };
      setCases((prev) =>
        prev.map((c) =>
          c.id === selectedCase.id ? { ...c, documents: [newDoc, ...(c.documents || [])] } : c
        )
      );
      setUploadFile(null);
      setUploadBaseName('');
      setUploadExt('.pdf');
      setUploadInputKey((k) => k + 1);
      notify(`Dokumen "${newDoc.fileName}" berhasil dikirim ke perkara ${selectedCase.code}.`, 'success');
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      router.refresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const openNoteModal = (h) => {
    setActiveHearing(h);
    setNotesInput(h.notes || '');
  };

  const handleSaveNotes = async () => {
    if (!activeHearing || !selectedCase) return;
    const notesErr = validateSafeText(notesInput, {
      label: 'Catatan observasi kasus',
      minLength: 15,
    });
    if (notesErr) {
      showValidationAlert(notesErr);
      notify(notesErr, 'error');
      return;
    }
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/hearings/${activeHearing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: notesInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan catatan observasi.');

      setCases((prev) =>
        prev.map((c) =>
          c.id === selectedCase.id
            ? {
                ...c,
                hearings: (c.hearings || []).map((h) =>
                  h.id === activeHearing.id ? { ...h, notes: notesInput } : h
                ),
              }
            : c
        )
      );
      setActiveHearing(null);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      notify('Catatan observasi kasus berhasil disimpan!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const canUpload = user?.role === 'PARALEGAL' || user?.role === 'KEPALA_LKBH';

  return (
    <div style={{ maxWidth: 1050, margin: '0 auto', padding: '16px 12px 80px' }}>
      <div style={{ marginBottom: 22 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#1e40af', background: '#eff6ff', padding: '5px 11px', borderRadius: 6 }}>
          Asistensi Paralegal Tersertifikasi · Lampiran C &amp; D
        </span>
        <h1 style={{ fontSize: 26, fontWeight: 800, margin: '8px 0 4px', fontFamily: 'Space Grotesk', color: '#0f172a' }}>
          Observasi Kasus &amp; Dokumen Perkara
        </h1>
        <p style={{ margin: 0, color: '#475569', fontSize: 15, lineHeight: 1.5 }}>
          {!selectedCase
            ? 'Langkah 1: Pilih pemohon dan perkara yang ditugaskan untuk melihat seluruh dokumen perkara, mengirimkan dokumen asistensi, serta mencatat observasi kasus.'
            : 'Langkah 2: Tinjau seluruh berkas perkara, unggah dokumen hasil asistensi/telaah Paralegal, dan catat observasi agenda kasus.'}
        </p>
      </div>

      {feedback.text && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 8,
            marginBottom: 18,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            backgroundColor: feedback.type === 'error' ? '#fef2f2' : '#f0fdf4',
            color: feedback.type === 'error' ? '#991b1b' : '#166534',
            border: `1.5px solid ${feedback.type === 'error' ? '#fecaca' : '#bbf7d0'}`,
            fontSize: 14.5,
            fontWeight: 600,
          }}
        >
          {feedback.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {!selectedCase ? (
        <ClientCaseSelector
          cases={cases}
          selectedCaseId={null}
          onSelectCase={(c) => {
            setSelectedCaseId(c.id);
            setUploadFile(null);
            setUploadBaseName('');
          }}
          isPendingFn={(c) => (c.hearings || []).some((h) => !h.notes)}
          title="Klien — Observasi Kasus"
          emptyText="Belum ada perkara aktif yang ditugaskan untuk observasi kasus."
          accentColor="#1e40af"
          accentBg="#eff6ff"
          large={true}
          renderCaseBadge={(c) => (
            <span style={{ fontSize: 13, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: '#f1f5f9', color: '#0f172a' }}>
              {(c.documents || []).length} Dokumen · {(c.hearings || []).length} Agenda
            </span>
          )}
          renderCaseMeta={(c) =>
            `${c.caseCategory === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'} · Advokat: ${c.advocateNames}`
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <button
              type="button"
              onClick={() => setSelectedCaseId(null)}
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

          {/* Info Perkara */}
          <div style={{ background: '#fff', border: '1.5px solid #cbd5e1', borderRadius: 12, padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#475569' }}>
                  {selectedCase.code} · Pemohon: {selectedCase.clientName}
                </div>
                <h2 style={{ margin: '4px 0 6px', fontSize: 22, fontWeight: 800, color: '#0f172a' }}>
                  {selectedCase.title}
                </h2>
                <div style={{ fontSize: 14.5, color: '#334155' }}>
                  Tim Advokat / Petugas: <strong>{selectedCase.advocateNames}</strong> · Kategori:{' '}
                  <strong>{selectedCase.caseCategory === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}</strong>
                </div>
              </div>
              <span style={{ fontSize: 13.5, fontWeight: 800, padding: '5px 12px', borderRadius: 999, background: '#eff6ff', color: '#1e40af' }}>
                {selectedCase.status}
              </span>
            </div>
            {selectedCase.description && (
              <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: '#f8fafc', fontSize: 14, color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {selectedCase.description}
              </div>
            )}
          </div>

          {/* Kirim / Unggah Dokumen oleh Paralegal */}
          {canUpload && (
            <form
              onSubmit={handleUploadDocument}
              style={{
                background: '#f0f9ff',
                border: '1.5px solid #bae6fd',
                borderRadius: 12,
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ fontSize: 16.5, fontWeight: 800, color: '#0369a1', display: 'flex', alignItems: 'center', gap: 8 }}>
                <UploadCloud size={19} /> Kirim / Unggah Dokumen Kasus (Paralegal)
              </div>
              <p style={{ margin: 0, fontSize: 14, color: '#0c4a6e', lineHeight: 1.5 }}>
                Unggah berkas hasil telaah, catatan lapangan, atau dokumen pendukung perkara (format PDF, maks. {MAX_DOCUMENT_SIZE_MB} MB). Dokumen akan langsung masuk ke berkas perkara dan ternotifikasi ke tim Advokat.
              </p>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14, fontWeight: 700, color: '#0f172a', minWidth: 240 }}>
                  Sumber Dokumen
                  <select
                    value={docSource}
                    onChange={(e) => setDocSource(e.target.value)}
                    style={{ padding: '10px 12px', borderRadius: 8, border: '1.5px solid #7dd3fc', fontSize: 14.5, background: '#fff' }}
                  >
                    <option value="CONSULTANT_GENERATED">Dokumen Penanganan &amp; Asistensi</option>
                    <option value="EXTERNAL_OFFICIAL">Dokumen Resmi Eksternal</option>
                  </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14, fontWeight: 700, color: '#0f172a', flex: '1 1 260px' }}>
                  Pilih File PDF
                  <input
                    key={uploadInputKey}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileChange}
                    style={{ fontSize: 14, padding: '6px 0' }}
                  />
                </label>
              </div>

              {uploadFile && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div style={{ flex: '1 1 280px' }}>
                    <UploadFileNameInput
                      baseName={uploadBaseName}
                      ext={uploadExt}
                      disabled={uploading}
                      onChange={setUploadBaseName}
                      label="Nama File sebelum dikirim"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '10px 14px',
                      borderRadius: 8,
                      border: '1.5px solid #93c5fd',
                      background: '#fff',
                      color: '#1d4ed8',
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Eye size={16} /> Preview PDF
                  </button>
                </div>
              )}

              <div>
                <button
                  type="submit"
                  disabled={uploading || !uploadFile}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '11px 18px',
                    borderRadius: 8,
                    border: 'none',
                    background: !uploadFile ? '#94a3b8' : '#0369a1',
                    color: '#fff',
                    fontSize: 15,
                    fontWeight: 700,
                    cursor: uploading || !uploadFile ? 'not-allowed' : 'pointer',
                  }}
                >
                  <UploadCloud size={17} /> {uploading ? 'Mengirim...' : 'Kirim Dokumen ke Perkara'}
                </button>
              </div>
            </form>
          )}

          {/* Seluruh Dokumen Kasus */}
          <div style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 12, padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={19} color="#1e40af" /> Seluruh Dokumen Kasus ({(selectedCase.documents || []).length})
              </h3>
              <span style={{ fontSize: 13.5, color: '#64748b' }}>
                Seluruh dokumen klien, Legal Opinion, SPRIN, dan dokumen penanganan tampil di sini.
              </span>
            </div>
            <DocumentList
              docs={selectedCase.documents || []}
              canArchive={false}
              hideInternalCategories={false}
            />
          </div>

          {/* Catatan Observasi Agenda / Sidang */}
          <div style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 12, padding: 22 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={19} color="#15803d" /> Catatan Observasi &amp; Agenda Kasus ({(selectedCase.hearings || []).length})
            </h3>
            {(selectedCase.hearings || []).length === 0 ? (
              <div style={{ padding: 20, borderRadius: 8, background: '#f8fafc', color: '#64748b', fontSize: 14.5 }}>
                Belum ada agenda pendampingan/sidang yang dijadwalkan oleh Advokat pada perkara ini.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {selectedCase.hearings.map((h) => (
                  <div key={h.id} style={{ border: '1px solid #cbd5e1', borderRadius: 10, padding: 14, background: '#f8fafc' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0f172a' }}>{h.title}</div>
                        <div style={{ fontSize: 13.5, color: '#475569', marginTop: 2 }}>
                          {new Date(h.date).toLocaleDateString('id-ID', { dateStyle: 'long' })}
                          {h.location ? ` · Lokasi: ${h.location}` : ''}
                          {h.stage ? ` · Tahap: ${h.stage}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openNoteModal(h)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          background: h.notes ? '#f0fdf4' : 'var(--olive, #3b4a2e)',
                          color: h.notes ? '#166534' : '#fff',
                          border: h.notes ? '1px solid #86efac' : 'none',
                          padding: '8px 14px',
                          borderRadius: 7,
                          fontSize: 13.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <FileEdit size={15} /> {h.notes ? 'Perbarui Observasi' : 'Tulis Observasi'}
                      </button>
                    </div>
                    {h.notes && (
                      <div style={{ marginTop: 10, background: '#fff', borderLeft: '3px solid #1e40af', padding: '10px 12px', borderRadius: 4, fontSize: 14, color: '#1e293b', whiteSpace: 'pre-line' }}>
                        {h.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Tulis Observasi */}
      {activeHearing && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              maxWidth: 620,
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--olive, #3b4a2e)' }}>
                  {selectedCase?.code} · {activeHearing.title}
                </span>
                <h3 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 800 }}>
                  Lembar Observasi Kasus Paralegal
                </h3>
              </div>
              <button
                onClick={() => setActiveHearing(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#657068' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 700, marginBottom: 6, color: '#374151' }}>
                Catatan Observasi, Fakta Penanganan, dan Pembelajaran Yuridis
              </label>
              <textarea
                rows={7}
                value={notesInput}
                onChange={(e) => setNotesInput(filterSafeTextInput(e.target.value, (m) => notify(m, 'error')))}
                placeholder="Tuliskan hasil pengamatan proses perkara, pokok keterangan, atau catatan pendampingan."
                style={{
                  width: '100%',
                  padding: 12,
                  borderRadius: 8,
                  border: '1.5px solid #cbd5e1',
                  fontSize: 14.5,
                  lineHeight: 1.5,
                }}
              />
              <span style={{ fontSize: 12, color: notesInput.trim().length < 15 ? '#dc2626' : '#16a34a', display: 'block', marginTop: 4 }}>
                Minimal 15 karakter ({notesInput.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setActiveHearing(null)}
                style={{ padding: '9px 15px', borderRadius: 6, border: '1px solid #d1d5db', background: '#fff', fontSize: 14, cursor: 'pointer' }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={savingNotes}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 16px',
                  borderRadius: 6,
                  border: 'none',
                  background: 'var(--olive, #3b4a2e)',
                  color: '#fff',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: savingNotes ? 'not-allowed' : 'pointer',
                }}
              >
                <Save size={15} />
                {savingNotes ? 'Menyimpan...' : 'Simpan Catatan'}
              </button>
            </div>
          </div>
        </div>
      )}

      <FilePreviewModal
        open={previewOpen && Boolean(draftPreviewUrl)}
        onClose={() => setPreviewOpen(false)}
        fileUrl={draftPreviewUrl}
        fileName={uploadFile ? `${uploadBaseName || uploadFile.name}` : 'Preview.pdf'}
      />
    </div>
  );
}
