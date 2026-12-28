'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, UserPlus } from 'lucide-react';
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

const fieldStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 9,
  border: '1.5px solid var(--border-strong)',
  background: 'var(--bg-card)',
  color: 'var(--txt-primary)',
  fontSize: 'var(--fs-sm)',
  fontWeight: 400,
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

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
    setSpecialization((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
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
          specialization,
        };
      }

      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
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
    <div className="cust-page" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Tambah User Baru</h1>
          <p className="cust-page-sub">
            Tambahkan akun pengguna baru LKBH STHM dan tetapkan jabatan RBAC secara spesifik.
          </p>
        </div>
        <Link href="/admin/users" className="btn-secondary">
          <ArrowLeft size={15} /> Kembali ke Manajemen User
        </Link>
      </div>

      {message.text && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 10,
            fontSize: 'var(--fs-sm)',
            fontWeight: 600,
            background: message.type === 'error' ? 'var(--status-danger-bg)' : 'var(--status-success-bg)',
            color: message.type === 'error' ? 'var(--txt-danger)' : 'var(--txt-success)',
            border: `1.5px solid ${message.type === 'error' ? 'var(--status-danger-border)' : 'var(--status-success-border)'}`,
          }}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 820 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
            Jabatan / Peran
            <select value={role} onChange={(e) => setRole(e.target.value)} style={fieldStyle}>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
            Nama Lengkap
            <input
              value={name}
              onChange={(e) => setName(filterSafeTextInput(e.target.value, (m) => setMessage({ type: 'error', text: m })))}
              required
              placeholder="Contoh: Mayor Chk Budi Santoso, S.H."
              style={fieldStyle}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
            Alamat Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(filterSafeEmailInput(e.target.value, (m) => setMessage({ type: 'error', text: m })))}
              required
              placeholder="nama@sthm.ac.id"
              style={fieldStyle}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
            Password Awal (min. 8 karakter)
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              placeholder="••••••••"
              style={fieldStyle}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
            Nomor Telepon (opsional)
            <input
              value={phone}
              onChange={(e) => setPhone(filterSafePhoneInput(e.target.value, (m) => setMessage({ type: 'error', text: m })))}
              placeholder="08xxxxxxxxxx"
              style={fieldStyle}
            />
          </label>
        </div>

        {isAdvocateRole(role) && (
          <div style={{ marginTop: 8, paddingTop: 18, borderTop: '1.5px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-primary)' }}>
              Profil Petugas / Advokat
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                Kategori Divisi Petugas
                <select value={division} onChange={(e) => setDivision(e.target.value)} required style={fieldStyle}>
                  {CONSULTANT_DIVISIONS.map((div) => (
                    <option key={div} value={div}>{CONSULTANT_DIVISION_LABELS[div]}</option>
                  ))}
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                Tipe Petugas
                <select value={type} onChange={(e) => setType(e.target.value)} style={fieldStyle}>
                  <option value="PENGACARA_PUBLIK">Pengacara Publik</option>
                  <option value="ADVOKAT">Petugas</option>
                </select>
              </label>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>Spesialisasi</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {specializationOptions.map((item) => {
                  const selected = specialization.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleSpecialization(item)}
                      style={{
                        border: `1.5px solid ${selected ? 'var(--brand-primary)' : 'var(--border-strong)'}`,
                        background: selected ? 'var(--brand-primary)' : 'var(--bg-card)',
                        color: selected ? 'var(--txt-on-dark)' : 'var(--txt-secondary)',
                        borderRadius: 999,
                        padding: '6px 13px',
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

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
              Bio Singkat
              <textarea
                value={bio}
                onChange={(e) => setBio(filterSafeTextInput(e.target.value, (m) => setMessage({ type: 'error', text: m })))}
                rows={4}
                placeholder="Ringkasan pengalaman atau bidang penanganan hukum..."
                style={fieldStyle}
              />
            </label>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
          <button type="button" onClick={() => router.back()} className="btn-secondary">
            Batal
          </button>
          <button type="submit" disabled={loading} className="btn-primary">
            <UserPlus size={15} /> {loading ? 'Menyimpan...' : 'Simpan User Baru'}
          </button>
        </div>
      </form>
    </div>
  );
}
