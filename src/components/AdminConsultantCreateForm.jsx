'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CONSULTANT_DIVISIONS, CONSULTANT_DIVISION_LABELS } from '../../lib/roles';
import {
  filterSafeTextInput,
  filterSafeEmailInput,
  validateSafeText,
  validateSafeEmail,
  showValidationAlert,
} from '../../lib/inputSanitizer';

const specializationOptions = [
  'KONSULTASI_HUKUM',
  'PENDAMPINGAN_HUKUM',
  'LEGAL_OPINION',
  'MEDIASI',
  'PENDAFTARAN_HKI',
  'PRO_BONO',
];

export default function AdminConsultantCreateForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [division, setDivision] = useState('LITIGASI');
  const [type, setType] = useState('PENGACARA_PUBLIK');
  const [bio, setBio] = useState('');
  const [specialization, setSpecialization] = useState([]);
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const toggleSpecialization = (value) => {
    setSpecialization((prev) => prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');

    const nameErr = validateSafeText(name, { label: 'Nama petugas', minLength: 3 });
    const emailErr = validateSafeEmail(email, { label: 'Email petugas' });
    const bioErr = validateSafeText(bio, { label: 'Bio petugas', minLength: 10, required: false });
    if (nameErr || emailErr || bioErr) {
      const m = nameErr || emailErr || bioErr;
      showValidationAlert(m);
      setMessage(m);
      return;
    }

    setSaving(true);

    try {
      const formData = new FormData();
      formData.set('name', name);
      formData.set('email', email);
      formData.set('division', division);
      formData.set('type', type);
      formData.set('bio', bio);
      formData.set('specialization', JSON.stringify(specialization));
      if (photoFile) formData.set('photo', photoFile);

      const res = await fetch('/api/admin/consultants', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal menambahkan petugas.');
      setMessage(`Petugas berhasil dibuat. ${data.message || ''}`);
      router.push('/admin/konsultan');
    } catch (error) {
      setMessage(error.message || 'Terjadi kesalahan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 24 }}>
      <h1 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, marginBottom: 8 }}>Tambah Petugas Baru</h1>
      <p style={{ color: 'var(--txt-muted)', marginBottom: 20 }}>Buat akun petugas dan profil terkait dalam satu proses.</p>
      <form onSubmit={handleSubmit} noValidate style={{ background: 'var(--bg-card)', borderRadius: 16, padding: 20, border: '1px solid var(--border-subtle)' }}>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Nama</div>
          <input value={name} onChange={(event) => setName(filterSafeTextInput(event.target.value, setMessage))} required style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid var(--border-strong)' }} />
        </label>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Email</div>
          <input type="email" value={email} onChange={(event) => setEmail(filterSafeEmailInput(event.target.value, setMessage))} required style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid var(--border-strong)' }} />
        </label>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Kategori Divisi Petugas</div>
          <select value={division} onChange={(event) => setDivision(event.target.value)} required style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid var(--border-strong)' }}>
            {CONSULTANT_DIVISIONS.map((div) => (
              <option key={div} value={div}>{CONSULTANT_DIVISION_LABELS[div]}</option>
            ))}
          </select>
        </label>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Tipe</div>
          <select value={type} onChange={(event) => setType(event.target.value)} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid var(--border-strong)' }}>
            <option value="PENGACARA_PUBLIK">PENGACARA_PUBLIK</option>
            <option value="ADVOKAT">ADVOKAT</option>
          </select>
        </label>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Bio</div>
          <textarea value={bio} onChange={(event) => setBio(filterSafeTextInput(event.target.value, setMessage))} rows={5} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid var(--border-strong)' }} />
        </label>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Spesialisasi</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {specializationOptions.map((item) => (
              <button key={item} type="button" onClick={() => toggleSpecialization(item)} style={{ border: specialization.includes(item) ? '1px solid #3b4a2e' : '1px solid var(--border-strong)', background: specialization.includes(item) ? '#3b4a2e' : 'var(--bg-card)', color: specialization.includes(item) ? 'var(--txt-on-dark)' : '#374151', borderRadius: 999, padding: '8px 12px', cursor: 'pointer' }}>
                {item.replaceAll('_', ' ')}
              </button>
            ))}
          </div>
        </label>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Foto Profil</div>
          <input type="file" accept="image/*" onChange={(event) => setPhotoFile(event.target.files?.[0] || null)} />
        </label>
        {message && (
          <div style={{
            marginBottom: 12, padding: '10px 12px', borderRadius: 8, fontSize: 'var(--fs-sm)', fontWeight: 600,
            background: /berhasil/i.test(message) ? 'var(--status-success-bg)' : '#fee2e2',
            border: `1px solid ${/berhasil/i.test(message) ? 'var(--status-success-border)' : '#f87171'}`,
            color: /berhasil/i.test(message) ? 'var(--txt-success)' : 'var(--txt-danger)',
          }}>
            {message}
          </div>
        )}
        <button type="submit" disabled={saving} style={{ background: '#3b4a2e', color: 'var(--txt-on-dark)', border: 'none', borderRadius: 10, padding: '10px 16px', cursor: 'pointer' }}>
          {saving ? 'Menyimpan...' : 'Simpan Petugas'}
        </button>
      </form>
    </div>
  );
}
