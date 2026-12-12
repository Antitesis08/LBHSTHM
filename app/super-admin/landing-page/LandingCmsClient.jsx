'use client';

import { useState } from 'react';
import { Save, RotateCcw, ExternalLink } from 'lucide-react';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import { showToast } from '../../../src/components/GlobalToast';
import { DEFAULT_LANDING_CONTENT } from '../../../lib/landingContent';

export default function LandingCmsClient({ initialContent }) {
  const [content, setContent] = useState(initialContent || DEFAULT_LANDING_CONTENT);
  const [saving, setSaving] = useState(false);

  const updateField = (key, val) => {
    setContent((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/settings/landing', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan konten Landing Page.');
      setContent(data.content);
      showToast(data.message || 'Konten Landing Page berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err.message || 'Terjadi kesalahan saat menyimpan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setContent({ ...DEFAULT_LANDING_CONTENT });
    showToast('Form dikembalikan ke teks bawaan. Klik Simpan Perubahan untuk menerapkan.', 'info');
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

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '24px 20px 80px' }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Super Admin', href: '/super-admin/dashboard' },
          { label: 'Kelola Konten Landing Page' },
        ]}
        backHref="/super-admin/dashboard"
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            CMS Portal Publik — Super Admin
          </span>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0 6px' }}>
            Edit Konten Landing Page
          </h1>
          <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>
            Perbarui judul utama, deskripsi tentang kami, pengumuman, dan informasi kontak yang tampil pada halaman depan publik LKBH STHM.
          </p>
        </div>

        <a
          href="/"
          target="_blank"
          rel="noreferrer"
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
            textDecoration: 'none',
          }}
        >
          <ExternalLink size={14} /> Lihat Landing Page
        </a>
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>1. Bagian Hero (Beranda Utama)</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
              Label Atas (Eyebrow)
              <input type="text" value={content.eyebrow} onChange={(e) => updateField('eyebrow', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
            </label>
            <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
              Kata Sorotan (Italic)
              <input type="text" value={content.heroHighlight} onChange={(e) => updateField('heroHighlight', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
            </label>
          </div>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
            Judul Utama Hero
            <input type="text" value={content.heroTitle} onChange={(e) => updateField('heroTitle', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
            Deskripsi Hero
            <textarea rows={3} value={content.heroText} onChange={(e) => updateField('heroText', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
            Banner Pengumuman (Opsional — kosongkan jika tidak ingin menampilkan banner)
            <input
              type="text"
              placeholder="Contoh: Layanan konsultasi hukum buka Senin–Jumat pukul 08.00–16.00 WIB."
              value={content.announcement}
              onChange={(e) => updateField('announcement', e.target.value)}
              style={{ ...inputStyle, marginTop: 4 }}
            />
          </label>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>2. Bagian Tentang Kami</h2>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
            Judul Tentang Kami
            <input type="text" value={content.aboutTitle} onChange={(e) => updateField('aboutTitle', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
            Deskripsi Tentang Kami
            <textarea rows={3} value={content.aboutText} onChange={(e) => updateField('aboutText', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
          </label>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>3. Informasi Kontak & Jam Layanan</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
              Alamat Kantor
              <input type="text" value={content.contactAddress} onChange={(e) => updateField('contactAddress', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
            </label>
            <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
              Jam Operasional
              <input type="text" value={content.contactHours} onChange={(e) => updateField('contactHours', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
            </label>
            <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
              Email Resmi
              <input type="email" value={content.contactEmail} onChange={(e) => updateField('contactEmail', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
            </label>
            <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
              Telepon / Hotline
              <input type="text" value={content.contactPhone} onChange={(e) => updateField('contactPhone', e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleReset}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 16px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: '#fff',
              color: '#475569',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={15} /> Reset Bawaan
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 20px',
              borderRadius: 8,
              border: 'none',
              background: '#16a34a',
              color: '#fff',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: saving ? 'wait' : 'pointer',
            }}
          >
            <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan Perubahan Landing Page'}
          </button>
        </div>
      </form>
    </div>
  );
}
