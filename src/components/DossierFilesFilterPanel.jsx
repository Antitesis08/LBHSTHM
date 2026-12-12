'use client';

import { useEffect, useMemo, useState } from 'react';
import { FileText, FolderArchive, Filter, Loader2 } from 'lucide-react';
import FileActionButtons from './FileActionButtons';

function formatSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DossierFilesFilterPanel({ caseId, documents = [] }) {
  const zipDocs = useMemo(
    () => (documents || []).filter((d) => String(d.fileName || '').toLowerCase().endsWith('.zip')),
    [documents]
  );
  const nonZipDocs = useMemo(
    () => (documents || []).filter((d) => !String(d.fileName || '').toLowerCase().endsWith('.zip')),
    [documents]
  );

  const [filterMode, setFilterMode] = useState(zipDocs.length > 0 ? 'ZIP' : 'INSIDE_ZIP');
  const [zipEntries, setZipEntries] = useState([]);
  const [loadedCaseId, setLoadedCaseId] = useState('');
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [entriesError, setEntriesError] = useState('');

  useEffect(() => {
    setFilterMode(zipDocs.length > 0 ? 'ZIP' : 'INSIDE_ZIP');
  }, [caseId, zipDocs.length]);

  useEffect(() => {
    if (filterMode !== 'INSIDE_ZIP' || !caseId || zipDocs.length === 0) return;
    if (loadedCaseId === caseId) return;

    let cancelled = false;
    setLoadingEntries(true);
    setEntriesError('');

    fetch(`/api/cases/${caseId}/dossier/zip-entries`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal membaca isi berkas ZIP.');
        if (!cancelled) {
          setZipEntries(Array.isArray(data.entries) ? data.entries : []);
          setLoadedCaseId(caseId);
        }
      })
      .catch((err) => {
        if (!cancelled) setEntriesError(err.message || 'Gagal membaca isi berkas ZIP.');
      })
      .finally(() => {
        if (!cancelled) setLoadingEntries(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filterMode, caseId, zipDocs.length, loadedCaseId]);

  if (!documents || documents.length === 0) {
    return (
      <div style={{ padding: 16, borderRadius: 8, background: '#f8fafc', color: '#64748b', fontSize: 14 }}>
        Belum ada berkas hasil anonimisasi pada dossier ini.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Filter size={16} color="#0f766e" />
          <label
            htmlFor={`dossier-filter-${caseId}`}
            style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}
          >
            Tampilkan Berkas:
          </label>
          <select
            id={`dossier-filter-${caseId}`}
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              border: '1.5px solid #99f6e4',
              background: '#fff',
              color: '#0f172a',
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <option value="ZIP">File Zip</option>
            <option value="INSIDE_ZIP">Isi File Zip</option>
          </select>
        </div>
      </div>

      {filterMode === 'ZIP' ? (
        zipDocs.length === 0 ? (
          <div style={{ padding: 16, borderRadius: 8, background: '#fff', border: '1px dashed #cbd5e1', color: '#64748b', fontSize: 14 }}>
            Tidak ada berkas berformat ZIP. Gunakan filter <strong>Isi File Zip</strong> untuk melihat dokumen satuan.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {zipDocs.map((doc) => (
              <div
                key={doc.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  padding: '12px 14px',
                  borderRadius: 8,
                  background: '#fff',
                  border: '1px solid #99f6e4',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 200, flex: 1 }}>
                  <FolderArchive size={18} color="#0f766e" />
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a' }}>{doc.fileName}</div>
                    <div style={{ fontSize: 12.5, color: '#64748b' }}>Arsip ZIP hasil anonimisasi</div>
                  </div>
                </div>
                <FileActionButtons
                  docId={doc.id}
                  fileUrl={doc.fileUrl}
                  fileName={doc.fileName}
                  hidePreview={true}
                />
              </div>
            ))}
          </div>
        )
      ) : loadingEntries ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 16, borderRadius: 8, background: '#fff', border: '1px solid #cbd5e1', color: '#475569', fontSize: 14 }}>
          <Loader2 size={16} /> Memuat daftar file di dalam ZIP...
        </div>
      ) : entriesError ? (
        <div style={{ padding: 14, borderRadius: 8, background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', fontSize: 14 }}>
          {entriesError}
        </div>
      ) : zipEntries.length === 0 && nonZipDocs.length === 0 ? (
        <div style={{ padding: 16, borderRadius: 8, background: '#fff', border: '1px dashed #cbd5e1', color: '#64748b', fontSize: 14 }}>
          Tidak ditemukan file di dalam arsip ZIP.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {zipEntries.length > 0 && zipEntries.every((entry) => entry.isDocument === false) && (
            <div style={{ padding: '12px 14px', borderRadius: 8, background: '#fffbeb', border: '1.5px solid #fcd34d', color: '#92400e', fontSize: 13.5, fontWeight: 600, lineHeight: 1.5 }}>
              Arsip ZIP yang diunggah tidak berisi dokumen perkara (PDF/DOCX), melainkan file lain. Kembalikan ke Divisi Klinik Hukum agar mengganti dengan arsip ZIP yang berisi berkas PDF/DOCX hasil anonimisasi.
            </div>
          )}
          {zipEntries.map((entry) => {
            const entryUrl = `/api/cases/${caseId}/dossier/zip-entries?docId=${encodeURIComponent(entry.docId)}&entry=${encodeURIComponent(entry.entryPath)}`;
            return (
              <div
                key={`${entry.docId}-${entry.entryPath}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  padding: '12px 14px',
                  borderRadius: 8,
                  background: '#fff',
                  border: '1px solid #cbd5e1',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 200, flex: 1 }}>
                  <FileText size={18} color="#1d4ed8" />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a', wordBreak: 'break-word' }}>
                      {entry.fileName}
                    </div>
                    <div style={{ fontSize: 12.5, color: '#64748b' }}>
                      Dari: {entry.zipFileName}
                      {entry.size !== null ? ` · ${formatSize(entry.size)}` : ''}
                    </div>
                  </div>
                </div>
                <FileActionButtons
                  fileUrl={entryUrl}
                  fileName={entry.fileName}
                  hidePreview={entry.canPreview === false}
                />
              </div>
            );
          })}

          {nonZipDocs.map((doc) => (
            <div
              key={doc.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                padding: '12px 14px',
                borderRadius: 8,
                background: '#fff',
                border: '1px solid #cbd5e1',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 200, flex: 1 }}>
                <FileText size={18} color="#0f766e" />
                <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a' }}>{doc.fileName}</div>
              </div>
              <FileActionButtons
                docId={doc.id}
                fileUrl={doc.fileUrl}
                fileName={doc.fileName}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
