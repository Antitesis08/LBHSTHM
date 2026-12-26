'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, ChevronDown, ChevronUp, Users } from 'lucide-react';
import { getSupabaseBrowserClient } from '../../lib/supabase/browserClient';
import { getRoleHome } from '../../lib/roles';
import {
  filterSafeTextInput,
  filterSafeEmailInput,
  validateSafeText,
  validateSafeEmail,
  showValidationAlert,
} from '../../lib/inputSanitizer';

const DEMO_ROLES = [
  { label: 'TIM IT STHM', email: 'superadmin@sthm.ac.id', role: 'SUPER_ADMIN' },
  { label: 'Ketua Pembina STHM', email: 'pembina@sthm.ac.id', role: 'PEMBINA' },
  { label: 'Dewan Pengawas', email: 'pengawas@sthm.ac.id', role: 'PENGAWAS' },
  { label: 'Penasihat LKBH', email: 'penasihat@sthm.ac.id', role: 'PENASIHAT' },
  { label: 'Kepala LKBH STHM', email: 'kepala@sthm.ac.id', role: 'KEPALA_LKBH' },
  { label: 'Sekretaris LKBH', email: 'sekretaris@sthm.ac.id', role: 'SEKRETARIS' },
  { label: 'Bendahara LKBH', email: 'bendahara@sthm.ac.id', role: 'BENDAHARA' },
  { label: 'Petugas Litigasi', email: 'litigasi@sthm.ac.id', role: 'CONSULTANT' },
  { label: 'Petugas Non-Litigasi', email: 'konsultan@sthm.ac.id', role: 'CONSULTANT' },
  { label: 'Divisi Klinik Hukum', email: 'klinik@sthm.ac.id', role: 'DIVISI_KLINIK_HUKUM' },
  { label: 'Paralegal Tersertifikasi', email: 'paralegal@sthm.ac.id', role: 'PARALEGAL' },
  { label: 'Klien / Pemohon', email: 'customer@gmail.com', role: 'CUSTOMER' },
];

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.1c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('customer@gmail.com');
  const [password, setPassword] = useState('password123');
  const [demoOpen, setDemoOpen] = useState(false);

  // Reset loading state if page is restored from browser Back-Forward Cache (bfcache)
  useEffect(() => {
    const handlePageShow = () => {
      setLoading(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  async function performLogin(targetEmail, targetPassword) {
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });

      const result = await response.json();
      if (!response.ok) {
        setError(result.error || 'Permintaan tidak dapat diproses.');
        setLoading(false);
        return;
      }

      const role = result.user?.role;
      const dest = getRoleHome(role);
      window.location.assign(dest);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
      setLoading(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (mode === 'login') {
      const emailErr = validateSafeEmail(email, { label: 'Email' });
      if (emailErr) {
        showValidationAlert(emailErr);
        setError(emailErr);
        return;
      }
      if (!password || password.length < 8) {
        const m = 'Kata sandi masih kurang dari syarat minimal 8 karakter.';
        showValidationAlert(m);
        setError(m);
        return;
      }
      await performLogin(email, password);
      return;
    }

    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.confirmPassword = data.confirmPassword || '';

    const rawPhoneDigits = String(data.phone || '').replace(/\D/g, '').replace(/^62/, '').replace(/^0+/, '');
    if (!/^8\d{7,12}$/.test(rawPhoneDigits)) {
      const m = 'Nomor HP wajib nomor Indonesia (+62) dimulai dari angka 8 (contoh: 81234567890, 8–13 digit).';
      showValidationAlert(m);
      setError(m);
      return;
    }
    data.phone = `+62${rawPhoneDigits}`;

    const nameErr = validateSafeText(data.name, { label: 'Nama lengkap', minLength: 3 });
    const emailErr = validateSafeEmail(data.email, { label: 'Email' });
    if (nameErr || emailErr) {
      const m = nameErr || emailErr;
      showValidationAlert(m);
      setError(m);
      return;
    }
    if (!data.password || data.password.length < 8) {
      const m = 'Kata sandi masih kurang dari syarat minimal 8 karakter.';
      showValidationAlert(m);
      setError(m);
      return;
    }
    if (data.password !== data.confirmPassword) {
      const m = 'Konfirmasi kata sandi tidak cocok.';
      showValidationAlert(m);
      setError(m);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();
      if (!response.ok) {
        setError(result.error || 'Permintaan tidak dapat diproses.');
        setLoading(false);
        return;
      }

      const role = result.user?.role;
      const dest = getRoleHome(role);
      window.location.assign(dest);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError('');
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (oauthError) setError(oauthError.message);
    } catch (oauthError) {
      setError(oauthError instanceof Error ? oauthError.message : 'Masuk dengan Google tidak dapat dimulai.');
    }
  }

  const handleQuickLogin = (demoRole) => {
    setEmail(demoRole.email);
    setPassword('password123');
    performLogin(demoRole.email, 'password123');
  };

  return (
    <div className="auth-shell">
      <div className="auth-stack">
        <div className="auth-panel">
          <div className="auth-header">
            <img
              src="/img/logo_LKBH-removebg-preview.png"
              alt="Logo LKBH STHM"
              className="auth-logo"
            />
            <p className="auth-org">LKBH Sekolah Tinggi Hukum Militer</p>
            <h1 className="auth-title">
              {mode === 'register' ? 'Daftar akun pemohon' : 'Masuk ke portal LKBH'}
            </h1>
            <p className="auth-subtitle">
              Layanan konsultasi dan bantuan hukum pro bono terintegrasi
            </p>
          </div>

          <form onSubmit={submit} noValidate className="auth-form">
            {mode === 'register' && (
              <>
                <label className="auth-field">
                  Nama lengkap
                  <input
                    name="name"
                    className="auth-input"
                    required
                    placeholder="Nama sesuai KTP"
                    onInput={(e) => {
                      e.target.value = filterSafeTextInput(e.target.value, setError);
                    }}
                  />
                </label>

                <label className="auth-field">
                  Nomor HP / WhatsApp (+62)
                  <div className="auth-phone-group">
                    <span className="auth-phone-prefix">+62</span>
                    <input
                      name="phone"
                      className="auth-input auth-phone-input"
                      required
                      placeholder="81234567890"
                      onInput={(e) => {
                        const cleaned = e.target.value.replace(/\D/g, '').replace(/^62/, '').replace(/^0+/, '');
                        e.target.value = cleaned.slice(0, 13);
                      }}
                    />
                  </div>
                </label>
              </>
            )}

            <label className="auth-field">
              Email
              <input
                name="email"
                type="email"
                className="auth-input"
                required
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(filterSafeEmailInput(e.target.value, setError))}
              />
            </label>

            <label className="auth-field">
              Kata sandi
              <input
                name="password"
                type="password"
                className="auth-input"
                minLength={8}
                required
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            {mode === 'register' && (
              <label className="auth-field">
                Konfirmasi kata sandi
                <input
                  name="confirmPassword"
                  type="password"
                  className="auth-input"
                  minLength={8}
                  required
                  placeholder="Ulangi kata sandi"
                />
              </label>
            )}

            {error && <p className="auth-error">{error}</p>}

            <button className="auth-submit-btn" type="submit" disabled={loading}>
              {loading ? 'Memproses...' : mode === 'register' ? 'Buat akun' : 'Masuk'}
              <ArrowUpRight size={16} strokeWidth={1.75} />
            </button>
          </form>

          <div className="auth-divider-row">atau</div>

          <button type="button" className="auth-google-btn" onClick={handleGoogleLogin}>
            <GoogleIcon />
            {mode === 'register' ? 'Daftar dengan Google' : 'Masuk dengan Google'}
          </button>

          <div className="auth-footer-links">
            <div>
              {mode === 'register' ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
              <button
                type="button"
                className="auth-switch-btn"
                onClick={() => {
                  setMode(mode === 'register' ? 'login' : 'register');
                  setError('');
                }}
              >
                {mode === 'register' ? 'Masuk di sini' : 'Daftar di sini'}
              </button>
            </div>
            <Link href="/" className="auth-back-link">
              <ArrowLeft size={14} strokeWidth={1.75} /> Kembali ke beranda
            </Link>
          </div>
        </div>

        {/* Collapsible 1-Click Role Switcher Demo Panel */}
        <div className="demo-roles-box">
          <button
            type="button"
            className="demo-roles-toggle"
            aria-expanded={demoOpen}
            onClick={() => setDemoOpen((prev) => !prev)}
          >
            <span className="demo-roles-toggle-meta">
              <Users size={16} strokeWidth={1.75} color="var(--olive)" />
              <span>Akses cepat pengujian peran</span>
              <span className="demo-roles-count">({DEMO_ROLES.length} akun)</span>
            </span>
            {demoOpen ? (
              <ChevronUp size={16} strokeWidth={1.75} color="var(--muted)" />
            ) : (
              <ChevronDown size={16} strokeWidth={1.75} color="var(--muted)" />
            )}
          </button>

          {demoOpen && (
            <div className="demo-roles-body">
              <p className="demo-roles-hint">
                Pilih satu peran untuk langsung masuk dan mencoba alur SOP LKBH STHM.
              </p>
              <div className="demo-roles-grid">
                {DEMO_ROLES.map((r) => (
                  <button
                    key={r.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickLogin(r)}
                    className="demo-role-btn"
                  >
                    <span className="demo-role-title">
                      <span className="demo-role-dot" aria-hidden="true" />
                      <span>{r.label}</span>
                    </span>
                    <span className="demo-role-email">{r.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
