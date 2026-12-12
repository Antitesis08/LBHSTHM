'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FileText, Eye, Send, AlertTriangle } from 'lucide-react';
import InlineNotice from '../../../src/components/InlineNotice';
import FileActionButtons from '../../../src/components/FileActionButtons';
import FilePreviewModal from '../../../src/components/FilePreviewModal';
import ClientCaseSelector from '../../../src/components/ClientCaseSelector';
import ZipDownloadButton from '../../../src/components/ZipDownloadButton';
import UploadFileNameInput from '../../../src/components/UploadFileNameInput';
import { splitFileName, buildFinalFileName, renameFileObject } from '../../../lib/fileNameHelper';

const ANON_UPLOAD_FORMATS = {
  ALL: {
    label: 'Semua Format (PDF, DOCX, ZIP)',
    accept: '.pdf,.docx,.zip,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip,application/x-zip-compressed',
    exts: ['.pdf', '.docx', '.zip'],
  },
  PDF: {
    label: 'PDF (.pdf)',
    accept: '.pdf,application/pdf',
    exts: ['.pdf'],
  },
  DOCX: {
    label: 'DOCX (.docx)',
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    exts: ['.docx'],
  },
  ZIP: {
    label: 'ZIP (.zip)',
    accept: '.zip,application/zip,application/x-zip-compressed',
    exts: ['.zip'],
  },
};

function statusBadge(syncStatus, isArchived) {
  if (isArchived || syncStatus === 'SYNCED_LPPM' || syncStatus === 'TERSINKRON') {
    return { label: 'Dossier Terbit & Tersinkron LPPM', bg: '#dcfce7', color: '#166534' };
  }
  if (syncStatus === 'PERLU_PERBAIKAN') {
    return { label: 'Perlu Perbaikan (Dari Sekretaris)', bg: '#fee2e2', color: '#991b1b' };
  }
  if (syncStatus === 'MENUNGGU_VERIFIKASI_SEKRETARIS') {
    return { label: 'Menunggu Verifikasi Sekretaris', bg: '#fff7ed', color: '#c2410c' };
  }
  return { label: 'Siap Anonimisasi', bg: '#fef3c7', color: '#92400e' };
}

