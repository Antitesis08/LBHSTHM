'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GraduationCap, Plus, Trash2, Upload, UserCheck, Save } from 'lucide-react';
import { parseEducationHistory } from '../../lib/landingContent';

const specializationOptions = [
  'KONSULTASI_HUKUM',
  'PENDAMPINGAN_HUKUM',
  'LEGAL_OPINION',
  'MEDIASI',
  'PENDAFTARAN_HKI',
  'PRO_BONO',
];

export default function ConsultantProfileForm({ profile, embedded = false }) {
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
    padding: '9px 11px',
    borderRadius: 8,
    border: '1.5px solid var(--card-border)',
    fontSize: 'var(--fs-sm)',
    boxSizing: 'border-box',
    background: 'var(--bg-card)',
    color: 'var(--txt-primary)',
  };

  const formContent = (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="ui-card"
      style={{
        padding: 22,
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
      }}
    >
      {/* Foto Profil */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
          padding: 14,
          borderRadius: 10,
          background: 'var(--bg-subtle)',
          border: '1px solid var(--card-border)',
        }}
      >
        {photoPreviewUrl && !removePhoto ? (
          <img
            src={photoPreviewUrl}
            alt={profile?.user?.name || 'Foto Petugas'}
            style={{
              width: 78,
              height: 78,
              borderRadius: 12,
              objectFit: 'cover',
              border: '1.5px solid var(--card-border)',
            }}
          />
        ) : (
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: 12,
              background: 'var(--forest-deep)',
              color: 'var(--txt-on-dark)',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 700,
              fontSize: 'var(--fs-xl)',
            }}
          >
            {(profile?.user?.name || 'PT').slice(0, 2).toUpperCase()}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div>
            <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
              {profile?.user?.name || 'Petugas LKBH STHM'}
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>{assignedRoleLabel}</div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <label
              className="btn-primary"
              style={{ height: 34, padding: '0 12px', fontSize: 'var(--fs-xs)', borderRadius: 8 }}
            >
              <Upload size={14} /> Unggah Foto Profil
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
            {photoPreviewUrl && !removePhoto && (
              <button
                type="button"
                onClick={() => {
                  setPhotoFile(null);
                  setPhotoPreviewUrl('');
                  setRemovePhoto(true);
                }}
                style={{
                  height: 34,
                  padding: '0 12px',
                  borderRadius: 8,
                  border: '1px solid var(--status-danger-border)',
                  background: 'var(--status-danger-bg)',
                  color: 'var(--txt-danger)',
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 600,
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
        <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>
          Jabatan / Peran
        </div>
        <input
          type="text"
          value={assignedRoleLabel}
          readOnly
          disabled
          style={{
            ...inputStyle,
            background: '#F4EFE6',
            color: 'var(--txt-secondary)',
            fontWeight: 600,
            cursor: 'not-allowed',
          }}
        />
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 4 }}>
          Jabatan / peran ditetapkan oleh TIM IT STHM dan tidak dapat diubah sendiri oleh petugas.
        </div>
      </div>

      {/* Riwayat Pendidikan */}
      <div
        style={{
          background: 'var(--bg-subtle)',
          border: '1px solid var(--card-border)',
          borderRadius: 10,
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>
            <GraduationCap size={16} color="var(--forest-deep)" /> Riwayat Pendidikan
          </span>
          <button
            type="button"
            onClick={addEdu}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 11px',
              borderRadius: 7,
              border: '1px solid var(--status-success-border)',
              background: 'var(--status-success-bg)',
              color: 'var(--txt-success)',
              fontSize: 'var(--fs-xs)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Plus size={13} /> Tambah Baris
          </button>
        </div>

        {education.map((ed, idx) => (
          <div
            key={`my-edu-${idx}`}
            style={{
              display: 'grid',
              gridTemplateColumns: '1.1fr 1.5fr 0.9fr auto',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              value={ed.level}
              onChange={(e) => updateEdu(idx, 'level', e.target.value)}
              placeholder="Jenjang (S1 Hukum)"
              style={inputStyle}
            />
            <input
              type="text"
              value={ed.institution}
              onChange={(e) => updateEdu(idx, 'institution', e.target.value)}
              placeholder="Perguruan Tinggi"
              style={inputStyle}
            />
            <input
              type="text"
              value={ed.period}
              onChange={(e) => updateEdu(idx, 'period', e.target.value)}
              placeholder="Tahun (2018-2022)"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => removeEdu(idx)}
              title="Hapus baris pendidikan"
              style={{
                padding: '9px 10px',
                borderRadius: 8,
                border: '1px solid var(--status-danger-border)',
                background: 'var(--status-danger-bg)',
                color: 'var(--txt-danger)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      <label style={{ display: 'block' }}>
        <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>
          Keterangan Pengalaman &amp; Kompetensi
        </div>
        <textarea
          value={experienceText}
          onChange={(event) => setExperienceText(event.target.value)}
          rows={3}
          placeholder="Tuliskan pengalaman penanganan perkara, sertifikasi profesi, atau bidang keahlian hukum Anda saat ini..."
          style={{ ...inputStyle, lineHeight: 1.55 }}
        />
      </label>

      <label style={{ display: 'block' }}>
        <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>
          Bio Singkat (Opsional)
        </div>
        <textarea
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          rows={2}
          placeholder="Biodata singkat untuk profil petugas..."
          style={{ ...inputStyle, lineHeight: 1.55 }}
        />
      </label>

      <div>
        <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 'var(--fs-sm)', color: 'var(--txt-primary)' }}>
          Spesialisasi Layanan
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {specializationOptions.map((item) => {
            const active = specialization.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleSpecialization(item)}
                style={{
                  border: active ? '1.5px solid var(--forest-deep)' : '1.5px solid var(--card-border)',
                  background: active ? 'var(--forest-deep)' : 'var(--bg-card)',
                  color: active ? 'var(--cream-text)' : 'var(--ink-secondary)',
                  borderRadius: 8,
                  padding: '6px 12px',
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {item.replaceAll('_', ' ')}
              </button>
            );
          })}
        </div>
      </div>

      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '11px 14px',
          borderRadius: 9,
          background: showOnLanding ? 'var(--status-success-bg)' : 'var(--bg-subtle)',
          border: `1px solid ${showOnLanding ? 'var(--status-success-border)' : 'var(--card-border)'}`,
          fontSize: 'var(--fs-sm)',
          fontWeight: 600,
          color: showOnLanding ? 'var(--txt-success)' : 'var(--ink)',
          cursor: 'pointer',
        }}
      >
        <input
          type="checkbox"
          checked={showOnLanding}
          onChange={(e) => setShowOnLanding(e.target.checked)}
          style={{ width: 16, height: 16, accentColor: '#15803D', cursor: 'pointer' }}
        />
        <UserCheck size={16} color={showOnLanding ? '#15803D' : 'var(--muted)'} />
        Tampilkan profil saya di bagian Profil Petugas pada Halaman Depan
      </label>

      {message && (
        <div
          style={{
            padding: '11px 14px',
            borderRadius: 8,
            fontSize: 'var(--fs-sm)',
            fontWeight: 600,
            background: /berhasil/i.test(message) ? 'var(--status-success-bg)' : 'var(--status-danger-bg)',
            border: `1px solid ${/berhasil/i.test(message) ? 'var(--status-success-border)' : 'var(--status-danger-border)'}`,
            color: /berhasil/i.test(message) ? 'var(--txt-success)' : 'var(--txt-danger)',
          }}
        >
          {message}
        </div>
      )}

      <div>
        <button
          type="submit"
          disabled={saving}
          className="btn-primary"
          style={{ opacity: saving ? 0.65 : 1, cursor: saving ? 'wait' : 'pointer' }}
        >
          <Save size={15} />
          {saving ? 'Menyimpan...' : 'Simpan Profil Petugas'}
        </button>
      </div>
    </form>
  );

  if (embedded) return formContent;

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 24 }}>
      <h1 className="cust-page-title" style={{ marginBottom: 6 }}>
        Profil Petugas
      </h1>
      <p className="cust-page-sub" style={{ marginBottom: 20 }}>
        Kelola foto, riwayat pendidikan, dan keterangan pengalaman Anda untuk ditampilkan pada halaman utama LKBH STHM.
      </p>
      {formContent}
    </div>
  );
}
