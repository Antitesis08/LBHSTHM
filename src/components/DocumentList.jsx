'use client';

import { useState, useMemo } from 'react';
import { FileText, Archive, ArchiveRestore } from 'lucide-react';
import FileActionButtons from './FileActionButtons';
import FilePreviewModal from './FilePreviewModal';

export const DOCUMENT_CATEGORIES = [
  {
    key: 'CLIENT',
    label: 'Berkas Permohonan & Bukti Klien',
    badge: 'Berkas Klien',
    color: 'var(--txt-muted)',
    bg: '#f1f5f9',
    border: '#cbd5e1',
  },
  {
    key: 'LO_GELAR_KASUS',
    label: 'Legal Opinion (Gelar Kasus)',
    badge: 'LO Gelar Kasus',
    color: 'var(--txt-info)',
    bg: '#eff6ff',
    border: '#bfdbfe',
  },
  {
    key: 'SPRIN',
    label: 'Surat Perintah (SPRIN) & Surat Kuasa',
    badge: 'SPRIN / Surat Kuasa',
    color: 'var(--txt-warning)',
    bg: '#fffbeb',
    border: '#fde68a',
  },
  {
    key: 'PENANGANAN',
    label: 'Dokumen Penanganan & Hasil Petugas',
    badge: 'Dokumen Penanganan',
    color: 'var(--txt-success)',
    bg: '#f0fdf4',
    border: '#bbf7d0',
  },
];

const INTERNAL_ONLY_CATEGORY_KEYS = new Set(['SPRIN', 'LO_GELAR_KASUS']);
const CATEGORY_MAP = Object.fromEntries(DOCUMENT_CATEGORIES.map((c) => [c.key, c]));

const SOURCE_LABELS = {
  CLIENT: 'Klien',
  CONSULTANT_GENERATED: 'Dibuat Petugas',
  EXTERNAL_OFFICIAL: 'Dokumen Resmi Eksternal',
};

export function classifyCaseDocument(doc) {
  const fileUrl = String(doc?.fileUrl || '').toLowerCase();
  const fileName = String(doc?.fileName || '');

  if (doc?.source === 'CLIENT') {
    return 'CLIENT';
  }
  if (fileUrl.includes('/legal-opinion/')) {
    return 'LO_GELAR_KASUS';
  }
  if (
    fileUrl.includes('/surat-tugas/') ||
    /surat[\s_-]*(tugas|perintah|kuasa)|sprin|\bskk\b/i.test(fileName)
  ) {
    return 'SPRIN';
  }
  return 'PENANGANAN';
}

