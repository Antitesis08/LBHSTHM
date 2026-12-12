'use client';

import { useState, useEffect } from 'react';
import { ArrowUpRight, CheckCircle2, Gavel, HeartHandshake, Landmark, Menu, Scale, ShieldCheck, X } from 'lucide-react';
import { getSupabaseBrowserClient } from '../lib/supabase/browserClient';
import { getRoleHome } from '../lib/roles';
import { DEFAULT_LANDING_CONTENT } from '../lib/landingContent';
import {
  filterSafeTextInput,
  filterSafePhoneInput,
  filterSafeEmailInput,
  validateSafeText,
  validateSafePhone,
  validateSafeEmail,
  showValidationAlert,
} from '../lib/inputSanitizer';

const services = [
  ['Konsultasi Hukum', 'Kejelasan langkah hukum melalui konsultasi yang terarah.', Scale],
  ['Pendampingan Hukum', 'Pendampingan profesional untuk menghadapi proses hukum.', ShieldCheck],
  ['Legal Opinion', 'Analisis tertulis yang membantu Anda mengambil keputusan.', Landmark],
  ['Mediasi', 'Ruang dialog yang aman untuk menemukan jalan penyelesaian.', HeartHandshake],
  ['Pendaftaran HKI', 'Lindungi merek, karya, dan inovasi Anda secara resmi.', Gavel],
  ['Pro Bono', 'Akses bantuan hukum bagi masyarakat yang memenuhi kriteria.', HeartHandshake]
];