export default function LppmClient({ initialReports = [], finishedCases = [], canWrite = false }) {
  const router = useRouter();
  const [reports, setReports] = useState(initialReports);
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [anonymizedCode, setAnonymizedCode] = useState('');
  const [researchSummary, setResearchSummary] = useState('');
  const [policyBriefTitle, setPolicyBriefTitle] = useState('');
  const [policyBriefDraft, setPolicyBriefDraft] = useState('');
  const [pickedFiles, setPickedFiles] = useState([]); // [{ file, previewUrl }]
  const [localPreview, setLocalPreview] = useState({ open: false, url: '', name: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [uploadFormat, setUploadFormat] = useState('ALL');

  useEffect(() => {
    return () => {
      pickedFiles.forEach((p) => {
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      });
    };
  }, [pickedFiles]);

  const selectedCase = finishedCases.find((c) => c.id === selectedCaseId) || null;
  const currentReport =
    (selectedCase && reports.find((r) => r.caseId === selectedCase.id || r.case?.id === selectedCase.id)) ||
    selectedCase?.report ||
    null;
  const isSubmittedLocked =
    Boolean(selectedCase?.isArchived) ||
    ['MENUNGGU_VERIFIKASI_SEKRETARIS', 'SYNCED_LPPM', 'TERSINKRON'].includes(
      currentReport?.syncStatus || ''
    );

  const handleSelectCase = (caseId) => {
    setSelectedCaseId(caseId);
    pickedFiles.forEach((p) => {
      if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
    });
    setPickedFiles([]);

    const c = finishedCases.find((item) => item.id === caseId);
    if (c?.report) {
      setAnonymizedCode(c.report.anonymizedCode || '');
      setResearchSummary(c.report.researchSummary || '');
      setPolicyBriefTitle(c.report.policyBriefTitle || '');
      setPolicyBriefDraft(c.report.policyBriefDraft || '');
    } else {
      setAnonymizedCode('');
      setResearchSummary('');
      setPolicyBriefTitle('');
      setPolicyBriefDraft('');
    }
  };

  const handleFilesChange = (e) => {
    if (isSubmittedLocked) return;
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const formatCfg = ANON_UPLOAD_FORMATS[uploadFormat] || ANON_UPLOAD_FORMATS.ALL;
    const invalidFile = files.find((file) => {
      const lowerName = String(file.name || '').toLowerCase();
      return !formatCfg.exts.some((ext) => lowerName.endsWith(ext));
    });

    if (invalidFile) {
      setMsg(`Gagal: Berkas "${invalidFile.name}" tidak sesuai dengan filter format ${formatCfg.label}.`);
      e.target.value = '';
      return;
    }

    const entries = files.map((file) => {
      const { baseName, ext } = splitFileName(file.name);
      return {
        file,
        customBase: baseName,
        ext,
        previewUrl: file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf') ? URL.createObjectURL(file) : '',
      };
    });
    setMsg('');
    setPickedFiles((prev) => [...prev, ...entries]);
    e.target.value = '';
  };

  const updatePickedFileName = (idx, nextBase) => {
    setPickedFiles((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, customBase: nextBase } : item))
    );
  };

  const removePickedFile = (idx) => {
    setPickedFiles((prev) => {
      const target = prev[idx];
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmittedLocked) {
      setMsg('Dokumen anonimisasi sudah dikirim ke Sekretaris untuk ACC & Dossier.');
      return;
    }
    if (!selectedCaseId) {
      setMsg('Gagal: Pilih kasus selesai terlebih dahulu.');
      return;
    }
    if (pickedFiles.length === 0 && (selectedCase?.anonymizedDocuments?.length || 0) === 0) {
      setMsg('Gagal: Unggah minimal 1 dokumen hasil anonimisasi.');
      return;
    }

    setSaving(true);
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('caseId', selectedCaseId);
      if (anonymizedCode.trim()) fd.append('anonymizedCode', anonymizedCode.trim());
      if (selectedCase?.categoryLabel) fd.append('caseCategory', selectedCase.categoryLabel);
      fd.append('researchSummary', researchSummary.trim());
      fd.append('policyBriefTitle', policyBriefTitle.trim());
      fd.append('policyBriefDraft', policyBriefDraft.trim());
      pickedFiles.forEach((item) => fd.append('files', renameFileObject(item.file, item.customBase)));

      const res = await fetch('/api/klinik-hukum/lppm', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim dokumen anonimisasi.');

      setReports((prev) => {
        const exists = prev.some((r) => r.id === data.report.id);
        return exists ? prev.map((r) => (r.id === data.report.id ? data.report : r)) : [data.report, ...prev];
      });
      pickedFiles.forEach((p) => {
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      });
      setPickedFiles([]);
      setSelectedCaseId('');
      setMsg(data.message || 'Dokumen anonimisasi berhasil dikirim ke Sekretaris.');
      router.refresh();
    } catch (err) {
      setMsg(`Gagal: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: 980, margin: '0 auto', padding: '16px 0 64px' }}>
      <div style={{ marginBottom: 24 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#0f766e', background: '#f0fdfa', padding: '4px 10px', borderRadius: 6 }}>
          SOP-KH-07 · Anonimisasi Dossier &amp; Sinergi LPPM STHM
        </span>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: '8px 0 6px', fontFamily: 'Space Grotesk' }}>
          Dossier Anonimisasi &amp; Data LPPM STHM
        </h1>
        <p style={{ margin: 0, fontSize: 15.5, color: '#475569', lineHeight: 1.6 }}>
          {!selectedCase
            ? 'Pilih perkara selesai untuk mengunduh berkas, mengunggah dokumen anonimisasi, dan mengirimkannya ke Sekretaris.'
            : 'Unduh berkas perkara, unggah kembali dokumen hasil anonimisasi, lalu kirim ke Sekretaris untuk verifikasi Dossier & LPPM.'}
        </p>
      </div>

      {canWrite && (
        !selectedCase ? (
          <div style={{ marginBottom: 26 }}>
            <ClientCaseSelector
              cases={finishedCases}
              selectedCaseId={null}
              onSelectCase={(c) => handleSelectCase(c.id)}
              isPendingFn={(c) => !c.isArchived && (!c.report || c.report.syncStatus === 'PERLU_PERBAIKAN')}
              title="Pilih Kasus Selesai untuk Anonimisasi"
              emptyText="Belum ada perkara berstatus SELESAI."
              accentColor="#0f766e"
              accentBg="#f0fdfa"
              large={true}
              renderCaseBadge={(c) => {
                const st = statusBadge(c.report?.syncStatus, c.isArchived);
                return (
                  <span style={{ fontSize: 13, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: st.bg, color: st.color }}>
                    {st.label}
                  </span>
                );
              }}
              renderCaseMeta={(c) => `Kategori: ${c.categoryLabel} · ${c.rawDocuments.length} berkas siap anonimisasi`}
            />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 26 }}>
            <div>
              <button
                type="button"
                onClick={() => handleSelectCase('')}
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
                <ArrowLeft size={18} /> Kembali ke Daftar Kasus Selesai
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 26, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 14.5, fontWeight: 700, color: '#475569' }}>{selectedCase.code}</span>
                  <span style={{ fontSize: 13.5, fontWeight: 700, padding: '4px 12px', borderRadius: 999, background: '#f0fdfa', color: '#0f766e', border: '1px solid #99f6e4' }}>
                    Kategori: {selectedCase.categoryLabel}
                  </span>
                </div>
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a' }}>{selectedCase.title}</h2>
              </div>

              {selectedCase.report?.syncStatus === 'PERLU_PERBAIKAN' && selectedCase.report?.reviewNotes && (
                <div style={{ padding: '14px 16px', borderRadius: 8, background: '#fef2f2', border: '1.5px solid #fca5a5', color: '#991b1b', fontSize: 14.5 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 4 }}>
                    <AlertTriangle size={18} /> Catatan Perbaikan dari Sekretaris:
                  </div>
                  <div>{selectedCase.report.reviewNotes}</div>
                </div>
              )}

              {/* Daftar Dokumen Perkara Non-KTP & Non-SKTM */}
              <div style={{ padding: 16, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: 15.5, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                      Dokumen Perkara Siap Anonimisasi ({selectedCase.rawDocuments.length} berkas)
                    </div>
                    <div style={{ fontSize: 14, color: '#475569' }}>
                      Daftar berkas perkara yang siap melalui proses anonimisasi (tanpa KTP dan SKTM). Unduh satu per satu atau sekaligus sebagai ZIP.
                    </div>
                  </div>
                  {selectedCase.rawDocuments.length > 0 && (
                    <ZipDownloadButton
                      href={`/api/cases/${selectedCase.id}/dossier/download?type=raw`}
                      defaultFileName={`Berkas_Perkara_${(selectedCase.code || selectedCase.id).replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`}
                      label="Unduh Semua (ZIP)"
                    />
                  )}
                </div>
                {selectedCase.rawDocuments.length === 0 ? (
                  <div style={{ fontSize: 14, color: '#94a3b8' }}>Tidak ada dokumen non-KTP/SKTM pada kasus ini.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {selectedCase.rawDocuments.map((d) => (
                      <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 14px', borderRadius: 8, background: '#fff', border: '1px solid #cbd5e1' }}>
                        <span style={{ fontSize: 14.5, fontWeight: 600, color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <FileText size={16} color="#0f766e" /> {d.fileName}
                        </span>
                        <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Dokumen Anonimisasi yang Sudah Terunggah Sebelumnya */}
              {selectedCase.anonymizedDocuments.length > 0 && (
                <div style={{ padding: 16, borderRadius: 10, background: '#f0fdfa', border: '1px solid #99f6e4' }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#0f766e', marginBottom: 10 }}>
                    Dokumen Anonimisasi Terunggah ({selectedCase.anonymizedDocuments.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {selectedCase.anonymizedDocuments.map((d) => (
                      <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '10px 12px', borderRadius: 8, background: '#fff', border: '1px solid #99f6e4' }}>
                        <span style={{ fontSize: 14.5, fontWeight: 600, color: '#0f172a' }}>{d.fileName}</span>
                        <FileActionButtons docId={d.id} fileUrl={d.fileUrl} fileName={d.fileName} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Upload Dokumen Hasil Anonimisasi */}
              {isSubmittedLocked && (
                <div style={{ padding: 14, borderRadius: 10, background: '#f0fdf4', border: '1.5px solid #86efac', color: '#166534', fontSize: 14.5, fontWeight: 700, lineHeight: 1.5 }}>
                  {selectedCase.isArchived || ['SYNCED_LPPM', 'TERSINKRON'].includes(currentReport?.syncStatus)
                    ? 'Dossier sudah di-ACC Sekretaris dan tersinkron ke LPPM STHM. Pengunggahan dan pengisian form terkunci.'
                    : 'Dokumen anonimisasi sudah dikirim ke Sekretaris untuk ACC & Dossier. Unggah ulang dan pengisian form terkunci (hanya terbuka kembali jika Sekretaris mengembalikan berkas untuk perbaikan).'}
                </div>
              )}

              <div style={{ padding: 16, borderRadius: 10, background: isSubmittedLocked ? '#f1f5f9' : '#f8fafc', border: '1.5px dashed #94a3b8', opacity: isSubmittedLocked ? 0.72 : 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                  <label style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                    Unggah Dokumen Hasil Anonimisasi (PDF / DOCX / ZIP)
                  </label>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <label htmlFor="anon-upload-format" style={{ fontSize: 13.5, fontWeight: 700, color: '#334155' }}>
                      Filter Format File:
                    </label>
                    <select
                      id="anon-upload-format"
                      value={uploadFormat}
                      disabled={isSubmittedLocked || saving}
                      onChange={(e) => setUploadFormat(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 7,
                        border: '1.5px solid #cbd5e1',
                        background: isSubmittedLocked ? '#e2e8f0' : '#fff',
                        color: '#0f172a',
                        fontSize: 14,
                        fontWeight: 700,
                        cursor: isSubmittedLocked ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {Object.entries(ANON_UPLOAD_FORMATS).map(([key, cfg]) => (
                        <option key={key} value={key}>
                          {cfg.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <input
                  type="file"
                  multiple
                  disabled={isSubmittedLocked || saving}
                  accept={(ANON_UPLOAD_FORMATS[uploadFormat] || ANON_UPLOAD_FORMATS.ALL).accept}
                  onChange={handleFilesChange}
                  style={{ fontSize: 14.5, cursor: isSubmittedLocked ? 'not-allowed' : 'pointer' }}
                />
                {pickedFiles.length > 0 && (
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {pickedFiles.map((item, idx) => {
                      const finalPreviewName = buildFinalFileName(item.customBase, item.ext, item.file.name);
                      return (
                        <div key={`${item.file.name}-${idx}`} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 12px', borderRadius: 8, background: '#fff', border: '1px solid #cbd5e1' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <div style={{ flex: 1, minWidth: 220 }}>
                              <UploadFileNameInput
                                baseName={item.customBase}
                                ext={item.ext}
                                disabled={isSubmittedLocked || saving}
                                onChange={(val) => updatePickedFileName(idx, val)}
                                label={`Ubah Nama File ${idx + 1} sebelum diunggah`}
                              />
                            </div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingTop: 22 }}>
                              {item.previewUrl && (
                                <button
                                  type="button"
                                  onClick={() => setLocalPreview({ open: true, url: item.previewUrl, name: finalPreviewName })}
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '8px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: 13.5, fontWeight: 600, cursor: 'pointer' }}
                                >
                                  <Eye size={14} /> Preview
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isSubmittedLocked || saving}
                                onClick={() => removePickedFile(idx)}
                                style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 13.5, fontWeight: 700, cursor: 'pointer' }}
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a' }}>Kode Anonim</span>
                <span style={{ fontSize: 13, fontWeight: 500, color: '#475569' }}>
                  Contoh: <strong>ANON-2026-001</strong> (kosongkan jika dibuat acak)
                </span>
                <input
                  disabled={isSubmittedLocked || saving}
                  placeholder="Kode Anonim"
                  value={anonymizedCode}
                  onChange={(e) => setAnonymizedCode(e.target.value)}
                  style={{ width: '100%', padding: '12px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15, boxSizing: 'border-box', background: isSubmittedLocked ? '#f1f5f9' : '#fff', cursor: isSubmittedLocked ? 'not-allowed' : 'text' }}
                />
              </label>
              <input
                required
                disabled={isSubmittedLocked || saving}
                placeholder="Judul Kajian / Policy Brief LPPM"
                value={policyBriefTitle}
                onChange={(e) => setPolicyBriefTitle(e.target.value)}
                style={{ width: '100%', padding: '12px 14px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15, boxSizing: 'border-box', background: isSubmittedLocked ? '#f1f5f9' : '#fff', cursor: isSubmittedLocked ? 'not-allowed' : 'text' }}
              />
              <textarea
                required
                disabled={isSubmittedLocked || saving}
                rows={3}
                placeholder="Ringkasan Data Riset Anonim (pastikan seluruh nama/NIK/identitas klien telah disamarkan)"
                value={researchSummary}
                onChange={(e) => setResearchSummary(e.target.value)}
                style={{ width: '100%', padding: 12, borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15, boxSizing: 'border-box', background: isSubmittedLocked ? '#f1f5f9' : '#fff', cursor: isSubmittedLocked ? 'not-allowed' : 'text' }}
              />
              <textarea
                required
                disabled={isSubmittedLocked || saving}
                rows={3}
                placeholder="Isi Draf Policy Brief / Catatan Anonimisasi untuk LPPM STHM"
                value={policyBriefDraft}
                onChange={(e) => setPolicyBriefDraft(e.target.value)}
                style={{ width: '100%', padding: 12, borderRadius: 8, border: '1.5px solid #cbd5e1', fontSize: 15, boxSizing: 'border-box', background: isSubmittedLocked ? '#f1f5f9' : '#fff', cursor: isSubmittedLocked ? 'not-allowed' : 'text' }}
              />

              <div>
                <button
                  type="submit"
                  disabled={saving || isSubmittedLocked}
                  className="button primary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '14px 20px',
                    fontSize: 15.5,
                    fontWeight: 700,
                    background: isSubmittedLocked ? '#94a3b8' : undefined,
                    cursor: isSubmittedLocked ? 'not-allowed' : saving ? 'wait' : 'pointer',
                  }}
                >
                  <Send size={18} />{' '}
                  {isSubmittedLocked
                    ? 'Sudah Dikirim ke Sekretaris untuk ACC & Dossier'
                    : saving
                    ? 'Mengirim ke Sekretaris...'
                    : 'Kirim ke Sekretaris untuk ACC & Dossier'}
                </button>
              </div>
              <InlineNotice notice={msg} />
            </form>
          </div>
        )
      )}

      {/* Daftar Rekapitulasi Dossier & Data LPPM */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
          Daftar Dossier Anonimisasi &amp; Data LPPM ({reports.length})
        </h3>
        {reports.length === 0 ? (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 32, textAlign: 'center', color: '#64748b', fontSize: 15 }}>
            Belum ada dossier anonimisasi yang dikirim ke Sekretaris / masuk LPPM.
          </div>
        ) : (
          reports.map((r) => {
            const st = statusBadge(r.syncStatus, r.case?.isArchived);
            const categoryText = r.case?.categoryLabel || (r.caseCategory?.toLowerCase().includes('non') ? 'Non-Litigasi' : r.caseCategory?.toLowerCase().includes('litigasi') ? 'Litigasi' : r.caseCategory);
            const isFinalized = r.case?.isArchived || ['SYNCED_LPPM', 'TERSINKRON'].includes(r.syncStatus);
            return (
              <div key={r.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                  <div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, padding: '3px 9px', borderRadius: 5, background: '#f0fdfa', color: '#0f766e' }}>
                        {r.anonymizedCode}
                      </span>
                      <span style={{ fontSize: 12.5, fontWeight: 700, padding: '3px 9px', borderRadius: 5, background: '#eff6ff', color: '#1d4ed8' }}>
                        Kategori: {categoryText}
                      </span>
                      {r.case?.code && (
                        <span style={{ fontSize: 12.5, fontWeight: 700, padding: '3px 9px', borderRadius: 5, background: '#f1f5f9', color: '#334155' }}>
                          {r.case.code} {r.case.dossierNumber ? `· ${r.case.dossierNumber}` : ''}
                        </span>
                      )}
                    </div>
                    <h4 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0f172a' }}>{r.policyBriefTitle}</h4>
                  </div>
                  <span style={{ fontSize: 12.5, fontWeight: 700, padding: '5px 12px', borderRadius: 999, background: st.bg, color: st.color }}>
                    {st.label}
                  </span>
                </div>

                {r.syncStatus === 'PERLU_PERBAIKAN' && r.reviewNotes && (
                  <div style={{ padding: '10px 14px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', fontSize: 14, marginBottom: 10 }}>
                    <strong>Catatan Sekretaris:</strong> {r.reviewNotes}
                    {canWrite && r.caseId && (
                      <button
                        type="button"
                        onClick={() => handleSelectCase(r.caseId)}
                        style={{ marginLeft: 10, padding: '5px 10px', borderRadius: 6, border: '1px solid #dc2626', background: '#fff', color: '#dc2626', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                      >
                        Perbaiki Sekarang
                      </button>
                    )}
                  </div>
                )}

                <div style={{ fontSize: 14.5, color: '#334155', marginBottom: 8 }}>
                  <strong>Ringkasan Riset Anonim:</strong> {r.researchSummary}
                </div>
                <div style={{ fontSize: 14, color: '#475569', background: '#f8fafc', padding: 12, borderRadius: 8, whiteSpace: 'pre-wrap' }}>
                  <strong>Draf Policy Brief:</strong>{'\n'}{r.policyBriefDraft}
                </div>

                {isFinalized && r.caseId && (
                  <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                    <a
                      href={`/api/cases/${r.caseId}/dossier/download`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 16px',
                        borderRadius: 8,
                        background: '#0f766e',
                        color: '#fff',
                        fontSize: 14,
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      <FolderArchive size={16} /> Unduh Dossier (ZIP)
                    </a>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <FilePreviewModal
        open={localPreview.open}
        onClose={() => setLocalPreview({ open: false, url: '', name: '' })}
        fileUrl={localPreview.url}
        fileName={localPreview.name || 'Preview.pdf'}
      />
    </div>
  );
}
