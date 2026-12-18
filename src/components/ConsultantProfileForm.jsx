'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GraduationCap, Plus, Trash2, Upload, UserCheck } from 'lucide-react';
import { parseEducationHistory } from '../../lib/landingContent';

const specializationOptions = [
  'KONSULTASI_HUKUM',
  'PENDAMPINGAN_HUKUM',
  'LEGAL_OPINION',
  'MEDIASI',
  'PENDAFTARAN_HKI',
  'PRO_BONO',
];

export default function ConsultantProfileForm({ profile }) {
  const router = useRouter();
  const defaultRoleLabel =
    profile?.division === 'LITIGASI' ? 'Petugas Litigasi' : 'Petugas Non-Litigasi';
  const assignedRoleLabel = (profile?.displayRole || '').trim() || defaultRoleLabel;

  const [bio, setBio] = useState(profile?.bio || '');
  const [experienceText, setExperienceText] = useState(profile?.experienceText || '');
  const [education, setEducation] = useState(() => {
    const parsed = parseEducationHistory(profile?.educationHistory);
    return parsed.length > 0 ? parsed : [{ level: '', institution: '', period: '' }];
  });
  const [showOnLanding, setShowOnLanding] = useState(profile?.showOnLanding !== false);
  const [specialization, setSpecialization] = useState(profile?.specialization || []);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(profile?.photoUrl || '');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!photoFile) return;
    const objUrl = URL.createObjectURL(photoFile);
    setPhotoPreviewUrl(objUrl);
    return () => URL.revokeObjectURL(objUrl);
  }, [photoFile]);

  const toggleSpecialization = (value) => {
    setSpecialization((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const updateEdu = (idx, key, val) => {
    setEducation((prev) => prev.map((row, i) => (i === idx ? { ...row, [key]: val } : row)));
  };

  const addEdu = () => {
    setEducation((prev) => [...prev, { level: '', institution: '', period: '' }]);
  };

  const removeEdu = (idx) => {
    setEducation((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setSaving(true);

    try {
      const formData = new FormData();
      formData.set('bio', bio);
      formData.set('experienceText', experienceText);
      formData.set('educationHistory', JSON.stringify(education));
      formData.set('showOnLanding', String(showOnLanding));
      formData.set('specialization', JSON.stringify(specialization));
      formData.set('removePhoto', String(removePhoto));
      if (photoFile) formData.set('photo', photoFile);

      const res = await fetch('/api/consultant/profile', {
        method: 'PATCH',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan profil.');
      setMessage(data.message || 'Profil berhasil diperbarui.');
      setPhotoFile(null);
      setRemovePhoto(false);
      if (data.profile?.photoUrl) {
        setPhotoPreviewUrl(data.profile.photoUrl);
      }
      router.refresh();
    } catch (error) {
      setMessage(error.message || 'Terjadi kesalahan.');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 9,
    border: '1.5px solid #cbd5e1',
    fontSize: 14,
    boxSizing: 'border-box',
    background: '#fff',
    color: '#0f172a',
  };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 24 }}>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6, color: '#0f172a' }}>
        Profil Petugas
      </h1>
      <p style={{ color: '#475569', marginBottom: 20, fontSize: 14.5, lineHeight: 1.6 }}>
        Kelola foto, riwayat pendidikan (dari pendidikan sebelumnya hingga saat ini), dan keterangan pengalaman Anda untuk ditampilkan pada halaman utama LKBH STHM dan pilihan klien.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        style={{
          background: '#fff',
          borderRadius: 14,
          padding: 24,
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {/* Foto Profil */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: 14, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
          {photoPreviewUrl && !removePhoto ? (
            <img
              src={photoPreviewUrl}
              alt={profile?.user?.name || 'Foto Petugas'}
              style={{ width: 84, height: 84, borderRadius: 14, objectFit: 'cover', border: '1.5px solid #cbd5e1' }}
            />
          ) : (
            <div
              style={{
                width: 84,
                height: 84,
                borderRadius: 14,
                background: '#22352b',
                color: '#e6c45c',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 22,
              }}
            >
              {(profile?.user?.name || 'PT').slice(0, 2).toUpperCase()}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
              {profile?.user?.name || 'Petugas LKBH STHM'}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  borderRadius: 8,
                  background: '#1d4ed8',
                  color: '#fff',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Upload size={15} /> Unggah Foto Profil
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  onChange={(event) => {
                    const f = event.target.files?.[0] || null;
                    if (f) {
                      setPhotoFile(f);
                      setRemovePhoto(false);
                    }
                  }}
                  style={{ display: 'none' }}
                />
              </label>
              {(photoPreviewUrl && !removePhoto) && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null);
                    setPhotoPreviewUrl('');
                    setRemovePhoto(true);
                  }}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1px solid #fecaca',
                    background: '#fef2f2',
                    color: '#dc2626',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Hapus Foto
                </button>
              )}
            </div>
          </div>
        </div>

        <div>
          <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 14, color: '#0f172a' }}>
            Jabatan / Peran
          </div>
          <input
            type="text"
            value={assignedRoleLabel}
            readOnly
            disabled
            style={{
              ...inputStyle,
              background: '#f1f5f9',
              color: '#334155',
              fontWeight: 700,
              cursor: 'not-allowed',
            }}
          />
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 5 }}>
            Jabatan / peran ditetapkan oleh TIM IT STHM dan tidak dapat diubah sendiri oleh petugas.
          </div>
        </div>

        {/* Riwayat Pendidikan */}
        <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 10, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 14.5, color: '#0f172a' }}>
              <GraduationCap size={17} color="#16a34a" /> Riwayat Pendidikan (Dari Sebelumnya hingga Saat Ini)
            </span>
            <button
              type="button"
              onClick={addEdu}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '7px 12px',
                borderRadius: 7,
                border: '1px solid #86efac',
                background: '#f0fdf4',
                color: '#166534',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={14} /> Tambah Riwayat Pendidikan
            </button>
          </div>

          {education.map((ed, idx) => (
            <div
              key={`my-edu-${idx}`}
              style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.5fr 0.9fr auto', gap: 8, alignItems: 'center' }}
            >
              <input
                type="text"
                value={ed.level}
                onChange={(e) => updateEdu(idx, 'level', e.target.value)}
                placeholder="Jenjang (misal: S1 Ilmu Hukum)"
                style={inputStyle}
              />
              <input
                type="text"
                value={ed.institution}
                onChange={(e) => updateEdu(idx, 'institution', e.target.value)}
                placeholder="Institusi / Perguruan Tinggi"
                style={inputStyle}
              />
              <input
                type="text"
                value={ed.period}
                onChange={(e) => updateEdu(idx, 'period', e.target.value)}
                placeholder="Tahun (misal: 2018-2022)"
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => removeEdu(idx)}
                title="Hapus baris pendidikan"
                style={{
                  padding: '10px 11px',
                  borderRadius: 8,
                  border: '1px solid #fecaca',
                  background: '#fef2f2',
                  color: '#dc2626',
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <label style={{ display: 'block' }}>
          <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 14, color: '#0f172a' }}>
            Keterangan Pengalaman &amp; Kompetensi
          </div>
          <textarea
            value={experienceText}
            onChange={(event) => setExperienceText(event.target.value)}
            rows={4}
            placeholder="Tuliskan pengalaman penanganan perkara, sertifikasi profesi, atau bidang keahlian hukum Anda saat ini..."
            style={inputStyle}
          />
        </label>

        <label style={{ display: 'block' }}>
          <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 14, color: '#0f172a' }}>
            Bio Singkat (Opsional)
          </div>
          <textarea
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            rows={3}
            placeholder="Biodata singkat untuk profil petugas..."
            style={inputStyle}
          />
        </label>

        <div>
          <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 14, color: '#0f172a' }}>
            Spesialisasi Layanan
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {specializationOptions.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => toggleSpecialization(item)}
                style={{
                  border: specialization.includes(item) ? '1.5px solid #16a34a' : '1.5px solid #cbd5e1',
                  background: specialization.includes(item) ? '#16a34a' : '#fff',
                  color: specialization.includes(item) ? '#fff' : '#334155',
                  borderRadius: 999,
                  padding: '8px 14px',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {item.replaceAll('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 9,
            background: showOnLanding ? '#f0fdf4' : '#f8fafc',
            border: `1.5px solid ${showOnLanding ? '#86efac' : '#cbd5e1'}`,
            fontSize: 14,
            fontWeight: 700,
            color: '#0f172a',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={showOnLanding}
            onChange={(e) => setShowOnLanding(e.target.checked)}
            style={{ width: 18, height: 18 }}
          />
          <UserCheck size={17} color="#16a34a" />
          Tampilkan profil saya di bagian Profil Petugas pada Halaman Depan (Landing Page)
        </label>

        {message && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              background: /berhasil/i.test(message) ? '#dcfce7' : '#fee2e2',
              border: `1px solid ${/berhasil/i.test(message) ? '#86efac' : '#f87171'}`,
              color: /berhasil/i.test(message) ? '#166534' : '#991b1b',
            }}
          >
            {message}
          </div>
        )}

        <div>
          <button
            type="submit"
            disabled={saving}
            style={{
              background: '#16a34a',
              color: '#fff',
              border: 'none',
              borderRadius: 9,
              padding: '12px 20px',
              fontSize: 14.5,
              fontWeight: 700,
              cursor: saving ? 'wait' : 'pointer',
            }}
          >
            {saving ? 'Menyimpan...' : 'Simpan Profil Petugas'}
          </button>
        </div>
      </form>
    </div>
  );
}
