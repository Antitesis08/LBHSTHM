'use client';

import { useState } from 'react';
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

export default function UserActions({ user }) {
  const router = useRouter();
  const [editModal, setEditModal] = useState(false);
  const [editRole, setEditRole] = useState(user.role);
  const [deleteModal, setDeleteModal] = useState(false);
  const [googleEmailWarningModal, setGoogleEmailWarningModal] = useState(false);
  const [pendingGoogleUpdatePayload, setPendingGoogleUpdatePayload] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isSoftDelete = user._count.casesAsClient > 0 || (user.consultantProfile?._count?.casesAssigned > 0);
  const isSelf = false; // We can check this if we passed the current user id, but server API will block it anyway. Actually, let's just pass currentUser. Wait, server blocks it.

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
      if (specs) payload.specialization = specs.split(',').map(s => s.trim()).filter(Boolean);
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
        body: JSON.stringify(payload)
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
    <div style={{ display: 'flex', gap: 8 }}>
      <button 
        onClick={() => { setEditRole(user.role); setEditModal(true); }} 
        style={{ padding: '6px 12px', borderRadius: 6, background: '#f3f4f6', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 500, color: 'var(--txt-secondary)' }}
      >
        <Pencil size={14} /> Edit
      </button>
      
      <button 
        onClick={() => setDeleteModal(true)}
        disabled={user.isActive === false} // Optional: disable delete if already soft-deleted? No, user requested soft-delete on related cases, meaning they might already be soft deleted. Let's disable if already soft deleted.
        style={{ padding: '6px 12px', borderRadius: 6, background: user.isActive === false ? '#f3f4f6' : '#fee2e2', border: 'none', cursor: user.isActive === false ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 500, color: user.isActive === false ? '#9ca3af' : '#991b1b' }}
      >
        {isSoftDelete ? <UserX size={14} /> : <Trash2 size={14} />} 
        {isSoftDelete ? 'Nonaktifkan' : 'Hapus User'}
      </button>

      {/* Edit Modal */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onMouseDown={() => setEditModal(false)}>
          <div style={{ background: '#fff', padding: 24, borderRadius: 12, width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto' }} onMouseDown={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600 }}>Edit User: {user.name}</h2>
              <button onClick={() => setEditModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} color="#657068" /></button>
            </div>
            
            {error && <div style={{ padding: 12, background: '#fee2e2', color: 'var(--txt-danger)', borderRadius: 8, marginBottom: 16, fontSize: 'var(--fs-base)' }}>{error}</div>}

            <form onSubmit={handleEdit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Nama Lengkap
                <input name="name" defaultValue={user.name} onInput={(e) => { e.target.value = filterSafeTextInput(e.target.value, setError); }} required style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db' }} />
              </label>
              
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Email Baru
                <input name="email" type="email" defaultValue={user.email} onInput={(e) => { e.target.value = filterSafeEmailInput(e.target.value, setError); }} required style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db' }} />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Reset Password (opsional, biarkan kosong jika tidak diubah)
                <input name="newPassword" type="password" minLength={8} placeholder="Masukkan password baru (minimal 8 karakter)..." style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db' }} />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Jabatan / Peran
                <select name="role" value={editRole} onChange={(e) => setEditRole(e.target.value)} style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db' }}>
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Nomor Telepon
                <input name="phone" defaultValue={user.phone || ''} onInput={(e) => { e.target.value = filterSafePhoneInput(e.target.value, setError); }} style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db' }} />
              </label>

              {isAdvocateRole(editRole) && (
                <>
                  <div style={{ height: 1, background: '#e5e7eb', margin: '8px 0' }} />
                  <p style={{ fontWeight: 600, fontSize: 'var(--fs-base)' }}>Profil Petugas</p>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                    Kategori Divisi Petugas
                    <select name="division" defaultValue={user.consultantProfile?.division || 'NON_LITIGASI'} style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db' }}>
                      {CONSULTANT_DIVISIONS.map((div) => (
                        <option key={div} value={div}>{CONSULTANT_DIVISION_LABELS[div]}</option>
                      ))}
                    </select>
                  </label>
                  
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                    Spesialisasi (pisahkan dengan koma)
                    <input name="specialization" defaultValue={(user.consultantProfile?.specialization || []).join(', ')} style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db' }} />
                  </label>
                  
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                    Bio
                    <textarea name="bio" defaultValue={user.consultantProfile?.bio || ''} onInput={(e) => { e.target.value = filterSafeTextInput(e.target.value, setError); }} style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db', minHeight: 80 }} />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                    Status Ketersediaan
                    <select name="isAvailable" defaultValue={user.consultantProfile?.isAvailable ? 'true' : 'false'} style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db' }}>
                      <option value="true">Tersedia (Bisa ditugaskan kasus baru)</option>
                      <option value="false">Tidak Tersedia</option>
                    </select>
                  </label>
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 16 }}>
                <button type="button" onClick={() => setEditModal(false)} style={{ padding: '10px 16px', background: '#f3f4f6', border: 'none', borderRadius: 8, fontWeight: 500, cursor: 'pointer' }}>Batal</button>
                <button type="submit" disabled={loading} style={{ padding: '10px 16px', background: 'var(--primary, #3b4a2e)', color: 'var(--txt-on-dark)', border: 'none', borderRadius: 8, fontWeight: 500, cursor: loading ? 'wait' : 'pointer' }}>
                  {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onMouseDown={() => setDeleteModal(false)}>
          <div style={{ background: '#fff', padding: 24, borderRadius: 12, width: '100%', maxWidth: 400 }} onMouseDown={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#fee2e2', color: 'var(--txt-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={24} />
              </div>
              <h2 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600 }}>Konfirmasi {isSoftDelete ? 'Penonaktifan' : 'Penghapusan'}</h2>
            </div>
            
            {error && <div style={{ padding: 12, background: '#fee2e2', color: 'var(--txt-danger)', borderRadius: 8, marginBottom: 16, fontSize: 'var(--fs-base)' }}>{error}</div>}

            {isSoftDelete ? (
              <p style={{ color: 'var(--txt-muted)', fontSize: 'var(--fs-base)', marginBottom: 24, lineHeight: 1.5 }}>
                Pengguna <strong>{user.name}</strong> memiliki data riwayat kasus di dalam sistem. Data pengguna ini <strong>tidak dapat dihapus secara permanen</strong> demi menjaga integritas data kasus.<br/><br/>
                Tindakan ini akan <strong>menonaktifkan</strong> akun tersebut, sehingga pengguna tidak dapat lagi login atau menggunakan aplikasi. Anda yakin?
              </p>
            ) : (
              <p style={{ color: 'var(--txt-muted)', fontSize: 'var(--fs-base)', marginBottom: 24, lineHeight: 1.5 }}>
                Pengguna <strong>{user.name}</strong> belum memiliki kasus apapun. Anda yakin ingin <strong>menghapus user</strong> ini beserta profilnya? Tindakan ini tidak dapat dibatalkan.
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button onClick={() => setDeleteModal(false)} style={{ padding: '10px 16px', background: '#f3f4f6', border: 'none', borderRadius: 8, fontWeight: 500, cursor: 'pointer' }}>Batal</button>
              <button onClick={handleDelete} disabled={loading} style={{ padding: '10px 16px', background: '#dc2626', color: 'var(--txt-on-dark)', border: 'none', borderRadius: 8, fontWeight: 500, cursor: loading ? 'wait' : 'pointer' }}>
                {loading ? 'Memproses...' : isSoftDelete ? 'Ya, Nonaktifkan' : 'Ya, Hapus User'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Email Warning Modal */}
      {googleEmailWarningModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onMouseDown={() => setGoogleEmailWarningModal(false)}>
          <div style={{ background: '#fff', padding: 24, borderRadius: 12, width: '100%', maxWidth: 450 }} onMouseDown={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#fef3c7', color: 'var(--txt-warning)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={24} />
              </div>
              <h2 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600 }}>Peringatan Perubahan Email</h2>
            </div>
            
            <p style={{ color: 'var(--txt-muted)', fontSize: 'var(--fs-base)', marginBottom: 24, lineHeight: 1.5 }}>
              Mengubah email akun yang terhubung dengan Google dapat menyebabkan duplikat akun saat user tersebut login kembali menggunakan Google. Anda yakin ingin melanjutkan perubahan email ini?
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button onClick={() => setGoogleEmailWarningModal(false)} style={{ padding: '10px 16px', background: '#f3f4f6', border: 'none', borderRadius: 8, fontWeight: 500, cursor: 'pointer' }}>Batal</button>
              <button 
                onClick={() => {
                  setGoogleEmailWarningModal(false);
                  executeUpdate(pendingGoogleUpdatePayload);
                }} 
                disabled={loading} 
                style={{ padding: '10px 16px', background: '#d97706', color: 'var(--txt-on-dark)', border: 'none', borderRadius: 8, fontWeight: 500, cursor: loading ? 'wait' : 'pointer' }}
              >
                {loading ? 'Memproses...' : 'Ya, Ubah Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
