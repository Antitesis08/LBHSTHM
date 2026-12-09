'use client';

import { useState } from 'react';
import { isAdvocateRole, isLeadershipRole } from '../../lib/roles';
import { MAX_DOCUMENT_SIZE_MB, validateClientFileSize } from '../../lib/fileLimits';

export default function DocumentUploader({ caseId, role, onUploaded, onNotify }) {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    e.preventDefault();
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
      onNotify('Ketentuan sistem: berkas yang diunggah wajib berformat PDF (.pdf).');
      return;
    }
    const sizeErr = validateClientFileSize(file, { kind: 'document' });
    if (sizeErr) {
      onNotify(sizeErr);
      return;
    }
    const uploadData = new FormData();
    uploadData.append('file', file);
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
      } else {
        onNotify(`Gagal: ${data.error}`);
      }
    } catch {
      onNotify('Terjadi kesalahan koneksi.');
    }
    setUploading(false);
  };

  return (
    <form
      onSubmit={handleUpload}
      className="upload-form"
      style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginBottom: 20, flexWrap: 'wrap' }}
    >
      <label style={{ flex: 1, minWidth: 200, fontSize: 11, color: '#657068' }}>
        Unggah dokumen (wajib PDF, maks. {MAX_DOCUMENT_SIZE_MB} MB)
        <input type="file" name="file" accept="application/pdf,.pdf" required style={{ display: 'block', marginTop: 6, fontSize: 12 }} id="doc-file-input" />
      </label>
      {(role === 'CONSULTANT' || role === 'ADMIN' || isAdvocateRole(role) || isLeadershipRole(role)) && (
        <label style={{ minWidth: 180, fontSize: 11, color: '#657068' }}>
          Sumber
          <select
            name="source"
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
      <button className="button primary" type="submit" disabled={uploading} id="btn-upload-doc">
        {uploading ? 'Mengunggah...' : 'Unggah'}
      </button>
    </form>
  );
}
