'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { getSupabaseBrowserClient } from '../../../lib/supabase/browserClient';
import { getRoleHome } from '../../../lib/roles';
import {
  filterSafeTextInput,
  filterSafePhoneInput,
  filterSafeEmailInput,
  validateSafeText,
  validateSafePhone,
  validateSafeEmail,
} from '../../../lib/inputSanitizer';

export default function LandingAuthModal({
  open,
  mode,
  setMode,
  selectedService,
  onClose,
}) {
  const firstFieldRef = useRef(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    setError('');
    setSubmitting(false);
    const focusTimer = window.setTimeout(() => {
      firstFieldRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(focusTimer);
  }, [open, mode]);

  if (!open) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setError('');

    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (mode === 'register') {
      data.confirmPassword = data.confirmPassword || '';
      const nameErr = validateSafeText(data.name, { label: 'Nama lengkap', minLength: 3 });
      const phoneErr = validateSafePhone(data.phone, {
        label: 'No. HP',
        minLength: 8,
        required: true,
      });
      const emailErr = validateSafeEmail(data.email, { label: 'Email' });
      if (nameErr || phoneErr || emailErr) {
        const msg = nameErr || phoneErr || emailErr;
        setError(msg);
        return;
      }
      if (!data.password || data.password.length < 8) {
        setError('Kata sandi masih kurang dari syarat minimal 8 karakter.');
        return;
      }
      if (data.password !== data.confirmPassword) {
        setError('Konfirmasi kata sandi tidak cocok.');
        return;
      }
    } else {
      const emailErr = validateSafeEmail(data.email, { label: 'Email' });
      if (emailErr) {
        setError(emailErr);
        return;
      }
      if (!data.password || data.password.length < 8) {
        setError('Kata sandi masih kurang dari syarat minimal 8 karakter.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || 'Permintaan tidak dapat diproses.');
        setSubmitting(false);
        return;
      }
      const dest = getRoleHome(result.user?.role);
      window.location.assign(dest);
    } catch {
      setError('Gagal terhubung ke server. Silakan coba kembali.');
      setSubmitting(false);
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
      setError(
        oauthError instanceof Error
          ? oauthError.message
          : 'Masuk dengan Google tidak dapat dimulai.'
      );
    }
  }

  return (
    <div
      className="lp-modal-backdrop"
      role="presentation"
      onMouseDown={onClose}
    >
      <form
        className="lp-modal"
        data-lenis-prevent=""
        role="dialog"
        aria-modal="true"
        aria-labelledby="lp-auth-title"
        onSubmit={handleSubmit}
        noValidate
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="lp-modal-bar" aria-hidden="true" />

        <div className="lp-modal-head">
          <div>
            <p className="lp-mono lp-modal-kicker">PORTAL RESMI LKBH STHM</p>
            <h2 id="lp-auth-title">
              {mode === 'register' ? 'Daftar Akun Pemohon' : 'Masuk ke Portal'}
            </h2>
            {mode === 'register' && selectedService && (
              <p className="lp-modal-context">
                Bidang layanan dipilih: <strong>{selectedService}</strong>
              </p>
            )}
          </div>
          <button
            type="button"
            className="lp-modal-close"
            aria-label="Tutup formulir akses"
            onClick={onClose}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <div className="lp-modal-fields">
          {mode === 'register' && (
            <>
              <label>
                Nama Lengkap
                <input
                  ref={firstFieldRef}
                  name="name"
                  autoComplete="name"
                  placeholder="Nama lengkap sesuai identitas"
                  required
                  onInput={(e) => {
                    e.target.value = filterSafeTextInput(e.target.value, setError);
                  }}
                />
              </label>
              <label>
                No. HP / WhatsApp
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="08xxxxxxxxxx"
                  required
                  onInput={(e) => {
                    e.target.value = filterSafePhoneInput(e.target.value, setError);
                  }}
                />
              </label>
            </>
          )}

          <label>
            Alamat Email
            <input
              ref={mode === 'login' ? firstFieldRef : undefined}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              required
              onInput={(e) => {
                e.target.value = filterSafeEmailInput(e.target.value, setError);
              }}
            />
          </label>

          <label>
            Kata Sandi
            <input
              name="password"
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              placeholder="Minimal 8 karakter"
              minLength={8}
              required
            />
          </label>

          {mode === 'register' && (
            <label>
              Konfirmasi Kata Sandi
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Ulangi kata sandi"
                minLength={8}
                required
              />
            </label>
          )}
        </div>

        {error && (
          <p className="lp-modal-error" role="alert">
            {error}
          </p>
        )}

        <button
          className="lp-btn lp-btn-forest lp-btn-full"
          type="submit"
          disabled={submitting}
        >
          {submitting
            ? 'Memproses...'
            : mode === 'register'
            ? 'Buat Akun Pemohon'
            : 'Masuk ke Portal'}
        </button>

        <div className="lp-modal-divider">
          <span>atau</span>
        </div>

        <button
          type="button"
          className="lp-btn lp-btn-google lp-btn-full"
          onClick={handleGoogleLogin}
          disabled={submitting}
        >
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
          <span>{mode === 'register' ? 'Daftar dengan Google' : 'Masuk dengan Google'}</span>
        </button>

        <div className="lp-modal-foot">
          <p className="lp-modal-switch">
            {mode === 'register' ? 'Sudah memiliki akun?' : 'Belum memiliki akun?'}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'register' ? 'login' : 'register');
                setError('');
              }}
            >
              {mode === 'register' ? 'Masuk di sini' : 'Daftar di sini'}
            </button>
          </p>
          <p className="lp-modal-portal-note">
            Petugas atau pimpinan LKBH?{' '}
            <Link href="/login" onClick={onClose}>
              Buka halaman Masuk Portal
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
