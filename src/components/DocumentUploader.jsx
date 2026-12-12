'use client';

import { useState, useEffect, useRef } from 'react';
import { Eye } from 'lucide-react';
import { isAdvocateRole, isLeadershipRole } from '../../lib/roles';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../lib/fileLimits';
import { splitFileName, buildFinalFileName, renameFileObject } from '../../lib/fileNameHelper';
import FilePreviewModal from './FilePreviewModal';
import UploadFileNameInput from './UploadFileNameInput';

export default function DocumentUploader({ caseId, role, onUploaded, onNotify, disabled = false }) {
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [customBaseName, setCustomBaseName] = useState('');
  const [fileExt, setFileExt] = useState('.pdf');
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (file) {
      const { baseName, ext } = splitFileName(file.name, '.pdf');
      setSelectedFile(file);
      setCustomBaseName(baseName);
      setFileExt(ext || '.pdf');
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setSelectedFile(null);
      setCustomBaseName('');
      setFileExt('.pdf');
      setPreviewUrl('');
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (disabled) return;
    if (!caseId) {
      onNotify('Pilih kasus terlebih dahulu.');
      return;
    }
    const form = new FormData(e.currentTarget);
    const file = form.get('file');
    if (!file || !file.name) {
      onNotify('Pilih file untuk diunggah.');
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      onNotify('Berkas yang diunggah wajib berformat PDF (.pdf).');
      return;
    }
    const sizeErr = validateClientFileSize(file, { kind: 'document' });
    if (sizeErr) {
      onNotify(sizeErr);
      return;
    }
    const uploadData = new FormData();
    uploadData.append('file', renameFileObject(file, customBaseName));
    const source = form.get('source');
    if (source) uploadData.append('source', source);

    setUploading(true);
    try {
      const res = await fetch(`/api/cases/${caseId}/documents`, { method: 'POST', body: uploadData });
      const data = await res.json();
      if (res.ok) {
        onUploaded(data.document);
        onNotify(`Dokumen "${data.document.fileName}" berhasil diunggah.`);
        e.currentTarget.reset();
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setSelectedFile(null);
        setCustomBaseName('');
        setFileExt('.pdf');
        setPreviewUrl('');
      } else {
        onNotify(`Gagal: ${data.error}`);
      }
    } catch {
      onNotify('Terjadi kesalahan koneksi.');
    }
    setUploading(false);
  };

  return (
    <>
      <form
        onSubmit={handleUpload}
        className="upload-form"
        style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginBottom: 20, flexWrap: 'wrap' }}
      >
        <label style={{ flex: 1, minWidth: 200, fontSize: 11, color: '#657068' }}>
          Unggah dokumen (wajib PDF, maks. {MAX_DOCUMENT_SIZE_MB} MB)
          <input
            ref={fileInputRef}
            type="file"
            name="file"
            accept="application/pdf,.pdf"
            required
            disabled={disabled || uploading}
            onChange={handleFileChange}
            style={{ display: 'block', marginTop: 6, fontSize: 12 }}
            id="doc-file-input"
          />
        </label>
        {(role === 'CONSULTANT' || role === 'ADMIN' || isAdvocateRole(role) || isLeadershipRole(role)) && (
          <label style={{ minWidth: 180, fontSize: 11, color: '#657068' }}>
            Sumber
            <select
              name="source"
              disabled={disabled || uploading}
              style={{ display: 'block', width: '100%', border: '1px solid var(--line)', borderRadius: 6, padding: '8px 10px', marginTop: 6, fontSize: 12 }}
              id="doc-source-select"
            >
              {(role === 'CONSULTANT' || isAdvocateRole(role)) && <option value="CONSULTANT_GENERATED">Dibuat Petugas</option>}
              {(role === 'CONSULTANT' || isAdvocateRole(role)) && <option value="EXTERNAL_OFFICIAL">Dokumen Resmi Eksternal</option>}
              {(role === 'ADMIN' || isLeadershipRole(role)) && <option value="CLIENT">Klien</option>}
              {(role === 'ADMIN' || isLeadershipRole(role)) && <option value="CONSULTANT_GENERATED">Dibuat Petugas</option>}
              {(role === 'ADMIN' || isLeadershipRole(role)) && <option value="EXTERNAL_OFFICIAL">Dokumen Resmi Eksternal</option>}
            </select>
          </label>
        )}
        {selectedFile && previewUrl && (
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 12px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              background: '#f8fafc',
              color: '#0f172a',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Eye size={14} /> Preview Sebelum Unggah
          </button>
        )}
        <button className="button primary" type="submit" disabled={disabled || uploading} id="btn-upload-doc">
          {uploading ? 'Mengunggah...' : 'Unggah'}
        </button>
      </form>

      {selectedFile && (
        <div style={{ marginTop: -10, marginBottom: 18, padding: '12px 14px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
          <UploadFileNameInput
            baseName={customBaseName}
            ext={fileExt}
            disabled={disabled || uploading}
            onChange={setCustomBaseName}
            label="Nama File sebelum diunggah"
          />
        </div>
      )}

      <FilePreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        fileUrl={previewUrl}
        fileName={selectedFile ? buildFinalFileName(customBaseName, fileExt, selectedFile.name) : 'Preview_Dokumen.pdf'}
      />
    </>
  );
}
