'use client';

import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  FileText,
  Save,
  UploadCloud,
  Search,
  Pencil,
  X,
  CheckCircle2,
  FileCode2,
} from 'lucide-react';
import PageBreadcrumbs from '../../src/components/PageBreadcrumbs';
import DocxToPdfButton from '../../src/components/DocxToPdfButton';
import DrawerQuickNav from '../../src/components/DrawerQuickNav';
import { showToast } from '../../src/components/GlobalToast';

export default function DocumentTemplatesClient({ initialTemplates = [], homeHref, homeLabel }) {
  const [templates, setTemplates] = useState(initialTemplates);
  const [selectedKey, setSelectedKey] = useState(null);
  const [markedRowId, setMarkedRowId] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedKey) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving && !uploading) {
        setSelectedKey(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedKey, saving, uploading]);

  const selected = templates.find((t) => t.key === selectedKey) || null;

  const categories = useMemo(() => {
    const set = new Set();
    templates.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set);
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${t.name || ''} ${t.category || ''} ${t.headerTitle || ''} ${t.key || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [templates, search, categoryFilter]);

  const updateSelected = (field, value) => {
    setTemplates((prev) =>
      prev.map((t) => (t.key === selectedKey ? { ...t, [field]: value } : t))
    );
  };

  const handleSaveFormat = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch('/api/document-templates', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selected),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan format dokumen.');
      showToast(data.message || 'Format dokumen berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err.message || 'Terjadi kesalahan saat menyimpan format.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDocx = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selected) return;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.set('key', selected.key);
      fd.set('file', file);
      const res = await fetch('/api/document-templates', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah template .docx.');
      updateSelected('docxFileUrl', data.docxFileUrl);
      showToast(data.message || 'File template .docx berhasil diperbarui.', 'success');
    } catch (err) {
      showToast(err.message || 'Terjadi kesalahan saat mengunggah template.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 9,
    border: '1.5px solid var(--border-strong)',
    fontSize: 'var(--fs-sm)',
    boxSizing: 'border-box',
    background: 'var(--bg-card)',
    color: 'var(--txt-primary)',
    fontFamily: 'inherit',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs
        items={[
          { label: homeLabel, href: homeHref },
          { label: 'Format Dokumen Aplikasi' },
        ]}
        backHref={homeHref}
      />

      {/* Editorial Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Manajemen Format Dokumen</h1>
          <p className="cust-page-sub">
            Kelola kop surat dinas, klausul standar, dan file template Microsoft Word (.docx) yang digunakan di seluruh aplikasi LKBH STHM.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <DocxToPdfButton label="Convert DOCX → PDF" />
        </div>
      </div>

      {/* Standard 1-Row Filter Bar */}
      <div className="ui-filter-bar">
        <div className="ui-filter-search">
          <Search
            size={16}
            color="#64746C"
            style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama template, kategori, atau judul kop..."
          />
        </div>
        <select
          className="ui-filter-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="ALL">Semua Kategori ({templates.length})</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <div className="ui-filter-count">
          {filteredTemplates.length} dari {templates.length} format
        </div>
      </div>

      {/* Numbered Table */}
      <div className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
        {filteredTemplates.length === 0 ? (
          <div style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--txt-muted)' }}>
            Tidak ada template dokumen yang sesuai pencarian.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="ui-table" style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th style={{ width: 56, textAlign: 'center' }}>No</th>
                  <th>Nama &amp; Kategori Dokumen</th>
                  <th>Judul Kop / Header</th>
                  <th style={{ width: 155 }}>Status .docx</th>
                  <th style={{ width: 155, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredTemplates.map((t, idx) => {
                  const isRowSelected = selectedKey ? selectedKey === t.key : markedRowId === t.key;
                  return (
                  <tr key={t.key} className={`is-clickable${isRowSelected ? ' is-selected' : ''}`} onClick={() => setMarkedRowId((prev) => (prev === t.key ? null : t.key))}>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--txt-muted)' }}>{idx + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span
                          style={{
                            fontSize: 'var(--fs-2xs)',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: 'var(--bg-tint-green)',
                            color: 'var(--txt-brand)',
                            border: '1px solid var(--border-brand)',
                          }}
                        >
                          {t.category}
                        </span>
                        {isRowSelected && <span className="ui-row-selected-pill">Dipilih</span>}
                      </div>
                      <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>{t.name}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)', lineHeight: 1.45 }}>
                        {t.headerTitle || '-'}
                      </div>
                    </td>
                    <td>
                      {t.docxFileUrl ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 700,
                            background: 'var(--status-success-bg)',
                            color: 'var(--txt-success)',
                            border: '1px solid var(--status-success-border)',
                          }}
                        >
                          <CheckCircle2 size={13} /> Tersedia
                        </span>
                      ) : (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 600,
                            background: 'var(--bg-subtle)',
                            color: 'var(--txt-muted)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          Format Teks
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedKey(t.key)}
                        className="ui-table-detail-btn"
                      >
                        <Pencil size={13} /> Edit Format
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Portaled Slide-Over Editor Drawer */}
      {mounted && selected && createPortal(
        <div
          className="ui-case-drawer-backdrop"
          onClick={() => !saving && !uploading && setSelectedKey(null)}
        >
          <DrawerQuickNav
            items={filteredTemplates}
            currentIndex={filteredTemplates.findIndex((t) => t.key === selected.key)}
            onSelectIndex={(idx) => {
              if (filteredTemplates[idx]) setSelectedKey(filteredTemplates[idx].key);
            }}
            getItemLabel={(item) => item.name || item.key}
            disabled={saving || uploading}
          />
          <div
            className="ui-case-drawer"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="ui-case-drawer-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span
                      style={{
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        padding: '2px 9px',
                        borderRadius: 999,
                        background: 'rgba(242,238,227,0.16)',
                        color: 'var(--txt-on-dark)',
                      }}
                    >
                      {selected.category}
                    </span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--txt-on-dark)', lineHeight: 1.35 }}>
                    Edit Format: {selected.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => !saving && !uploading && setSelectedKey(null)}
                  aria-label="Tutup panel"
                  className="ui-case-drawer-close"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Drawer Body */}
            <div className="ui-case-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="ui-task-tray" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="ui-task-tray-label">
                  <span className="ui-task-tray-dot" />
                  PENGATURAN FORMAT &amp; FILE TEMPLATE
                </div>

                {/* Card 1: Format Teks & Kop */}
                <div className="ui-task-card">
                  <div className="ui-task-card-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="ui-task-icon-box">
                        <FileCode2 size={15} />
                      </div>
                      <div>
                        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                          Struktur Kop &amp; Klausul Standar
                        </div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                          Perubahan langsung diterapkan pada dokumen yang dicetak dari aplikasi.
                        </div>
                      </div>
                    </div>
                  </div>
                  <form onSubmit={handleSaveFormat} className="ui-task-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Nama Template Dokumen
                      <input
                        type="text"
                        value={selected.name}
                        onChange={(e) => updateSelected('name', e.target.value)}
                        style={{ ...inputStyle, marginTop: 4 }}
                      />
                    </label>
                    <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Judul Kop / Header Dokumen
                      <input
                        type="text"
                        value={selected.headerTitle}
                        onChange={(e) => updateSelected('headerTitle', e.target.value)}
                        style={{ ...inputStyle, marginTop: 4 }}
                      />
                    </label>
                    <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Subjudul Kop Dokumen
                      <input
                        type="text"
                        value={selected.headerSubtitle || ''}
                        onChange={(e) => updateSelected('headerSubtitle', e.target.value)}
                        style={{ ...inputStyle, marginTop: 4 }}
                      />
                    </label>
                    <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Isi / Klausul Standar Format Dokumen
                      <textarea
                        rows={6}
                        value={selected.bodyTemplate}
                        onChange={(e) => updateSelected('bodyTemplate', e.target.value)}
                        style={{ ...inputStyle, marginTop: 4, lineHeight: 1.55 }}
                      />
                    </label>
                    <label style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                      Catatan Kaki / Penandatangan
                      <input
                        type="text"
                        value={selected.footerNote || ''}
                        onChange={(e) => updateSelected('footerNote', e.target.value)}
                        style={{ ...inputStyle, marginTop: 4 }}
                      />
                    </label>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
                      <button
                        type="submit"
                        disabled={saving}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 7,
                          padding: '10px 18px',
                          borderRadius: 9,
                          border: 'none',
                          background: 'var(--brand-primary)',
                          color: 'var(--txt-on-dark)',
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 700,
                          cursor: saving ? 'wait' : 'pointer',
                        }}
                      >
                        <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan Format Dokumen'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Card 2: File .docx */}
                <div className="ui-task-card">
                  <div className="ui-task-card-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="ui-task-icon-box">
                        <FileText size={15} />
                      </div>
                      <div>
                        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                          File Template Microsoft Word (.docx)
                        </div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>
                          Unduh template aktif, unggah file `.docx` pengganti, atau konversi ke `.pdf`.
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="ui-task-card-body" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    {selected.docxFileUrl && (
                      <a
                        href={selected.docxFileUrl}
                        download
                        className="ui-download-btn"
                        style={{ textDecoration: 'none' }}
                      >
                        <Download size={14} /> Unduh .docx
                      </a>
                    )}
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 7,
                        padding: '8px 14px',
                        borderRadius: 8,
                        background: 'var(--brand-primary)',
                        color: 'var(--txt-on-dark)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        cursor: uploading ? 'wait' : 'pointer',
                      }}
                    >
                      <UploadCloud size={14} /> {uploading ? 'Mengunggah...' : 'Ganti File .docx'}
                      <input type="file" accept=".docx" onChange={handleUploadDocx} style={{ display: 'none' }} />
                    </label>
                    <DocxToPdfButton label="Convert DOCX → PDF" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
