'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { validateSafeEmail, showValidationAlert } from '../../lib/inputSanitizer';

export default function AccountSecurityForm({ user }) {
  const router = useRouter();
  
  // Email Form State
  const [newEmail, setNewEmail] = useState(user.email || '');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [emailNewPassword, setEmailNewPassword] = useState('');
  const [emailConfirmPassword, setEmailConfirmPassword] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailMessage, setEmailMessage] = useState({ type: '', text: '' });

  // Password Form State
  const [passwordCurrent, setPasswordCurrent] = useState('');
  const [passwordNew, setPasswordNew] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' });

  const isGoogleNoPassword = user.provider === 'GOOGLE' && !user.hasManualPassword;

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setEmailMessage({ type: '', text: '' });

    const emailErr = validateSafeEmail(newEmail, { label: 'Email baru' });
    if (emailErr) {
      showValidationAlert(emailErr);
      setEmailMessage({ type: 'error', text: emailErr });
      return;
    }
    
    if (isGoogleNoPassword) {
      if (!emailNewPassword || !emailConfirmPassword) {
        const m = 'Password baru wajib diisi untuk keamanan akun Anda.';
        showValidationAlert(m);
        setEmailMessage({ type: 'error', text: m });
        return;
      }
      if (emailNewPassword !== emailConfirmPassword) {
        const m = 'Konfirmasi password tidak cocok.';
        showValidationAlert(m);
        setEmailMessage({ type: 'error', text: m });
        return;
      }
      if (emailNewPassword.length < 8) {
        const m = 'Password masih kurang dari syarat minimal 8 karakter.';
        showValidationAlert(m);
        setEmailMessage({ type: 'error', text: m });
        return;
      }
    } else {
      if (!emailCurrentPassword) {
        const m = 'Password saat ini wajib diisi untuk keamanan.';
        showValidationAlert(m);
        setEmailMessage({ type: 'error', text: m });
        return;
      }
    }

    setEmailLoading(true);
    try {
      const res = await fetch('/api/account/email', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newEmail,
          currentPassword: emailCurrentPassword || undefined,
          newPassword: emailNewPassword || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah email');
      
      setEmailMessage({ type: 'success', text: 'Email berhasil diubah.' });
      setEmailCurrentPassword('');
      setEmailNewPassword('');
      setEmailConfirmPassword('');
      router.refresh();
    } catch (err) {
      setEmailMessage({ type: 'error', text: err.message });
    } finally {
      setEmailLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMessage({ type: '', text: '' });

    if (!passwordCurrent || !passwordNew || !passwordConfirm) {
      const m = 'Semua field password wajib diisi.';
      showValidationAlert(m);
      setPasswordMessage({ type: 'error', text: m });
      return;
    }
    if (passwordNew !== passwordConfirm) {
      const m = 'Konfirmasi password baru tidak cocok.';
      showValidationAlert(m);
      setPasswordMessage({ type: 'error', text: m });
      return;
    }
    if (passwordNew.length < 8) {
      const m = 'Password baru masih kurang dari syarat minimal 8 karakter.';
      showValidationAlert(m);
      setPasswordMessage({ type: 'error', text: m });
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await fetch('/api/account/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordCurrent,
          newPassword: passwordNew
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah password');
      
      setPasswordMessage({ type: 'success', text: 'Password berhasil diubah.' });
      setPasswordCurrent('');
      setPasswordNew('');
      setPasswordConfirm('');
    } catch (err) {
      setPasswordMessage({ type: 'error', text: err.message });
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* UBAH EMAIL SECTION */}
      <div className="ui-card">
        <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, fontFamily: 'Poppins, sans-serif', color: 'var(--txt-primary)', margin: '0 0 14px' }}>
          Ubah Alamat Email
        </h3>
        
        {isGoogleNoPassword && (
          <div style={{ display: 'flex', gap: 12, padding: 16, background: '#fef3c7', color: 'var(--txt-warning)', borderRadius: 8, marginBottom: 16 }}>
            <AlertTriangle size={24} style={{ flexShrink: 0 }} />
            <p style={{ fontSize: 'var(--fs-base)', margin: 0, lineHeight: 1.5 }}>
              <strong>PERHATIAN:</strong> Akun Anda saat ini login via Google. Mengubah email akan <strong>memutus tautan dengan akun Google Anda</strong>. Anda perlu login manual dengan email baru dan password setelah ini. Oleh karena itu, Anda <strong>WAJIB mengatur password baru</strong> sekarang.
            </p>
          </div>
        )}

        {emailMessage.text && (
          <div style={{ padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 'var(--fs-base)', background: emailMessage.type === 'error' ? '#fee2e2' : 'var(--status-success-bg)', color: emailMessage.type === 'error' ? 'var(--txt-danger)' : 'var(--txt-success)' }}>
            {emailMessage.text}
          </div>
        )}

        <form onSubmit={handleEmailSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 500 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
            Email Baru
            <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} required style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-strong)' }} />
          </label>
          
          {!isGoogleNoPassword && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
              Password Saat Ini (untuk konfirmasi)
              <input type="password" value={emailCurrentPassword} onChange={e => setEmailCurrentPassword(e.target.value)} required style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-strong)' }} />
            </label>
          )}

          {isGoogleNoPassword && (
            <>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Password Baru
                <input type="password" value={emailNewPassword} onChange={e => setEmailNewPassword(e.target.value)} required style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-strong)' }} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Konfirmasi Password Baru
                <input type="password" value={emailConfirmPassword} onChange={e => setEmailConfirmPassword(e.target.value)} required style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-strong)' }} />
              </label>
            </>
          )}

          <button
            type="submit"
            disabled={emailLoading}
            className="cust-primary-cta"
            style={{ height: 40, padding: '0 18px', cursor: emailLoading ? 'wait' : 'pointer', alignSelf: 'flex-start' }}
          >
            {emailLoading ? 'Menyimpan...' : 'Simpan Email'}
          </button>
        </form>
      </div>

      {/* UBAH PASSWORD SECTION */}
      <div className="ui-card">
        <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, fontFamily: 'Poppins, sans-serif', color: 'var(--txt-primary)', margin: '0 0 14px' }}>
          Ubah Kata Sandi
        </h3>
        
        {isGoogleNoPassword ? (
          <p style={{ fontSize: 'var(--fs-base)', color: 'var(--txt-muted)', margin: 0 }}>Akun ini login via Google, tidak memiliki password terpisah.</p>
        ) : (
          <>
            {passwordMessage.text && (
              <div style={{ padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 'var(--fs-base)', background: passwordMessage.type === 'error' ? '#fee2e2' : 'var(--status-success-bg)', color: passwordMessage.type === 'error' ? 'var(--txt-danger)' : 'var(--txt-success)' }}>
                {passwordMessage.text}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 500 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Password Saat Ini
                <input type="password" value={passwordCurrent} onChange={e => setPasswordCurrent(e.target.value)} required style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-strong)' }} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Password Baru
                <input type="password" value={passwordNew} onChange={e => setPasswordNew(e.target.value)} required minLength={8} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-strong)' }} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 500 }}>
                Konfirmasi Password Baru
                <input type="password" value={passwordConfirm} onChange={e => setPasswordConfirm(e.target.value)} required minLength={8} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-strong)' }} />
              </label>

              <button
                type="submit"
                disabled={passwordLoading}
                className="cust-primary-cta"
                style={{ height: 40, padding: '0 18px', cursor: passwordLoading ? 'wait' : 'pointer', alignSelf: 'flex-start' }}
              >
                {passwordLoading ? 'Menyimpan...' : 'Simpan Kata Sandi'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
