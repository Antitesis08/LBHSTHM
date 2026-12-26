'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ALL_ROLES, CONSULTANT_DIVISIONS, CONSULTANT_DIVISION_LABELS, ROLE_LABELS, isAdvocateRole } from '../../../../lib/roles';
import {
  filterSafeTextInput,
  filterSafePhoneInput,
  filterSafeEmailInput,
  validateSafeText,
  validateSafePhone,
  validateSafeEmail,
  showValidationAlert,
} from '../../../../lib/inputSanitizer';

const specializationOptions = [
  'KONSULTASI_HUKUM',
  'PENDAMPINGAN_HUKUM',
  'LEGAL_OPINION',
  'MEDIASI',
  'PENDAFTARAN_HKI',
  'PRO_BONO',
];

export default function AdminUserCreatePage() {
  const router = useRouter();
  
  const [role, setRole] = useState('CUSTOMER');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  
  // Consultant Specifics
  const [division, setDivision] = useState('LITIGASI');
  const [type, setType] = useState('PENGACARA_PUBLIK');
  const [bio, setBio] = useState('');
  const [specialization, setSpecialization] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const toggleSpecialization = (value) => {
    setSpecialization((prev) => prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    const nameErr = validateSafeText(name, { label: 'Nama lengkap', minLength: 3 });
    const emailErr = validateSafeEmail(email, { label: 'Alamat email' });
    const phoneErr = validateSafePhone(phone, { label: 'Nomor telepon', minLength: 8, required: false });
    const bioErr = isAdvocateRole(role)
      ? validateSafeText(bio, { label: 'Bio petugas', minLength: 10, required: false })
      : null;
    if (nameErr || emailErr || phoneErr || bioErr) {
      const m = nameErr || emailErr || phoneErr || bioErr;
      showValidationAlert(m);
      setMessage({ type: 'error', text: m });
      return;
    }
    if (password.length < 8) {
      const m = 'Password masih kurang dari syarat minimal 8 karakter.';
      showValidationAlert(m);
      setMessage({ type: 'error', text: m });
      return;
    }

    setLoading(true);

    try {
      const payload = { role, name, email, password, phone: phone || undefined };
      if (isAdvocateRole(role)) {
        payload.consultantData = {
          type,
          division,
          bio: bio || undefined,
          specialization
        };
      }

      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Gagal membuat user.');
      
      setMessage({ type: 'success', text: `User ${name} berhasil ditambahkan.` });
      setTimeout(() => router.push('/admin/users'), 1500);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: 24 }}>
      <h1 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, marginBottom: 8 }}>Tambah User Baru</h1>
      <p style={{ color: 'var(--txt-muted)', marginBottom: 24 }}>Tambahkan pengguna baru LKBH STHM dengan menetapkan jabatan secara spesifik.</p>

      {message.text && (
        <div style={{ padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 'var(--fs-base)', background: message.type === 'error' ? '#fee2e2' : '#dcfce7', color: message.type === 'error' ? '#991b1b' : '#166534' }}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate style={{ background: '#fff', borderRadius: 16, padding: 24, border: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
          Jabatan / Peran
          <select value={role} onChange={e => setRole(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #d1d5db' }}>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
          Nama Lengkap
          <input value={name} onChange={e => setName(filterSafeTextInput(e.target.value, (m) => setMessage({ type: 'error', text: m })))} required style={{ padding: 10, borderRadius: 8, border: '1px solid #d1d5db' }} />
        </label>
        
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
          Alamat Email
          <input type="email" value={email} onChange={e => setEmail(filterSafeEmailInput(e.target.value, (m) => setMessage({ type: 'error', text: m })))} required style={{ padding: 10, borderRadius: 8, border: '1px solid #d1d5db' }} />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
          Password Awal
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} style={{ padding: 10, borderRadius: 8, border: '1px solid #d1d5db' }} />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
          Nomor Telepon (opsional)
          <input value={phone} onChange={e => setPhone(filterSafePhoneInput(e.target.value, (m) => setMessage({ type: 'error', text: m })))} style={{ padding: 10, borderRadius: 8, border: '1px solid #d1d5db' }} />
        </label>

        {isAdvocateRole(role) && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ fontSize: 'var(--fs-md)', fontWeight: 600 }}>Profil Petugas</h2>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
              Kategori Divisi Petugas
              <select value={division} onChange={e => setDivision(e.target.value)} required style={{ padding: 10, borderRadius: 8, border: '1px solid #d1d5db' }}>
                {CONSULTANT_DIVISIONS.map((div) => (
                  <option key={div} value={div}>{CONSULTANT_DIVISION_LABELS[div]}</option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
              Tipe Petugas
              <select value={type} onChange={e => setType(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #d1d5db' }}>
                <option value="PENGACARA_PUBLIK">Pengacara Publik</option>
                <option value="ADVOKAT">Petugas</option>
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
              Spesialisasi
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                {specializationOptions.map((item) => (
                  <button key={item} type="button" onClick={() => toggleSpecialization(item)} style={{ border: specialization.includes(item) ? '1px solid var(--primary, #3b4a2e)' : '1px solid #d1d5db', background: specialization.includes(item) ? 'var(--primary, #3b4a2e)' : '#fff', color: specialization.includes(item) ? '#fff' : '#374151', borderRadius: 999, padding: '6px 12px', fontSize: 'var(--fs-xs)', cursor: 'pointer' }}>
                    {item.replaceAll('_', ' ')}
                  </button>
                ))}
              </div>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
              Bio
              <textarea value={bio} onChange={e => setBio(filterSafeTextInput(e.target.value, (m) => setMessage({ type: 'error', text: m })))} rows={4} style={{ padding: 10, borderRadius: 8, border: '1px solid #d1d5db' }} />
            </label>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 16 }}>
          <button type="button" onClick={() => router.back()} style={{ padding: '10px 16px', background: '#f3f4f6', border: 'none', borderRadius: 8, fontWeight: 500, cursor: 'pointer' }}>Batal</button>
          <button type="submit" disabled={loading} style={{ padding: '10px 16px', background: 'var(--primary, #3b4a2e)', color: 'var(--txt-on-dark)', border: 'none', borderRadius: 8, fontWeight: 500, cursor: loading ? 'wait' : 'pointer' }}>
            {loading ? 'Menyimpan...' : 'Simpan User Baru'}
          </button>
        </div>
      </form>
    </div>
  );
}
