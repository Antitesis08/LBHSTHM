'use client';

import { useState, useEffect } from 'react';
import { Eye, UploadCloud } from 'lucide-react';
import { isAdvocateRole, isLeadershipRole } from '../../lib/roles';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../lib/fileLimits';
import { splitFileName, buildFinalFileName, renameFileObject } from '../../lib/fileNameHelper';
import FilePreviewModal from './FilePreviewModal';
import UploadFileNameInput from './UploadFileNameInput';
import PdfDropzoneInput from './PdfDropzoneInput';

export default function DocumentUploader({ caseId, role, onUploaded, onNotify, disabled = false }) {
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [customBaseName, setCustomBaseName] = useState('');
  const [fileExt, setFileExt] = useState('.pdf');
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  const canPickSource =
    role === 'CONSULTANT' || role === 'ADMIN' || isAdvocateRole(role) || isLeadershipRole(role);
  const defaultSource =
    role === 'ADMIN' || isLeadershipRole(role) ? 'CLIENT' : 'CONSULTANT_GENERATED';
  const [source, setSource] = useState(defaultSource);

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
    const file = selectedFile;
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
    if (canPickSource && source) uploadData.append('source', source);

    setUploading(true);
    try {
      const res = await fetch(`/api/cases/${caseId}/documents`, { method: 'POST', body: uploadData });
      const data = await res.json();
      if (res.ok) {
        onUploaded(data.document);
        onNotify(`Dokumen "${data.document.fileName}" berhasil diunggah.`);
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

  const isSubmitDisabled = disabled || uploading || !selectedFile;

  return (
    <>
      <form
        onSubmit={handleUpload}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          marginBottom: 20,
          padding: 16,
          borderRadius: 12,
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
            Unggah Dokumen Tambahan (PDF · Maks. {MAX_DOCUMENT_SIZE_MB} MB)
          </span>
          {canPickSource && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
              <span>Sumber:</span>
              <select
                name="source"
                value={source}
                disabled={disabled || uploading}
                onChange={(e) => setSource(e.target.value)}
                id="doc-source-select"
                style={{
                  border: '1.5px solid var(--card-border)',
                  borderRadius: 8,
                  padding: '6px 10px',
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 600,
                  background: 'var(--bg-card)',
                  color: 'var(--txt-primary)',
                }}
              >
                {(role === 'CONSULTANT' || isAdvocateRole(role)) && <option value="CONSULTANT_GENERATED">Dibuat Petugas</option>}
                {(role === 'CONSULTANT' || isAdvocateRole(role)) && <option value="EXTERNAL_OFFICIAL">Dokumen Resmi Eksternal</option>}
                {(role === 'ADMIN' || isLeadershipRole(role)) && <option value="CLIENT">Klien</option>}
                {(role === 'ADMIN' || isLeadershipRole(role)) && <option value="CONSULTANT_GENERATED">Dibuat Petugas</option>}
                {(role === 'ADMIN' || isLeadershipRole(role)) && <option value="EXTERNAL_OFFICIAL">Dokumen Resmi Eksternal</option>}
              </select>
            </label>
          )}
        </div>

        <PdfDropzoneInput
          file={selectedFile}
          onChange={handleFileChange}
          disabled={disabled || uploading}
        />

        {selectedFile && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 10,
              background: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <UploadFileNameInput
              baseName={customBaseName}
              ext={fileExt}
              disabled={disabled || uploading}
              onChange={setCustomBaseName}
              label="Nama File sebelum diunggah"
            />
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {selectedFile && previewUrl && (
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="ui-preview-btn"
              style={{ height: 38, padding: '0 14px' }}
            >
              <Eye size={14} /> Preview Sebelum Unggah
            </button>
          )}
          <button
            className="btn-primary"
            type="submit"
            disabled={isSubmitDisabled}
            id="btn-upload-doc"
            style={{
              height: 38,
              padding: '0 18px',
              fontSize: 'var(--fs-xs)',
              opacity: isSubmitDisabled ? 0.55 : 1,
              cursor: isSubmitDisabled ? 'not-allowed' : 'pointer',
            }}
          >
            <UploadCloud size={15} />
            {uploading ? 'Mengunggah...' : 'Unggah Dokumen'}
          </button>
        </div>
      </form>

      <FilePreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        fileUrl={previewUrl}
        fileName={buildFinalFileName(customBaseName, fileExt, selectedFile?.name || 'Dokumen.pdf')}
      />
    </>
  );
}
