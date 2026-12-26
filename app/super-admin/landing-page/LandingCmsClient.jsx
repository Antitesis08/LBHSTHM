'use client';

import { useState } from 'react';
import {
  Save,
  RotateCcw,
  ExternalLink,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  Compass,
  CalendarDays,
  Users,
  Phone,
  Layout,
  GraduationCap,
} from 'lucide-react';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import { showToast } from '../../../src/components/GlobalToast';
import { DEFAULT_LANDING_CONTENT, mergeLandingContent } from '../../../lib/landingContent';

const TABS = [
  { id: 'HERO', label: 'Hero & Background', icon: Layout },
  { id: 'VISION', label: 'Tentang & Visi Misi', icon: Compass },
  { id: 'ACTIVITIES', label: 'Riwayat Kegiatan', icon: CalendarDays },
  { id: 'OFFICERS', label: 'Profil Petugas', icon: Users },
  { id: 'CONTACT', label: 'Kontak', icon: Phone },
];

export default function LandingCmsClient({ initialContent, initialRegisteredOfficers = [] }) {
  const [content, setContent] = useState(() => mergeLandingContent(initialContent));
  const [registeredOfficers, setRegisteredOfficers] = useState(initialRegisteredOfficers);
  const [savingOfficerId, setSavingOfficerId] = useState('');
  const [activeTab, setActiveTab] = useState('HERO');
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState('');

  const updateRegisteredOfficer = (idx, key, val) => {
    setRegisteredOfficers((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [key]: val } : item))
    );
  };

  const updateRegisteredOfficerEdu = (offIdx, eduIdx, key, val) => {
    setRegisteredOfficers((prev) =>
      prev.map((off, i) => {
        if (i !== offIdx) return off;
        const nextEdu = (off.education || []).map((ed, j) =>
          j === eduIdx ? { ...ed, [key]: val } : ed
        );
        return { ...off, education: nextEdu };
      })
    );
  };

  const addRegisteredOfficerEdu = (offIdx) => {
    setRegisteredOfficers((prev) =>
      prev.map((off, i) =>
        i === offIdx
          ? {
              ...off,
              education: [...(off.education || []), { level: '', institution: '', period: '' }],
            }
          : off
      )
    );
  };

  const removeRegisteredOfficerEdu = (offIdx, eduIdx) => {
    setRegisteredOfficers((prev) =>
      prev.map((off, i) =>
        i === offIdx
          ? {
              ...off,
              education: (off.education || []).filter((_, j) => j !== eduIdx),
            }
          : off
      )
    );
  };

  async function saveRegisteredOfficer(officer, idx) {
    if (!officer?.consultantProfileId) return;
    setSavingOfficerId(officer.consultantProfileId);
    try {
      const res = await fetch('/api/settings/landing/officers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consultantProfileId: officer.consultantProfileId,
          displayRole: officer.role,
          photoUrl: officer.photoUrl,
          education: officer.education || [],
          experience: officer.experience || '',
          showOnLanding: officer.showOnLanding !== false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan profil petugas.');
      if (data.officer) {
        setRegisteredOfficers((prev) =>
          prev.map((item, i) => (i === idx ? data.officer : item))
        );
      }
      showToast(data.message || 'Profil petugas berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan profil petugas.', 'error');
    } finally {
      setSavingOfficerId('');
    }
  }

  const updateField = (key, val) => {
    setContent((prev) => ({ ...prev, [key]: val }));
  };

  async function uploadLandingImage(file, folder, targetKey, onUrl) {
    if (!file) return;
    setUploadingTarget(targetKey);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/settings/landing/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah gambar.');
      onUrl(data.url);
      showToast('Gambar berhasil diunggah. Klik Simpan Perubahan untuk mempublikasikan.', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mengunggah gambar.', 'error');
    } finally {
      setUploadingTarget('');
    }
  }

  // Mission handlers
  const updateMission = (idx, val) => {
    setContent((prev) => {
      const next = [...(prev.missionItems || [])];
      next[idx] = val;
      return { ...prev, missionItems: next };
    });
  };
  const addMission = () => {
    setContent((prev) => ({ ...prev, missionItems: [...(prev.missionItems || []), ''] }));
  };
  const removeMission = (idx) => {
    setContent((prev) => ({
      ...prev,
      missionItems: (prev.missionItems || []).filter((_, i) => i !== idx),
    }));
  };

  // Activity handlers
  const updateActivity = (idx, key, val) => {
    setContent((prev) => ({
      ...prev,
      activities: (prev.activities || []).map((item, i) =>
        i === idx ? { ...item, [key]: val } : item
      ),
    }));
  };
  const addActivity = () => {
    const today = new Date().toISOString().slice(0, 10);
    setContent((prev) => ({
      ...prev,
      activities: [
        {
          id: `act-${Date.now()}`,
          title: '',
          date: today,
          category: 'Kegiatan LKBH',
          summary: '',
          imageUrl: '',
        },
        ...(prev.activities || []),
      ],
    }));
  };
  const removeActivity = (idx) => {
    setContent((prev) => ({
      ...prev,
      activities: (prev.activities || []).filter((_, i) => i !== idx),
    }));
  };

  // Officer handlers
  const updateOfficer = (idx, key, val) => {
    setContent((prev) => ({
      ...prev,
      officers: (prev.officers || []).map((item, i) =>
        i === idx ? { ...item, [key]: val } : item
      ),
    }));
  };
  const addOfficer = () => {
    setContent((prev) => ({
      ...prev,
      officers: [
        ...(prev.officers || []),
        {
          id: `off-${Date.now()}`,
          name: '',
          role: 'Petugas Penanganan',
          division: '',
          photoUrl: '',
          education: [{ level: '', institution: '', period: '' }],
          experience: '',
        },
      ],
    }));
  };
  const removeOfficer = (idx) => {
    setContent((prev) => ({
      ...prev,
      officers: (prev.officers || []).filter((_, i) => i !== idx),
    }));
  };
  const updateOfficerEdu = (offIdx, eduIdx, key, val) => {
    setContent((prev) => ({
      ...prev,
      officers: (prev.officers || []).map((off, i) => {
        if (i !== offIdx) return off;
        const nextEdu = (off.education || []).map((ed, j) =>
          j === eduIdx ? { ...ed, [key]: val } : ed
        );
        return { ...off, education: nextEdu };
      }),
    }));
  };
  const addOfficerEdu = (offIdx) => {
    setContent((prev) => ({
      ...prev,
      officers: (prev.officers || []).map((off, i) =>
        i === offIdx
          ? {
              ...off,
              education: [...(off.education || []), { level: '', institution: '', period: '' }],
            }
          : off
      ),
    }));
  };
  const removeOfficerEdu = (offIdx, eduIdx) => {
    setContent((prev) => ({
      ...prev,
      officers: (prev.officers || []).map((off, i) =>
        i === offIdx
          ? {
              ...off,
              education: (off.education || []).filter((_, j) => j !== eduIdx),
            }
          : off
      ),
    }));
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
      setContent(mergeLandingContent(data.content));
      showToast(data.message || 'Konten Landing Page berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err.message || 'Terjadi kesalahan saat menyimpan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setContent(mergeLandingContent(DEFAULT_LANDING_CONTENT));
    showToast('Form dikembalikan ke konten bawaan. Klik Simpan Perubahan untuk menerapkan.', 'info');
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 8,
    border: '1.5px solid #cbd5e1',
    fontSize: 'var(--fs-base)',
    boxSizing: 'border-box',
    background: '#fff',
    color: 'var(--txt-primary)',
  };

  const cardStyle = {
    background: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
    padding: 22,
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  };

  return (
    <div style={{ maxWidth: 1060, margin: '0 auto', padding: '24px 20px 80px' }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Super Admin', href: '/super-admin/dashboard' },
          { label: 'Kelola Konten Landing Page' },
        ]}
        backHref="/super-admin/dashboard"
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div>
          <span
            style={{
              fontSize: 'var(--fs-xs)',
              fontWeight: 700,
              color: 'var(--txt-success)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            Pengelolaan Halaman Utama LKBH STHM
          </span>
          <h1 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800, color: 'var(--txt-primary)', margin: '4px 0 6px' }}>
            Edit Konten Landing Page
          </h1>
          <p style={{ margin: 0, fontSize: 'var(--fs-base)', color: 'var(--txt-muted)' }}>
            Atur gambar background halaman utama, Visi &amp; Misi, Riwayat Kegiatan LKBH, Profil &amp; Riwayat Pendidikan Petugas, serta informasi kontak publik.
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
            padding: '10px 16px',
            borderRadius: 8,
            border: '1.5px solid #cbd5e1',
            background: '#fff',
            color: 'var(--txt-primary)',
            fontSize: 'var(--fs-sm)',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          <ExternalLink size={15} /> Lihat Landing Page
        </a>
      </div>

      {/* Section Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '10px 15px',
                borderRadius: 9,
                border: `1.5px solid ${active ? '#16a34a' : '#cbd5e1'}`,
                background: active ? '#f0fdf4' : '#fff',
                color: active ? '#166534' : '#334155',
                fontSize: 'var(--fs-sm)',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* TAB 1: HERO & BACKGROUND */}
        {activeTab === 'HERO' && (
          <div style={cardStyle}>
            <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 800, color: 'var(--txt-primary)' }}>
              1. Bagian Hero &amp; Gambar Background Halaman Utama
            </h2>

            <div
              style={{
                padding: 16,
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                <ImageIcon size={17} color="#16a34a" /> Gambar Background Beranda
              </div>

              {content.heroBackgroundUrl && (
                <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid #cbd5e1', maxHeight: 220, background: '#1e293b' }}>
                  <img
                    src={content.heroBackgroundUrl}
                    alt="Preview Background Hero"
                    style={{
                      width: '100%',
                      height: 220,
                      objectFit: 'cover',
                      objectPosition: content.heroBackgroundPosition || 'center top',
                      display: 'block',
                    }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '9px 14px',
                    borderRadius: 8,
                    background: '#16a34a',
                    color: 'var(--txt-on-dark)',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 700,
                    cursor: uploadingTarget === 'hero-bg' ? 'wait' : 'pointer',
                  }}
                >
                  <Upload size={15} />
                  {uploadingTarget === 'hero-bg' ? 'Mengunggah...' : 'Unggah Gambar Background Baru'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    disabled={uploadingTarget === 'hero-bg'}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      uploadLandingImage(f, 'hero', 'hero-bg', (url) =>
                        updateField('heroBackgroundUrl', url)
                      );
                    }}
                    style={{ display: 'none' }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => updateField('heroBackgroundUrl', DEFAULT_LANDING_CONTENT.heroBackgroundUrl)}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                    color: 'var(--txt-secondary)',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Gunakan Foto STHM Bawaan
                </button>

                {content.heroBackgroundUrl && (
                  <button
                    type="button"
                    onClick={() => updateField('heroBackgroundUrl', '')}
                    style={{
                      padding: '9px 14px',
                      borderRadius: 8,
                      border: '1px solid #fecaca',
                      background: '#fef2f2',
                      color: 'var(--txt-danger)',
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Hapus Gambar Background
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
                <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                  Tautan / Path Gambar Background
                  <input
                    type="text"
                    value={content.heroBackgroundUrl}
                    onChange={(e) => updateField('heroBackgroundUrl', e.target.value)}
                    placeholder="/img/PageBackground.jpg"
                    style={{ ...inputStyle, marginTop: 4 }}
                  />
                </label>

                <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                  Posisi Fokus Gambar Background
                  <select
                    value={content.heroBackgroundPosition || 'center top'}
                    onChange={(e) => updateField('heroBackgroundPosition', e.target.value)}
                    style={{ ...inputStyle, marginTop: 4, cursor: 'pointer' }}
                  >
                    <option value="center top">Atas — Fokus Patung &amp; Gedung (Bawaan)</option>
                    <option value="center 15%">Agak Atas</option>
                    <option value="center center">Tengah</option>
                    <option value="center 75%">Agak Bawah</option>
                    <option value="center bottom">Paling Bawah</option>
                  </select>
                </label>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Label Atas (Eyebrow)
                <input type="text" value={content.eyebrow} onChange={(e) => updateField('eyebrow', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Kata Sorotan
                <input type="text" value={content.heroHighlight} onChange={(e) => updateField('heroHighlight', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
            </div>

            <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
              Judul Utama Hero
              <input type="text" value={content.heroTitle} onChange={(e) => updateField('heroTitle', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
            </label>

            <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
              Deskripsi Hero
              <textarea rows={3} value={content.heroText} onChange={(e) => updateField('heroText', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Judul Catatan Kanan Hero
                <input type="text" value={content.heroNoteTitle} onChange={(e) => updateField('heroNoteTitle', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Subjudul Catatan Kanan Hero
                <input type="text" value={content.heroNoteSubtitle} onChange={(e) => updateField('heroNoteSubtitle', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
            </div>

            <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
              Banner Pengumuman (Opsional — kosongkan jika tidak menampilkan banner)
              <input
                type="text"
                placeholder="Contoh: Layanan konsultasi hukum buka Senin–Jumat pukul 08.00–16.00 WIB."
                value={content.announcement}
                onChange={(e) => updateField('announcement', e.target.value)}
                style={{ ...inputStyle, marginTop: 5 }}
              />
            </label>
          </div>
        )}

        {/* TAB 2: TENTANG & VISI MISI */}
        {activeTab === 'VISION' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={cardStyle}>
              <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 800, color: 'var(--txt-primary)' }}>
                Bagian Tentang Kami
              </h2>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Judul Tentang Kami
                <input type="text" value={content.aboutTitle} onChange={(e) => updateField('aboutTitle', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Deskripsi Tentang Kami
                <textarea rows={3} value={content.aboutText} onChange={(e) => updateField('aboutText', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
            </div>

            <div style={cardStyle}>
              <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 800, color: 'var(--txt-primary)' }}>
                Bagian Visi &amp; Misi LKBH STHM
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                  Label Atas Visi &amp; Misi
                  <input type="text" value={content.visionEyebrow} onChange={(e) => updateField('visionEyebrow', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                  Judul Bagian Visi &amp; Misi
                  <input type="text" value={content.visionTitle} onChange={(e) => updateField('visionTitle', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
                </label>
              </div>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Rumusan Visi LKBH STHM
                <textarea rows={3} value={content.visionText} onChange={(e) => updateField('visionText', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                  Daftar Poin Misi ({(content.missionItems || []).length})
                </span>
                <button
                  type="button"
                  onClick={addMission}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#16a34a',
                    color: 'var(--txt-on-dark)',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={15} /> Tambah Poin Misi
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(content.missionItems || []).map((mission, idx) => (
                  <div key={`misi-edit-${idx}`} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: '#f0fdf4',
                        border: '1px solid #86efac',
                        color: 'var(--txt-success)',
                        fontWeight: 800,
                        fontSize: 'var(--fs-sm)',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={mission}
                      onChange={(e) => updateMission(idx, e.target.value)}
                      placeholder={`Poin Misi ke-${idx + 1}`}
                      style={inputStyle}
                    />
                    <button
                      type="button"
                      onClick={() => removeMission(idx)}
                      title="Hapus poin misi"
                      style={{
                        padding: '9px 11px',
                        borderRadius: 8,
                        border: '1px solid #fecaca',
                        background: '#fef2f2',
                        color: 'var(--txt-danger)',
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: RIWAYAT KEGIATAN & INFO TERBARU */}
        {activeTab === 'ACTIVITIES' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 800, color: 'var(--txt-primary)' }}>
                  Riwayat Kegiatan &amp; Info Terbaru LKBH
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
                  Posting berita kegiatan, gelar kasus, penyuluhan hukum, atau informasi terbaru untuk tampil di halaman depan.
                </p>
              </div>
              <button
                type="button"
                onClick={addActivity}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '10px 16px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#16a34a',
                  color: 'var(--txt-on-dark)',
                  fontSize: 'var(--fs-sm)',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Plus size={16} /> Tambah Kegiatan / Info Baru
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Judul Bagian Kegiatan
                <input type="text" value={content.activitiesTitle} onChange={(e) => updateField('activitiesTitle', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Keterangan Bagian Kegiatan
                <input type="text" value={content.activitiesSubtitle} onChange={(e) => updateField('activitiesSubtitle', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 6 }}>
              {(content.activities || []).map((act, idx) => (
                <div
                  key={act.id || idx}
                  style={{
                    padding: 16,
                    borderRadius: 10,
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--txt-primary)' }}>
                      Kegiatan #{idx + 1}{act.title ? `: ${act.title}` : ''}
                    </strong>
                    <button
                      type="button"
                      onClick={() => removeActivity(idx)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '7px 12px',
                        borderRadius: 7,
                        border: '1px solid #fecaca',
                        background: '#fef2f2',
                        color: 'var(--txt-danger)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={14} /> Hapus
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
                    <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                      Judul Kegiatan / Info
                      <input
                        type="text"
                        value={act.title}
                        onChange={(e) => updateActivity(idx, 'title', e.target.value)}
                        placeholder="Judul kegiatan atau pengumuman"
                        style={{ ...inputStyle, marginTop: 4 }}
                      />
                    </label>
                    <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                      Kategori
                      <input
                        type="text"
                        value={act.category}
                        onChange={(e) => updateActivity(idx, 'category', e.target.value)}
                        placeholder="Contoh: Penyuluhan Hukum"
                        style={{ ...inputStyle, marginTop: 4 }}
                      />
                    </label>
                    <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                      Tanggal Kegiatan
                      <input
                        type="date"
                        value={act.date}
                        onChange={(e) => updateActivity(idx, 'date', e.target.value)}
                        style={{ ...inputStyle, marginTop: 4 }}
                      />
                    </label>
                  </div>

                  <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                    Ringkasan / Deskripsi Kegiatan
                    <textarea
                      rows={3}
                      value={act.summary}
                      onChange={(e) => updateActivity(idx, 'summary', e.target.value)}
                      placeholder="Tuliskan deskripsi singkat kegiatan atau informasi terbaru LKBH STHM..."
                      style={{ ...inputStyle, marginTop: 4 }}
                    />
                  </label>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    {act.imageUrl && (
                      <img
                        src={act.imageUrl}
                        alt={act.title || 'Foto kegiatan'}
                        style={{ width: 120, height: 74, objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1' }}
                      />
                    )}
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '8px 14px',
                        borderRadius: 7,
                        background: '#0f766e',
                        color: 'var(--txt-on-dark)',
                        fontSize: 'var(--fs-sm)',
                        fontWeight: 700,
                        cursor: uploadingTarget === `act-${idx}` ? 'wait' : 'pointer',
                      }}
                    >
                      <Upload size={14} />
                      {uploadingTarget === `act-${idx}` ? 'Mengunggah...' : 'Unggah Foto Kegiatan'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                        disabled={uploadingTarget === `act-${idx}`}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          uploadLandingImage(f, 'activities', `act-${idx}`, (url) =>
                            updateActivity(idx, 'imageUrl', url)
                          );
                        }}
                        style={{ display: 'none' }}
                      />
                    </label>
                    {act.imageUrl && (
                      <button
                        type="button"
                        onClick={() => updateActivity(idx, 'imageUrl', '')}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 7,
                          border: '1px solid #fecaca',
                          background: '#fff',
                          color: 'var(--txt-danger)',
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: PROFIL PETUGAS & RIWAYAT PENDIDIKAN / PENGALAMAN */}
        {activeTab === 'OFFICERS' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={cardStyle}>
              <div>
                <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 800, color: 'var(--txt-primary)' }}>
                  Pengaturan &amp; Profil Petugas Terdaftar (Akun Petugas)
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
                  Setiap petugas dapat mengedit foto, riwayat pendidikan, dan pengalamannya sendiri melalui menu <strong>Profil Petugas</strong> di akun masing-masing. Pengelola juga dapat langsung meninjau dan memperbarui profil petugas di bawah ini.
                </p>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 9,
                  background: content.useConsultantProfiles ? '#f0fdf4' : '#f8fafc',
                  border: `1.5px solid ${content.useConsultantProfiles ? '#86efac' : '#cbd5e1'}`,
                  fontSize: 'var(--fs-base)',
                  fontWeight: 700,
                  color: 'var(--txt-primary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={content.useConsultantProfiles !== false}
                  onChange={(e) => updateField('useConsultantProfiles', e.target.checked)}
                  style={{ width: 18, height: 18 }}
                />
                Gunakan profil petugas terdaftar yang terhubung dengan akun petugas saat ini
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                  Judul Bagian Petugas
                  <input type="text" value={content.officersTitle} onChange={(e) => updateField('officersTitle', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
                </label>
                <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                  Keterangan Bagian Petugas
                  <input type="text" value={content.officersSubtitle} onChange={(e) => updateField('officersSubtitle', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
                </label>
              </div>

              {registeredOfficers.length === 0 ? (
                <div style={{ padding: 16, borderRadius: 8, background: '#f8fafc', border: '1px dashed #cbd5e1', color: 'var(--txt-muted)', fontSize: 'var(--fs-sm)' }}>
                  Belum ada akun petugas aktif terdaftar di sistem.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {registeredOfficers.map((officer, idx) => {
                    const isSavingThis = savingOfficerId === officer.consultantProfileId;
                    return (
                      <div
                        key={officer.consultantProfileId || idx}
                        style={{
                          padding: 18,
                          borderRadius: 10,
                          background: '#f8fafc',
                          border: '1.5px solid #bae6fd',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 12,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                          <div>
                            <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--txt-primary)' }}>{officer.name}</strong>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-info)', fontWeight: 700 }}>
                              Akun Petugas Terdaftar · {officer.division}
                            </div>
                          </div>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={officer.showOnLanding !== false}
                              onChange={(e) => updateRegisteredOfficer(idx, 'showOnLanding', e.target.checked)}
                              style={{ width: 17, height: 17 }}
                            />
                            Tampilkan di Landing Page
                          </label>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                          {officer.photoUrl ? (
                            <img
                              src={officer.photoUrl}
                              alt={officer.name}
                              style={{ width: 72, height: 72, borderRadius: 12, objectFit: 'cover', border: '1.5px solid #cbd5e1' }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 72,
                                height: 72,
                                borderRadius: 12,
                                background: '#22352b',
                                color: 'var(--txt-gold-accent)',
                                display: 'grid',
                                placeItems: 'center',
                                fontSize: 'var(--fs-lg)',
                                fontWeight: 800,
                              }}
                            >
                              {(officer.name || 'PT').slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '8px 14px',
                              borderRadius: 7,
                              background: '#1d4ed8',
                              color: 'var(--txt-on-dark)',
                              fontSize: 'var(--fs-sm)',
                              fontWeight: 700,
                              cursor: uploadingTarget === `reg-off-${idx}` ? 'wait' : 'pointer',
                            }}
                          >
                            <Upload size={14} />
                            {uploadingTarget === `reg-off-${idx}` ? 'Mengunggah...' : 'Unggah / Ganti Foto'}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                              disabled={uploadingTarget === `reg-off-${idx}`}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                uploadLandingImage(f, 'officers', `reg-off-${idx}`, (url) =>
                                  updateRegisteredOfficer(idx, 'photoUrl', url)
                                );
                              }}
                              style={{ display: 'none' }}
                            />
                          </label>
                          {officer.photoUrl && (
                            <button
                              type="button"
                              onClick={() => updateRegisteredOfficer(idx, 'photoUrl', '')}
                              style={{
                                padding: '8px 12px',
                                borderRadius: 7,
                                border: '1px solid #fecaca',
                                background: '#fff',
                                color: 'var(--txt-danger)',
                                fontSize: 'var(--fs-xs)',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              Hapus Foto
                            </button>
                          )}
                        </div>

                        <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                          Jabatan / Peran yang Ditampilkan
                          <input
                            type="text"
                            value={officer.role}
                            onChange={(e) => updateRegisteredOfficer(idx, 'role', e.target.value)}
                            placeholder="Contoh: Petugas Litigasi"
                            style={{ ...inputStyle, marginTop: 4 }}
                          />
                        </label>

                        <div style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: 8, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                              <GraduationCap size={16} color="#16a34a" /> Riwayat Pendidikan (Dari Sebelumnya hingga Saat Ini)
                            </span>
                            <button
                              type="button"
                              onClick={() => addRegisteredOfficerEdu(idx)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                padding: '6px 11px',
                                borderRadius: 6,
                                border: '1px solid #86efac',
                                background: '#f0fdf4',
                                color: 'var(--txt-success)',
                                fontSize: 'var(--fs-xs)',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              <Plus size={14} /> Tambah Pendidikan
                            </button>
                          </div>

                          {(officer.education || []).map((ed, eduIdx) => (
                            <div
                              key={`reg-edu-${idx}-${eduIdx}`}
                              style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.5fr 0.9fr auto', gap: 8, alignItems: 'center' }}
                            >
                              <input
                                type="text"
                                value={ed.level}
                                onChange={(e) => updateRegisteredOfficerEdu(idx, eduIdx, 'level', e.target.value)}
                                placeholder="Jenjang (misal: S1 Ilmu Hukum)"
                                style={inputStyle}
                              />
                              <input
                                type="text"
                                value={ed.institution}
                                onChange={(e) => updateRegisteredOfficerEdu(idx, eduIdx, 'institution', e.target.value)}
                                placeholder="Institusi / Perguruan Tinggi"
                                style={inputStyle}
                              />
                              <input
                                type="text"
                                value={ed.period}
                                onChange={(e) => updateRegisteredOfficerEdu(idx, eduIdx, 'period', e.target.value)}
                                placeholder="Tahun (misal: 2018–2022)"
                                style={inputStyle}
                              />
                              <button
                                type="button"
                                onClick={() => removeRegisteredOfficerEdu(idx, eduIdx)}
                                title="Hapus riwayat pendidikan"
                                style={{
                                  padding: '9px 10px',
                                  borderRadius: 7,
                                  border: '1px solid #fecaca',
                                  background: '#fef2f2',
                                  color: 'var(--txt-danger)',
                                  cursor: 'pointer',
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>

                        <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                          Keterangan Pengalaman &amp; Kompetensi
                          <textarea
                            rows={3}
                            value={officer.experience}
                            onChange={(e) => updateRegisteredOfficer(idx, 'experience', e.target.value)}
                            placeholder="Tuliskan pengalaman penanganan perkara, sertifikasi, dan peran saat ini..."
                            style={{ ...inputStyle, marginTop: 4 }}
                          />
                        </label>

                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            disabled={isSavingThis}
                            onClick={() => saveRegisteredOfficer(officer, idx)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '9px 16px',
                              borderRadius: 8,
                              border: 'none',
                              background: '#0369a1',
                              color: 'var(--txt-on-dark)',
                              fontSize: 'var(--fs-sm)',
                              fontWeight: 700,
                              cursor: isSavingThis ? 'wait' : 'pointer',
                            }}
                          >
                            <Save size={14} /> {isSavingThis ? 'Menyimpan...' : `Simpan Profil ${officer.name}`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 800, color: 'var(--txt-primary)' }}>
                    Profil Tambahan Manual (Opsional)
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
                    Tambahkan profil pimpinan atau personel tambahan lain di luar akun petugas terdaftar jika diperlukan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addOfficer}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '10px 16px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#16a34a',
                    color: 'var(--txt-on-dark)',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={16} /> Tambah Profil Manual
                </button>
              </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 6 }}>
              {(content.officers || []).map((officer, idx) => (
                <div
                  key={officer.id || idx}
                  style={{
                    padding: 18,
                    borderRadius: 10,
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--txt-primary)' }}>
                      Petugas #{idx + 1}{officer.name ? `: ${officer.name}` : ''}
                    </strong>
                    <button
                      type="button"
                      onClick={() => removeOfficer(idx)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '7px 12px',
                        borderRadius: 7,
                        border: '1px solid #fecaca',
                        background: '#fef2f2',
                        color: 'var(--txt-danger)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={14} /> Hapus Petugas
                    </button>
                  </div>

                  {/* Foto Petugas */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    {officer.photoUrl ? (
                      <img
                        src={officer.photoUrl}
                        alt={officer.name || 'Foto Petugas'}
                        style={{ width: 72, height: 72, borderRadius: 12, objectFit: 'cover', border: '1.5px solid #cbd5e1' }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 72,
                          height: 72,
                          borderRadius: 12,
                          background: '#e2e8f0',
                          color: 'var(--txt-muted)',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 700,
                        }}
                      >
                        Foto
                      </div>
                    )}
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '8px 14px',
                        borderRadius: 7,
                        background: '#1d4ed8',
                        color: 'var(--txt-on-dark)',
                        fontSize: 'var(--fs-sm)',
                        fontWeight: 700,
                        cursor: uploadingTarget === `off-${idx}` ? 'wait' : 'pointer',
                      }}
                    >
                      <Upload size={14} />
                      {uploadingTarget === `off-${idx}` ? 'Mengunggah...' : 'Unggah Foto Petugas'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                        disabled={uploadingTarget === `off-${idx}`}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          uploadLandingImage(f, 'officers', `off-${idx}`, (url) =>
                            updateOfficer(idx, 'photoUrl', url)
                          );
                        }}
                        style={{ display: 'none' }}
                      />
                    </label>
                    {officer.photoUrl && (
                      <button
                        type="button"
                        onClick={() => updateOfficer(idx, 'photoUrl', '')}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 7,
                          border: '1px solid #fecaca',
                          background: '#fff',
                          color: 'var(--txt-danger)',
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
                    <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                      Nama Lengkap &amp; Gelar
                      <input
                        type="text"
                        value={officer.name}
                        onChange={(e) => updateOfficer(idx, 'name', e.target.value)}
                        placeholder="Nama lengkap petugas"
                        style={{ ...inputStyle, marginTop: 4 }}
                      />
                    </label>
                    <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                      Jabatan / Peran
                      <input
                        type="text"
                        value={officer.role}
                        onChange={(e) => updateOfficer(idx, 'role', e.target.value)}
                        placeholder="Contoh: Petugas Litigasi"
                        style={{ ...inputStyle, marginTop: 4 }}
                      />
                    </label>
                    <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                      Divisi / Unit
                      <input
                        type="text"
                        value={officer.division}
                        onChange={(e) => updateOfficer(idx, 'division', e.target.value)}
                        placeholder="Contoh: Divisi Litigasi"
                        style={{ ...inputStyle, marginTop: 4 }}
                      />
                    </label>
                  </div>

                  {/* Riwayat Pendidikan */}
                  <div style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: 8, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                        <GraduationCap size={16} color="#16a34a" /> Riwayat Pendidikan (Dari Sebelumnya hingga Saat Ini)
                      </span>
                      <button
                        type="button"
                        onClick={() => addOfficerEdu(idx)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '6px 11px',
                          borderRadius: 6,
                          border: '1px solid #86efac',
                          background: '#f0fdf4',
                          color: 'var(--txt-success)',
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Plus size={14} /> Tambah Pendidikan
                      </button>
                    </div>

                    {(officer.education || []).map((ed, eduIdx) => (
                      <div
                        key={`edu-${idx}-${eduIdx}`}
                        style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.5fr 0.9fr auto', gap: 8, alignItems: 'center' }}
                      >
                        <input
                          type="text"
                          value={ed.level}
                          onChange={(e) => updateOfficerEdu(idx, eduIdx, 'level', e.target.value)}
                          placeholder="Jenjang (misal: S1 Ilmu Hukum)"
                          style={inputStyle}
                        />
                        <input
                          type="text"
                          value={ed.institution}
                          onChange={(e) => updateOfficerEdu(idx, eduIdx, 'institution', e.target.value)}
                          placeholder="Institusi / Perguruan Tinggi"
                          style={inputStyle}
                        />
                        <input
                          type="text"
                          value={ed.period}
                          onChange={(e) => updateOfficerEdu(idx, eduIdx, 'period', e.target.value)}
                          placeholder="Tahun (misal: 2018–2022)"
                          style={inputStyle}
                        />
                        <button
                          type="button"
                          onClick={() => removeOfficerEdu(idx, eduIdx)}
                          title="Hapus riwayat pendidikan"
                          style={{
                            padding: '9px 10px',
                            borderRadius: 7,
                            border: '1px solid #fecaca',
                            background: '#fef2f2',
                            color: 'var(--txt-danger)',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                    Keterangan Pengalaman &amp; Kompetensi
                    <textarea
                      rows={3}
                      value={officer.experience}
                      onChange={(e) => updateOfficer(idx, 'experience', e.target.value)}
                      placeholder="Tuliskan pengalaman penanganan perkara, sertifikasi, dan peran saat ini..."
                      style={{ ...inputStyle, marginTop: 4 }}
                    />
                  </label>
                </div>
              ))}
            </div>
            </div>
          </div>
        )}

        {/* TAB 5: KONTAK */}
        {activeTab === 'CONTACT' && (
          <div style={cardStyle}>
            <h2 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 800, color: 'var(--txt-primary)' }}>
              Informasi Kontak &amp; Jam Layanan
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Alamat Kantor
                <input type="text" value={content.contactAddress} onChange={(e) => updateField('contactAddress', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Jam Operasional
                <input type="text" value={content.contactHours} onChange={(e) => updateField('contactHours', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Email Resmi
                <input type="email" value={content.contactEmail} onChange={(e) => updateField('contactEmail', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
              <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-secondary)' }}>
                Telepon / Hotline
                <input type="text" value={content.contactPhone} onChange={(e) => updateField('contactPhone', e.target.value)} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleReset}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '11px 18px',
              borderRadius: 8,
              border: '1.5px solid #cbd5e1',
              background: '#fff',
              color: 'var(--txt-muted)',
              fontSize: 'var(--fs-base)',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={16} /> Reset Bawaan
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '11px 22px',
              borderRadius: 8,
              border: 'none',
              background: '#16a34a',
              color: 'var(--txt-on-dark)',
              fontSize: 'var(--fs-base)',
              fontWeight: 700,
              cursor: saving ? 'wait' : 'pointer',
            }}
          >
            <Save size={16} /> {saving ? 'Menyimpan...' : 'Simpan Perubahan Landing Page'}
          </button>
        </div>
      </form>
    </div>
  );
}
