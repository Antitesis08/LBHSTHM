'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Pencil, Trash2, X, AlertTriangle, UserX } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ALL_ROLES, CONSULTANT_DIVISIONS, CONSULTANT_DIVISION_LABELS, ROLE_LABELS, isAdvocateRole } from '../../lib/roles';
import {
  filterSafeTextInput,
  filterSafePhoneInput,
  filterSafeEmailInput,
  validateSafeText,
  validateSafePhone,
  validateSafeEmail,
  showValidationAlert,
} from '../../lib/inputSanitizer';

const modalInputStyle = {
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

const modalBackdropStyle = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(15, 42, 36, 0.56)',
  backdropFilter: 'blur(2px)',
  zIndex: 1250,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
};

export default function UserActions({ user }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [editRole, setEditRole] = useState(user.role);
  const [deleteModal, setDeleteModal] = useState(false);
  const [googleEmailWarningModal, setGoogleEmailWarningModal] = useState(false);
  const [pendingGoogleUpdatePayload, setPendingGoogleUpdatePayload] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!editModal && !deleteModal && !googleEmailWarningModal) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        setGoogleEmailWarningModal(false);
        setEditModal(false);
        setDeleteModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editModal, deleteModal, googleEmailWarningModal, loading]);

  const isSoftDelete = user._count.casesAsClient > 0 || (user.consultantProfile?._count?.casesAssigned > 0);

  async function handleEdit(e) {
    e.preventDefault();
    setError('');

    const formData = new FormData(e.currentTarget);
    const selectedRole = formData.get('role') || user.role;
    const rawName = (formData.get('name') || '').toString();
    const rawEmail = (formData.get('email') || '').toString();
    const rawPhone = (formData.get('phone') || '').toString();
    const rawNewPass = (formData.get('newPassword') || '').toString();
    const rawBio = (formData.get('bio') || '').toString();

    const nameErr = validateSafeText(rawName, { label: 'Nama lengkap', minLength: 3 });
    const emailErr = validateSafeEmail(rawEmail, { label: 'Email' });
    const phoneErr = validateSafePhone(rawPhone, { label: 'Nomor telepon', minLength: 8, required: false });
    const bioErr = isAdvocateRole(selectedRole)
      ? validateSafeText(rawBio, { label: 'Bio petugas', minLength: 10, required: false })
      : null;
    if (nameErr || emailErr || phoneErr || bioErr) {
      const m = nameErr || emailErr || phoneErr || bioErr;
      showValidationAlert(m);
      setError(m);
      return;
    }
    if (rawNewPass && rawNewPass.length < 8) {
      const m = 'Password baru masih kurang dari syarat minimal 8 karakter.';
      showValidationAlert(m);
      setError(m);
      return;
    }

    setLoading(true);
    const payload = {
      name: rawName.trim(),
      email: rawEmail.trim(),
      phone: rawPhone.trim() || undefined,
      role: selectedRole,
      newPassword: rawNewPass || undefined,
    };

    if (isAdvocateRole(selectedRole)) {
      const division = formData.get('division');
      if (division) payload.division = division;
      payload.bio = formData.get('bio') || undefined;
      const specs = formData.get('specialization');
      if (specs) payload.specialization = specs.split(',').map((s) => s.trim()).filter(Boolean);
      payload.isAvailable = formData.get('isAvailable') === 'true';
    }

    if (user.provider === 'GOOGLE' && payload.email !== user.email) {
      setPendingGoogleUpdatePayload(payload);
      setGoogleEmailWarningModal(true);
      setLoading(false);
      return;
    }

    await executeUpdate(payload);
  }

  async function executeUpdate(payload) {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan');

      setEditModal(false);
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/users/${user.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus');

      setDeleteModal(false);
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
      <button
        type="button"
        onClick={() => {
          setError('');
          setEditRole(user.role);
          setEditModal(true);
        }}
        className="ui-download-btn"
      >
        <Pencil size={13} /> Edit
      </button>

      <button
        type="button"
        onClick={() => {
          setError('');
          setDeleteModal(true);
        }}
        disabled={user.isActive === false}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '6px 11px',
          borderRadius: 7,
          border: `1px solid ${user.isActive === false ? '#DDD5C7' : 'var(--status-danger-border)'}`,
          background: user.isActive === false ? 'var(--bg-subtle)' : 'var(--status-danger-bg)',
          color: user.isActive === false ? 'var(--txt-muted)' : 'var(--txt-danger)',
          fontSize: 'var(--fs-xs)',
          fontWeight: 600,
          cursor: user.isActive === false ? 'not-allowed' : 'pointer',
          opacity: user.isActive === false ? 0.6 : 1,
        }}
      >
        {isSoftDelete ? <UserX size={13} /> : <Trash2 size={13} />}
        {isSoftDelete ? 'Nonaktifkan' : 'Hapus User'}
      </button>

      {/* Portaled Forest Cream Edit Modal */}
      {mounted && editModal && createPortal(
        <div
          className="ui-modal-backdrop"
          style={modalBackdropStyle}
          onMouseDown={() => !loading && setEditModal(false)}
        >
          <div
            className="ui-modal-card"
            style={{
              background: 'var(--bg-subtle)',
              border: '1.5px solid var(--border-strong)',
              borderRadius: 16,
              width: '100%',
              maxWidth: 540,
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              textAlign: 'left',
              boxShadow: '0 24px 60px rgba(15, 42, 36, 0.3)',
              fontFamily: "'Poppins', sans-serif",
            }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '16px 20px',
                background: 'var(--brand-primary)',
                borderBottom: '2px solid var(--brand-gold)',
                color: 'var(--txt-on-dark)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexShrink: 0,
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>
                  Edit User: {user.name}
                </h2>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 2 }}>
                  {user.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => !loading && setEditModal(false)}
                className="ui-case-drawer-close"
                aria-label="Tutup"
              >
                <X size={17} />
              </button>
            </div>

            <form
              onSubmit={handleEdit}
              noValidate
              style={{
                padding: 20,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              {error && (
                <div style={{ padding: '10px 14px', background: 'var(--status-danger-bg)', border: '1px solid var(--status-danger-border)', color: 'var(--txt-danger)', borderRadius: 9, fontSize: 'var(--fs-xs)', fontWeight: 600 }}>
                  {error}
                </div>
              )}

              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                Nama Lengkap
                <input name="name" defaultValue={user.name} onInput={(e) => { e.target.value = filterSafeTextInput(e.target.value, setError); }} required style={modalInputStyle} />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                Email Baru
                <input name="email" type="email" defaultValue={user.email} onInput={(e) => { e.target.value = filterSafeEmailInput(e.target.value, setError); }} required style={modalInputStyle} />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                Reset Password (opsional, biarkan kosong jika tidak diubah)
                <input name="newPassword" type="password" minLength={8} placeholder="Masukkan password baru (minimal 8 karakter)..." style={modalInputStyle} />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                Jabatan / Peran
                <select name="role" value={editRole} onChange={(e) => setEditRole(e.target.value)} style={modalInputStyle}>
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                Nomor Telepon
                <input name="phone" defaultValue={user.phone || ''} onInput={(e) => { e.target.value = filterSafePhoneInput(e.target.value, setError); }} style={modalInputStyle} />
              </label>

              {isAdvocateRole(editRole) && (
                <>
                  <div style={{ height: 1, background: '#E5DDD0', margin: '4px 0' }} />
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 'var(--fs-sm)', color: 'var(--txt-brand)' }}>
                    Profil Petugas / Advokat
                  </p>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Kategori Divisi Petugas
                    <select name="division" defaultValue={user.consultantProfile?.division || 'NON_LITIGASI'} style={modalInputStyle}>
                      {CONSULTANT_DIVISIONS.map((div) => (
                        <option key={div} value={div}>{CONSULTANT_DIVISION_LABELS[div]}</option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Spesialisasi (pisahkan dengan koma)
                    <input name="specialization" defaultValue={(user.consultantProfile?.specialization || []).join(', ')} style={modalInputStyle} />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Bio
                    <textarea name="bio" defaultValue={user.consultantProfile?.bio || ''} onInput={(e) => { e.target.value = filterSafeTextInput(e.target.value, setError); }} style={{ ...modalInputStyle, minHeight: 80 }} />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Status Ketersediaan
                    <select name="isAvailable" defaultValue={user.consultantProfile?.isAvailable ? 'true' : 'false'} style={modalInputStyle}>
                      <option value="true">Tersedia (Bisa ditugaskan kasus baru)</option>
                      <option value="false">Tidak Tersedia</option>
                    </select>
                  </label>
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                <button type="button" onClick={() => setEditModal(false)} className="btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={loading} className="btn-primary">
                  {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Portaled Delete Confirmation Modal */}
      {mounted && deleteModal && createPortal(
        <div
          className="ui-modal-backdrop"
          style={modalBackdropStyle}
          onMouseDown={() => !loading && setDeleteModal(false)}
        >
          <div
            className="ui-modal-card"
            style={{
              background: 'var(--bg-subtle)',
              border: '1.5px solid var(--border-strong)',
              borderRadius: 16,
              width: '100%',
              maxWidth: 440,
              overflow: 'hidden',
              textAlign: 'left',
              boxShadow: '0 24px 60px rgba(15, 42, 36, 0.3)',
              fontFamily: "'Poppins', sans-serif",
            }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '16px 20px', background: 'var(--status-danger-solid)', borderBottom: '2px solid var(--brand-gold)', color: 'var(--txt-on-dark)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AlertTriangle size={20} />
                <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>
                  Konfirmasi {isSoftDelete ? 'Penonaktifan' : 'Penghapusan'}
                </h2>
              </div>
              <button type="button" onClick={() => !loading && setDeleteModal(false)} className="ui-case-drawer-close" aria-label="Tutup">
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 20 }}>
              {error && (
                <div style={{ padding: '10px 14px', background: 'var(--status-danger-bg)', border: '1px solid var(--status-danger-border)', color: 'var(--txt-danger)', borderRadius: 9, marginBottom: 14, fontSize: 'var(--fs-xs)', fontWeight: 600 }}>
                  {error}
                </div>
              )}

              {isSoftDelete ? (
                <p style={{ color: 'var(--txt-secondary)', fontSize: 'var(--fs-sm)', margin: '0 0 20px', lineHeight: 1.6 }}>
                  Pengguna <strong>{user.name}</strong> memiliki data riwayat kasus di dalam sistem. Data pengguna ini <strong>tidak dapat dihapus secara permanen</strong> demi menjaga integritas data kasus.
                  <br /><br />
                  Tindakan ini akan <strong>menonaktifkan</strong> akun tersebut sehingga tidak dapat lagi login. Anda yakin?
                </p>
              ) : (
                <p style={{ color: 'var(--txt-secondary)', fontSize: 'var(--fs-sm)', margin: '0 0 20px', lineHeight: 1.6 }}>
                  Pengguna <strong>{user.name}</strong> belum memiliki kasus apa pun. Anda yakin ingin <strong>menghapus user</strong> ini beserta profilnya? Tindakan ini tidak dapat dibatalkan.
                </p>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setDeleteModal(false)} className="btn-secondary">
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={loading}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 10,
                    border: '1.5px solid var(--status-danger-solid)',
                    background: 'var(--status-danger-solid)',
                    color: 'var(--txt-on-dark)',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 600,
                    cursor: loading ? 'wait' : 'pointer',
                  }}
                >
                  {loading ? 'Memproses...' : isSoftDelete ? 'Ya, Nonaktifkan' : 'Ya, Hapus User'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Portaled Google Email Warning Modal */}
      {mounted && googleEmailWarningModal && createPortal(
        <div
          className="ui-modal-backdrop"
          style={{ ...modalBackdropStyle, zIndex: 1300 }}
          onMouseDown={() => !loading && setGoogleEmailWarningModal(false)}
        >
          <div
            className="ui-modal-card"
            style={{
              background: 'var(--bg-subtle)',
              border: '1.5px solid var(--border-strong)',
              borderRadius: 16,
              width: '100%',
              maxWidth: 460,
              overflow: 'hidden',
              textAlign: 'left',
              boxShadow: '0 24px 60px rgba(15, 42, 36, 0.3)',
              fontFamily: "'Poppins', sans-serif",
            }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '16px 20px', background: '#7A5312', borderBottom: '2px solid var(--brand-gold)', color: 'var(--txt-on-dark)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AlertTriangle size={20} />
                <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>
                  Peringatan Perubahan Email
                </h2>
              </div>
              <button type="button" onClick={() => !loading && setGoogleEmailWarningModal(false)} className="ui-case-drawer-close" aria-label="Tutup">
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 20 }}>
              <p style={{ color: 'var(--txt-secondary)', fontSize: 'var(--fs-sm)', margin: '0 0 20px', lineHeight: 1.6 }}>
                Mengubah email akun yang terhubung dengan Google dapat menyebabkan duplikat akun saat user tersebut login kembali menggunakan Google. Anda yakin ingin melanjutkan perubahan email ini?
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setGoogleEmailWarningModal(false)} className="btn-secondary">
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGoogleEmailWarningModal(false);
                    executeUpdate(pendingGoogleUpdatePayload);
                  }}
                  disabled={loading}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 10,
                    border: '1.5px solid #7A5312',
                    background: '#7A5312',
                    color: 'var(--txt-on-dark)',
                    fontSize: 'var(--fs-sm)',
                    fontWeight: 600,
                    cursor: loading ? 'wait' : 'pointer',
                  }}
                >
                  {loading ? 'Memproses...' : 'Ya, Ubah Email'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
