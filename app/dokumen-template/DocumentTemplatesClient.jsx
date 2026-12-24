'use client';

import { useState } from 'react';
import { ArrowLeft, Download, FileText, Save, UploadCloud, ChevronRight } from 'lucide-react';
import PageBreadcrumbs from '../../src/components/PageBreadcrumbs';
import DocxToPdfButton from '../../src/components/DocxToPdfButton';
import { showToast } from '../../src/components/GlobalToast';

export default function DocumentTemplatesClient({ initialTemplates = [], homeHref, homeLabel }) {
  const [templates, setTemplates] = useState(initialTemplates);
  const [selectedKey, setSelectedKey] = useState(null); // Level 2 List -> Level 3 Editor
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const selected = templates.find((t) => t.key === selectedKey) || null;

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
    padding: '9px 12px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    fontSize: 13.5,
    boxSizing: 'border-box',
    background: '#fff',
  };

  // LEVEL 3: Halaman Detail / Editor Format Dokumen
  if (selected) {
    return (
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 20px 80px' }}>
        <PageBreadcrumbs
          items={[
            { label: homeLabel, href: homeHref },
            { label: 'Format Dokumen Aplikasi', href: '#' },
            { label: selected.name },
          ]}
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <div>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
              {selected.category}
            </span>
            <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 24, fontWeight: 600, color: 'var(--ink)', margin: '4px 0 0' }}>
              Edit Format: {selected.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setSelectedKey(null)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: '#fff',
              color: '#0f172a',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={14} /> Kembali ke Daftar Dokumen
          </button>
        </div>

        <form onSubmit={handleSaveFormat} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 18 }}>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
            Nama Template Dokumen
            <input type="text" value={selected.name} onChange={(e) => updateSelected('name', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
            Judul Kop / Header Dokumen
            <input type="text" value={selected.headerTitle} onChange={(e) => updateSelected('headerTitle', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
            Subjudul Kop Dokumen
            <input type="text" value={selected.headerSubtitle || ''} onChange={(e) => updateSelected('headerSubtitle', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
            Isi / Klausul Standar Format Dokumen
            <textarea rows={6} value={selected.bodyTemplate} onChange={(e) => updateSelected('bodyTemplate', e.target.value)} style={{ ...inputStyle, marginTop: 4, lineHeight: 1.55 }} />
          </label>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
            Catatan Kaki / Penandatangan
            <input type="text" value={selected.footerNote || ''} onChange={(e) => updateSelected('footerNote', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '10px 18px',
                borderRadius: 8,
                border: 'none',
                background: '#16a34a',
                color: '#fff',
                fontSize: 13,
                fontWeight: 700,
                cursor: saving ? 'wait' : 'pointer',
              }}
            >
              <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan Format Dokumen'}
            </button>
          </div>
        </form>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>File Template Microsoft Word (.docx)</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
              Unduh file template saat ini, unggah file `.docx` pengganti, atau konversi `.docx` menjadi `.pdf`.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {selected.docxFileUrl && (
              <a
                href={selected.docxFileUrl}
                download
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 13px',
                  borderRadius: 7,
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1d4ed8',
                  fontSize: 12.5,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <Download size={14} /> Unduh .docx
              </a>
            )}
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 13px',
                borderRadius: 7,
                background: '#0f172a',
                color: '#fff',
                fontSize: 12.5,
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
    );
  }

  // LEVEL 2: Daftar Template Dokumen
  return (
    <div style={{ maxWidth: 1050, margin: '0 auto', padding: '24px 20px 80px' }}>
      <PageBreadcrumbs
        items={[
          { label: homeLabel, href: homeHref },
          { label: 'Format Dokumen Aplikasi' },
        ]}
        backHref={homeHref}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Super Admin &amp; Sekretaris LKBH
          </span>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0 6px' }}>
            Manajemen Format Semua Dokumen
          </h1>
          <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>
            Pilih dokumen di bawah untuk mengedit kop, isi format surat dinas, atau mengganti file template `.docx`.
          </p>
        </div>
        <DocxToPdfButton label="Convert DOCX → PDF" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
        {templates.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSelectedKey(t.key)}
            style={{
              textAlign: 'left',
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              padding: 18,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: '#f0f9ff', color: '#0369a1' }}>
                {t.category}
              </span>
              <ChevronRight size={16} color="#94a3b8" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={18} color="#16a34a" />
              <strong style={{ fontSize: 14.5, color: '#0f172a' }}>{t.name}</strong>
            </div>
            <p style={{ margin: 0, fontSize: 12.5, color: '#64748b', lineHeight: 1.45 }}>
              {t.headerTitle}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