export default function DocumentList({
  docs = [],
  flaggedFiles = [],
  canArchive = false,
  hideInternalCategories = false,
  onArchiveToggled,
  onNotify,
}) {
  const [previewDoc, setPreviewDoc] = useState(null);
  const [categoryTab, setCategoryTab] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [filterTab, setFilterTab] = useState('ACTIVE'); // 'ACTIVE' | 'ARCHIVED' | 'ALL'
  const [togglingId, setTogglingId] = useState(null);

  const visibleCategories = useMemo(
    () =>
      hideInternalCategories
        ? DOCUMENT_CATEGORIES.filter((c) => !INTERNAL_ONLY_CATEGORY_KEYS.has(c.key))
        : DOCUMENT_CATEGORIES,
    [hideInternalCategories]
  );

  const categorizedDocs = useMemo(() => {
    return (docs || [])
      .map((d) => ({ ...d, _categoryKey: classifyCaseDocument(d) }))
      .filter((d) => !hideInternalCategories || !INTERNAL_ONLY_CATEGORY_KEYS.has(d._categoryKey));
  }, [docs, hideInternalCategories]);

  if (!categorizedDocs || categorizedDocs.length === 0) {
    return (
      <div style={{ textAlign: 'center', color: 'var(--txt-muted)', padding: '40px 0', fontSize: 'var(--fs-base)' }}>
        <FileText size={28} style={{ marginBottom: 8, opacity: 0.5 }} />
        <p style={{ margin: 0 }}>Belum ada dokumen untuk kasus ini.</p>
      </div>
    );
  }

  const archiveFilteredDocs = categorizedDocs.filter((d) => {
    if (!canArchive) return true;
    if (filterTab === 'ACTIVE') return !d.isArchived;
    if (filterTab === 'ARCHIVED') return Boolean(d.isArchived);
    return true;
  });

  const activeCount = categorizedDocs.filter((d) => !d.isArchived).length;
  const archivedCount = categorizedDocs.filter((d) => d.isArchived).length;

  const categoryCounts = {};
  for (const cat of visibleCategories) {
    categoryCounts[cat.key] = archiveFilteredDocs.filter((d) => d._categoryKey === cat.key).length;
  }

  const penangananDocs = archiveFilteredDocs.filter((d) => d._categoryKey === 'PENANGANAN');
  const consultantGeneratedCount = penangananDocs.filter((d) => d.source === 'CONSULTANT_GENERATED').length;
  const externalOfficialCount = penangananDocs.filter((d) => d.source === 'EXTERNAL_OFFICIAL').length;

  const visibleDocs = archiveFilteredDocs.filter((d) => {
    if (categoryTab !== 'ALL' && d._categoryKey !== categoryTab) return false;
    if (categoryTab === 'PENANGANAN' && sourceFilter !== 'ALL' && d.source !== sourceFilter) {
      return false;
    }
    return true;
  });

  const handleCategoryChange = (nextCategory) => {
    setCategoryTab(nextCategory);
    setSourceFilter('ALL');
  };

  const handleToggleArchive = async (e, doc) => {
    e.stopPropagation();
    if (!doc?.id) return;
    setTogglingId(doc.id);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isArchived: !doc.isArchived }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status arsip dokumen.');
      if (typeof onArchiveToggled === 'function') {
        onArchiveToggled(data.document);
      }
      if (typeof onNotify === 'function') {
        onNotify(data.message);
      }
    } catch (err) {
      if (typeof onNotify === 'function') {
        onNotify(err.message || 'Gagal memperbarui status arsip dokumen.');
      }
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <>
      {canArchive && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          {[
            { key: 'ACTIVE', label: `Berkas Aktif (${activeCount})` },
            { key: 'ARCHIVED', label: `Arsip (${archivedCount})` },
            { key: 'ALL', label: `Semua (${categorizedDocs.length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterTab(tab.key)}
              style={{
                padding: '7px 13px',
                borderRadius: 7,
                fontSize: 'var(--fs-sm)',
                fontWeight: 700,
                cursor: 'pointer',
                border: `1.5px solid ${filterTab === tab.key ? '#15803D' : '#cbd5e1'}`,
                background: filterTab === tab.key ? '#f0fdf4' : '#fff',
                color: filterTab === tab.key ? '#166534' : '#475569',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Dropdown Filter Kategori & Sumber Dokumen */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <label htmlFor="doc-category-filter" style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
            Kategori Dokumen:
          </label>
          <select
            id="doc-category-filter"
            value={categoryTab}
            onChange={(e) => handleCategoryChange(e.target.value)}
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              border: '1.5px solid #cbd5e1',
              background: '#fff',
              color: 'var(--txt-primary)',
              fontSize: 'var(--fs-base)',
              fontWeight: 700,
              minWidth: 280,
              cursor: 'pointer',
            }}
          >
            <option value="ALL">Semua Kategori ({archiveFilteredDocs.length})</option>
            {visibleCategories.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label} ({categoryCounts[cat.key] || 0})
              </option>
            ))}
          </select>
        </div>

        {categoryTab === 'PENANGANAN' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label htmlFor="doc-source-filter" style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
              Sumber:
            </label>
            <select
              id="doc-source-filter"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                border: '1.5px solid #cbd5e1',
                background: '#fff',
                color: 'var(--txt-primary)',
                fontSize: 'var(--fs-base)',
                fontWeight: 700,
                minWidth: 230,
                cursor: 'pointer',
              }}
            >
              <option value="ALL">Semua Sumber ({penangananDocs.length})</option>
              <option value="CONSULTANT_GENERATED">Dibuat Petugas ({consultantGeneratedCount})</option>
              <option value="EXTERNAL_OFFICIAL">Dokumen Resmi Eksternal ({externalOfficialCount})</option>
            </select>
          </div>
        )}
      </div>

      {visibleDocs.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--txt-muted)', padding: '32px 0', fontSize: 'var(--fs-base)', background: '#f8fafc', borderRadius: 10, border: '1px dashed #cbd5e1' }}>
          <FileText size={26} style={{ marginBottom: 6, opacity: 0.5 }} />
          <p style={{ margin: 0, fontWeight: 600 }}>
            {categoryTab !== 'ALL'
              ? `Belum ada dokumen pada kategori "${CATEGORY_MAP[categoryTab]?.label || ''}"${categoryTab === 'PENANGANAN' && sourceFilter !== 'ALL' ? ` dengan sumber "${SOURCE_LABELS[sourceFilter] || ''}"` : ''}.`
              : filterTab === 'ARCHIVED'
              ? 'Belum ada dokumen yang diarsipkan.'
              : 'Tidak ada dokumen aktif.'}
          </p>
        </div>
      ) : (
        <div className="document-grid">
          {visibleDocs.map((doc) => {
            const isFlagged = flaggedFiles.includes(doc.fileName);
            const cat = CATEGORY_MAP[doc._categoryKey] || DOCUMENT_CATEGORIES[0];
            const sourceLabel = SOURCE_LABELS[doc.source] || '';

            return (
              <div
                className="document-card"
                key={doc.id}
                id={`doc-${doc.id}`}
                onClick={() => setPreviewDoc(doc)}
                style={{
                  cursor: 'pointer',
                  alignItems: 'center',
                  gap: 12,
                  background: isFlagged ? '#fef2f2' : doc.isArchived ? '#f8fafc' : undefined,
                  borderColor: isFlagged ? '#fca5a5' : doc.isArchived ? '#cbd5e1' : undefined,
                }}
              >
                <div
                  className={`file-icon ${doc.isGenerated ? '' : 'warm'}`}
                  style={{ background: cat.bg, color: cat.color, border: `1px solid ${cat.border}` }}
                >
                  <FileText size={20} />
                </div>
                <div style={{ minWidth: 0, flex: '1 1 200px', overflow: 'hidden' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                    <strong style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: isFlagged ? '#991b1b' : '#0f172a', fontSize: 'var(--fs-base)' }}>
                      {doc.fileName}
                    </strong>
                    <span
                      style={{
                        fontSize: 'var(--fs-2xs)',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: cat.bg,
                        color: cat.color,
                        border: `1px solid ${cat.border}`,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {cat.badge}
                    </span>
                    {isFlagged && (
                      <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: '#dc2626', color: 'var(--txt-on-dark)' }}>
                        Perlu Revisi
                      </span>
                    )}
                    {doc.isArchived && (
                      <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: '#e2e8f0', color: 'var(--txt-secondary)' }}>
                        Diarsipkan
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                    {doc.fileType?.split('/').pop()?.toUpperCase() || 'PDF'}
                    {sourceLabel ? ` · ${sourceLabel}` : ''}
                    {doc.uploader ? ` · ${doc.uploader.name}` : ''}
                  </span>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                    {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(doc.createdAt))}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                  <FileActionButtons
                    docId={doc.id}
                    fileUrl={doc.fileUrl}
                    fileName={doc.fileName}
                  />
                  {canArchive && (
                    <button
                      type="button"
                      disabled={togglingId === doc.id}
                      onClick={(e) => handleToggleArchive(e, doc)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '6px 10px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        background: doc.isArchived ? '#eff6ff' : '#fff',
                        color: doc.isArchived ? '#1d4ed8' : '#334155',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        cursor: togglingId === doc.id ? 'wait' : 'pointer',
                      }}
                    >
                      {doc.isArchived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                      {togglingId === doc.id ? '...' : doc.isArchived ? 'Batalkan Arsip' : 'Arsipkan'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <FilePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        docId={previewDoc?.id}
        fileUrl={previewDoc?.fileUrl}
        fileName={previewDoc?.fileName || 'Dokumen.pdf'}
      />
    </>
  );
}