export default function Home() {
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mode, setMode] = useState('register');
  const [error, setError] = useState('');
  const [landing, setLanding] = useState(DEFAULT_LANDING_CONTENT);

  useEffect(() => {
    fetch('/api/settings/landing', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.content) setLanding(d.content);
      })
      .catch(() => {});
  }, []);

  async function submit(event) {
    event.preventDefault(); setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (mode === 'register') {
      data.confirmPassword = data.confirmPassword || '';
      const nameErr = validateSafeText(data.name, { label: 'Nama lengkap', minLength: 3 });
      const phoneErr = validateSafePhone(data.phone, { label: 'No. HP', minLength: 8, required: true });
      const emailErr = validateSafeEmail(data.email, { label: 'Email' });
      if (nameErr || phoneErr || emailErr) {
        const m = nameErr || phoneErr || emailErr;
        showValidationAlert(m); setError(m); return;
      }
      if (!data.password || data.password.length < 8) {
        const m = 'Kata sandi masih kurang dari syarat minimal 8 karakter.';
        showValidationAlert(m); setError(m); return;
      }
      if (data.password !== data.confirmPassword) {
        const m = 'Konfirmasi kata sandi tidak cocok.';
        showValidationAlert(m); setError(m); return;
      }
    } else {
      const emailErr = validateSafeEmail(data.email, { label: 'Email' });
      if (emailErr) { showValidationAlert(emailErr); setError(emailErr); return; }
      if (!data.password || data.password.length < 8) {
        const m = 'Kata sandi masih kurang dari syarat minimal 8 karakter.';
        showValidationAlert(m); setError(m); return;
      }
    }
    const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await response.json();
    if (!response.ok) { setError(result.error || 'Permintaan tidak dapat diproses.'); return; }
    const role = result.user?.role;
    const dest = getRoleHome(role);
    window.location.assign(dest);
  }

  async function handleGoogleLogin() {
    setError('');
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/auth/callback` }
      });
      if (oauthError) setError(oauthError.message);
    } catch (oauthError) {
      setError(oauthError instanceof Error ? oauthError.message : 'Google OAuth tidak dapat dimulai.');
    }
  }

  return <main className="public-site">
    {landing.announcement && (
      <div style={{ background: '#14532d', color: '#fff', textAlign: 'center', padding: '8px 16px', fontSize: 13, fontWeight: 600 }}>
        {landing.announcement}
      </div>
    )}
    <header className="public-nav"><a className="public-brand" href="#beranda"><img src="/img/logo_LKBH-removebg-preview.png" alt="Logo LKBH STHM" style={{ width: 52, height: 52, objectFit: 'contain', flexShrink: 0 }} /><span><strong>LBH STHM</strong><small>RUANG KERJA HUKUM</small></span></a><nav className={mobileOpen ? 'mobile-open' : ''}><a href="#beranda" onClick={() => setMobileOpen(false)}>Beranda</a><a href="#layanan" onClick={() => setMobileOpen(false)}>Layanan</a><a href="#tentang" onClick={() => setMobileOpen(false)}>Tentang Kami</a><a href="#kontak" onClick={() => setMobileOpen(false)}>Kontak</a></nav><div className="public-actions"><button className="button secondary" onClick={() => { setMode('login'); setAuthOpen(true); }}>Masuk</button><button className="button gold" onClick={() => { setMode('register'); setAuthOpen(true); }}>Ajukan Bantuan Hukum <ArrowUpRight size={15} /></button></div><button className="icon-button public-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Buka menu">{mobileOpen ? <X size={21} /> : <Menu size={21} />}</button></header>
    <section className="public-hero" id="beranda"><div className="hero-copy"><p className="eyebrow">{landing.eyebrow}</p><h1>{landing.heroTitle} <em>{landing.heroHighlight}</em></h1><p className="hero-text">{landing.heroText}</p><div className="hero-actions"><button className="button gold large" onClick={() => { setMode('register'); setAuthOpen(true); }}>Ajukan Bantuan Hukum <ArrowUpRight size={17} /></button><a className="outline-link" href="#layanan">Pelajari layanan kami <ArrowUpRight size={15} /></a></div></div><div className="hero-note"><div className="hero-seal"><Gavel size={27} /></div><div><strong>{landing.heroNoteTitle}</strong><span>{landing.heroNoteSubtitle}</span></div></div></section>
    <section className="public-section intro-section" id="tentang"><div><p className="eyebrow">{landing.aboutEyebrow}</p><h2>{landing.aboutTitle}</h2></div><p>{landing.aboutText}</p></section>
    <section className="public-section services-section" id="layanan"><div className="section-heading"><div><p className="eyebrow">LAYANAN KAMI</p><h2>Temukan bantuan yang Anda perlukan.</h2></div><span>01 — 06</span></div><div className="service-grid">{services.map(([title, description, Icon]) => <button className="service-card" key={title} onClick={() => { setMode('register'); setAuthOpen(true); }}><span className="service-icon"><Icon size={20} /></span><strong>{title}</strong><p>{description}</p><ArrowUpRight size={16} /></button>)}</div></section>
    <section className="public-section trust-section"><div className="trust-stat"><strong>01</strong><span>Mulai dari cerita Anda</span></div><div className="trust-stat"><strong>02</strong><span>Rencana hukum yang jelas</span></div><div className="trust-stat"><strong>03</strong><span>Pendampingan yang terukur</span></div></section>
    <footer className="public-footer" id="kontak"><div><a className="public-brand" href="#beranda"><img src="/img/logo_LKBH-removebg-preview.png" alt="Logo LKBH STHM" style={{ width: 52, height: 52, objectFit: 'contain', flexShrink: 0 }} /><span><strong>LBH STHM</strong><small>RUANG KERJA HUKUM</small></span></a><p>{landing.contactAddress}<br />{landing.contactHours}</p></div><div><p className="eyebrow">HUBUNGI KAMI</p><strong>{landing.contactEmail}</strong><br /><strong>{landing.contactPhone}</strong></div><div><p className="eyebrow">TAUTAN</p><a href="#layanan">Layanan</a><a href="#tentang">Tentang kami</a></div></footer>
    {authOpen && <div className="modal-backdrop" onMouseDown={() => setAuthOpen(false)}><form className="modal auth-card" onSubmit={submit} noValidate onMouseDown={(event) => event.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">AKSES RUANG KERJA</p><h2>{mode === 'register' ? 'Daftar akun' : 'Masuk ke portal'}</h2></div><button type="button" className="icon-button" onClick={() => setAuthOpen(false)}><X size={19} /></button></div>{mode === 'register' && <><label>Nama Lengkap<input name="name" required onInput={(e) => { e.target.value = filterSafeTextInput(e.target.value, setError); }} /></label><label>No. HP<input name="phone" required onInput={(e) => { e.target.value = filterSafePhoneInput(e.target.value, setError); }} /></label></>}<label>Email<input name="email" type="email" required onInput={(e) => { e.target.value = filterSafeEmailInput(e.target.value, setError); }} /></label><label>Kata Sandi<input name="password" type="password" minLength="8" required /></label>{mode === 'register' && <label>Konfirmasi Kata Sandi<input name="confirmPassword" type="password" minLength="8" required /></label>}{error && <p className="form-error">{error}</p>}<button className="button primary full" type="submit">{mode === 'register' ? 'Buat Akun' : 'Masuk'} <ArrowUpRight size={16} /></button><div className="auth-divider"><span>atau</span></div><button type="button" className="button secondary full google-button" onClick={handleGoogleLogin}><span className="google-logo" aria-hidden="true">G</span>{mode === 'register' ? 'Daftar dengan Google' : 'Masuk dengan Google'}</button><p className="auth-switch">{mode === 'register' ? 'Sudah punya akun?' : 'Belum punya akun?'} <button type="button" onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError(''); }}>{mode === 'register' ? 'Masuk di sini' : 'Daftar di sini'}</button></p></form></div>}
  </main>;
}
