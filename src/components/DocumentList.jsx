'use client';

import { useState, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FileText, Archive, ArchiveRestore } from 'lucide-react';
import FileActionButtons from './FileActionButtons';
import FilePreviewModal from './FilePreviewModal';

export const DOCUMENT_CATEGORIES = [
  {
    key: 'CLIENT',
    label: 'Berkas Permohonan & Bukti Klien',
    badge: 'Berkas Klien',
    color: 'var(--txt-secondary)',
    bg: 'var(--bg-subtle)',
    border: 'var(--border-subtle)',
  },
  {
    key: 'LO_GELAR_KASUS',
    label: 'Legal Opinion (Gelar Kasus)',
    badge: 'LO Gelar Kasus',
    color: 'var(--txt-info)',
    bg: 'var(--status-info-bg)',
    border: 'var(--status-info-border)',
  },
  {
    key: 'SPRIN',
    label: 'Surat Perintah (SPRIN) & Surat Kuasa',
    badge: 'SPRIN / SKK',
    color: 'var(--txt-warning)',
    bg: 'var(--status-warning-bg)',
    border: 'var(--status-warning-border)',
  },
  {
    key: 'PENANGANAN',
    label: 'Dokumen Penanganan & Hasil Petugas',
    badge: 'Dokumen Penanganan',
    color: 'var(--txt-success)',
    bg: 'var(--status-success-bg)',
    border: 'var(--status-success-border)',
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
  const prefersReducedMotion = useReducedMotion();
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
      <div
        style={{
          textAlign: 'center',
          color: 'var(--txt-muted)',
          padding: '36px 16px',
          fontSize: 'var(--fs-sm)',
          background: 'var(--bg-subtle)',
          borderRadius: 12,
          border: '1px dashed var(--card-border)',
        }}
      >
        <FileText size={26} style={{ margin: '0 auto 8px', opacity: 0.55 }} />
        <p style={{ margin: 0, fontWeight: 600 }}>Belum ada dokumen untuk kasus ini.</p>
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

  const archiveTabs = [
    { key: 'ACTIVE', label: `Berkas Aktif (${activeCount})` },
    { key: 'ARCHIVED', label: `Arsip (${archivedCount})` },
    { key: 'ALL', label: `Semua (${categorizedDocs.length})` },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Toolbar Filter: Animated Pill Tabs + Dropdown Kategori & Sumber */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        {canArchive && (
          <div className="cust-tabs-bar" role="tablist" aria-label="Filter Arsip Dokumen" style={{ margin: 0 }}>
            {archiveTabs.map((tab) => {
              const active = filterTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilterTab(tab.key)}
                  className={`cust-tab-btn${active ? ' is-active' : ''}`}
                  style={{ position: 'relative' }}
                >
                  {active && (
                    <motion.span
                      layoutId="doc-list-archive-tab"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 460, damping: 36 }
                      }
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: 999,
                        background: 'var(--brand-primary)',
                        zIndex: 0,
                      }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 1 }}>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            id="doc-category-filter"
            aria-label="Filter Kategori Dokumen"
            value={categoryTab}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="ui-filter-select"
            style={{ minWidth: 230 }}
          >
            <option value="ALL">Semua Kategori ({archiveFilteredDocs.length})</option>
            {visibleCategories.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label} ({categoryCounts[cat.key] || 0})
              </option>
            ))}
          </select>

          {categoryTab === 'PENANGANAN' && (
            <select
              id="doc-source-filter"
              aria-label="Filter Sumber Dokumen"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="ui-filter-select"
              style={{ minWidth: 200 }}
            >
              <option value="ALL">Semua Sumber ({penangananDocs.length})</option>
              <option value="CONSULTANT_GENERATED">Dibuat Petugas ({consultantGeneratedCount})</option>
              <option value="EXTERNAL_OFFICIAL">Dokumen Resmi Eksternal ({externalOfficialCount})</option>
            </select>
          )}
        </div>
      </div>

      {/* Daftar Dokumen (Forest Cream Numbered Table) */}
      {visibleDocs.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            color: 'var(--txt-muted)',
            padding: '32px 16px',
            fontSize: 'var(--fs-sm)',
            background: 'var(--bg-subtle)',
            borderRadius: 12,
            border: '1px dashed var(--card-border)',
          }}
        >
          <FileText size={26} style={{ margin: '0 auto 6px', opacity: 0.55 }} />
          <p style={{ margin: 0, fontWeight: 600 }}>
            {categoryTab !== 'ALL'
              ? `Belum ada dokumen pada kategori "${CATEGORY_MAP[categoryTab]?.label || ''}"${categoryTab === 'PENANGANAN' && sourceFilter !== 'ALL' ? ` dengan sumber "${SOURCE_LABELS[sourceFilter] || ''}"` : ''}.`
              : filterTab === 'ARCHIVED'
              ? 'Belum ada dokumen yang diarsipkan.'
              : 'Tidak ada dokumen aktif.'}
          </p>
        </div>
      ) : (
        <div className="ui-table-card">
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                  <th style={{ minWidth: 280 }}>Nama Dokumen &amp; Kategori</th>
                  <th style={{ minWidth: 190 }}>Sumber &amp; Waktu Unggah</th>
                  <th style={{ textAlign: 'center', width: canArchive ? 290 : 190 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visibleDocs.map((doc, idx) => {
                  const isFlagged = flaggedFiles.includes(doc.fileName);
                  const cat = CATEGORY_MAP[doc._categoryKey] || DOCUMENT_CATEGORIES[0];
                  const sourceLabel = SOURCE_LABELS[doc.source] || '';

                  return (
                    <tr
                      key={doc.id}
                      id={`doc-${doc.id}`}
                      style={
                        isFlagged
                          ? { background: 'var(--status-danger-bg)' }
                          : doc.isArchived
                          ? { background: 'var(--bg-subtle)' }
                          : undefined
                      }
                    >
                      <td className="ui-table-num">{idx + 1}</td>

                      <td style={{ maxWidth: 440 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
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
                            <span
                              style={{
                                fontSize: 'var(--fs-2xs)',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 999,
                                background: 'var(--status-danger-solid)',
                                color: 'var(--txt-on-dark)',
                              }}
                            >
                              Perlu Revisi
                            </span>
                          )}
                          {doc.isArchived && (
                            <span
                              style={{
                                fontSize: 'var(--fs-2xs)',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 999,
                                background: 'var(--bg-subtle)',
                                color: 'var(--txt-secondary)',
                                border: '1px solid var(--border-subtle)',
                              }}
                            >
                              Diarsipkan
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            textAlign: 'left',
                            cursor: 'pointer',
                            fontWeight: 700,
                            fontSize: 'var(--fs-sm)',
                            color: isFlagged ? 'var(--txt-danger)' : 'var(--txt-primary)',
                            lineHeight: 1.45,
                            wordBreak: 'break-word',
                          }}
                        >
                          {doc.fileName}
                        </button>
                      </td>

                      <td>
                        <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                          {sourceLabel || 'Dokumen Perkara'}
                          {doc.uploader?.name ? ` · ${doc.uploader.name}` : ''}
                        </div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                          {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
                            new Date(doc.createdAt)
                          )}
                        </div>
                      </td>

                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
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
                              className="btn-secondary"
                              style={{
                                padding: '5px 10px',
                                fontSize: 'var(--fs-xs)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: doc.isArchived ? 'var(--status-info-bg)' : 'var(--bg-card)',
                                borderColor: doc.isArchived ? 'var(--status-info-border)' : 'var(--card-border)',
                                color: doc.isArchived ? 'var(--txt-info)' : 'var(--txt-secondary)',
                              }}
                            >
                              {doc.isArchived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                              {togglingId === doc.id ? '...' : doc.isArchived ? 'Pulihkan' : 'Arsipkan'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <FilePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        docId={previewDoc?.id}
        fileUrl={previewDoc?.fileUrl}
        fileName={previewDoc?.fileName || 'Dokumen.pdf'}
      />
    </div>
  );
}
