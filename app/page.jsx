'use client';

import { useState, useEffect } from 'react';
import {
  ArrowUpRight,
  Award,
  Briefcase,
  Calendar,
  Compass,
  Gavel,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Menu,
  Scale,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import { getSupabaseBrowserClient } from '../lib/supabase/browserClient';
import { getRoleHome } from '../lib/roles';
import { DEFAULT_LANDING_CONTENT, mergeLandingContent } from '../lib/landingContent';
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
  ['Pro Bono', 'Akses bantuan hukum bagi masyarakat yang memenuhi kriteria.', HeartHandshake],
];

function formatActivityDate(raw) {
  if (!raw) return '';
  try {
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return raw;
    return parsed.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return raw;
  }
}

function getInitials(name = '') {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'PT';
}

export default function Home() {
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mode, setMode] = useState('register');
  const [error, setError] = useState('');
  const [landing, setLanding] = useState(DEFAULT_LANDING_CONTENT);
  const [publicOfficers, setPublicOfficers] = useState([]);

  useEffect(() => {
    fetch('/api/settings/landing', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.content) setLanding(mergeLandingContent(d.content));
        if (Array.isArray(d?.publicOfficers)) setPublicOfficers(d.publicOfficers);
      })
      .catch(() => {});
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (mode === 'register') {
      data.confirmPassword = data.confirmPassword || '';
      const nameErr = validateSafeText(data.name, { label: 'Nama lengkap', minLength: 3 });
      const phoneErr = validateSafePhone(data.phone, { label: 'No. HP', minLength: 8, required: true });
      const emailErr = validateSafeEmail(data.email, { label: 'Email' });
      if (nameErr || phoneErr || emailErr) {
        const m = nameErr || phoneErr || emailErr;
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
    } else {
      const emailErr = validateSafeEmail(data.email, { label: 'Email' });
      if (emailErr) {
        showValidationAlert(emailErr);
        setError(emailErr);
        return;
      }
      if (!data.password || data.password.length < 8) {
        const m = 'Kata sandi masih kurang dari syarat minimal 8 karakter.';
        showValidationAlert(m);
        setError(m);
        return;
      }
    }
    const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || 'Permintaan tidak dapat diproses.');
      return;
    }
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
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (oauthError) setError(oauthError.message);
    } catch (oauthError) {
      setError(oauthError instanceof Error ? oauthError.message : 'Masuk dengan Google tidak dapat dimulai.');
    }
  }

  const hasHeroBg = Boolean(landing.heroBackgroundUrl && landing.heroBackgroundUrl.trim());
  const missionList = Array.isArray(landing.missionItems)
    ? landing.missionItems.filter((item) => item && item.trim())
    : [];
  const activityList = Array.isArray(landing.activities) ? landing.activities : [];
  const officerList =
    publicOfficers.length > 0
      ? publicOfficers
      : Array.isArray(landing.officers)
      ? landing.officers
      : [];

  return (
    <main className="public-site">
      {landing.announcement && (
        <div
          style={{
            background: '#14532d',
            color: '#fff',
            textAlign: 'center',
            padding: '8px 16px',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {landing.announcement}
        </div>
      )}

      <header className="public-nav">
        <a className="public-brand" href="#beranda">
          <img
            src="/img/logo_LKBH-removebg-preview.png"
            alt="Logo LKBH STHM"
            style={{ width: 52, height: 52, objectFit: 'contain', flexShrink: 0 }}
          />
          <span>
            <strong>LBH STHM</strong>
            <small>RUANG KERJA HUKUM</small>
          </span>
        </a>
        <nav className={mobileOpen ? 'mobile-open' : ''}>
          <a href="#beranda" onClick={() => setMobileOpen(false)}>Beranda</a>
          <a href="#visi-misi" onClick={() => setMobileOpen(false)}>Visi &amp; Misi</a>
          <a href="#layanan" onClick={() => setMobileOpen(false)}>Layanan</a>
          <a href="#petugas" onClick={() => setMobileOpen(false)}>Petugas</a>
          <a href="#kegiatan" onClick={() => setMobileOpen(false)}>Kegiatan</a>
          <a href="#kontak" onClick={() => setMobileOpen(false)}>Kontak</a>
        </nav>
        <div className="public-actions">
          <button
            className="button secondary"
            onClick={() => {
              setMode('login');
              setAuthOpen(true);
            }}
          >
            Masuk
          </button>
          <button
            className="button gold"
            onClick={() => {
              setMode('register');
              setAuthOpen(true);
            }}
          >
            Ajukan Bantuan Hukum <ArrowUpRight size={15} />
          </button>
        </div>
        <button
          className="icon-button public-menu"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Buka menu"
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      <section
        className={`public-hero${hasHeroBg ? ' has-bg-image' : ''}`}
        id="beranda"
        style={
          hasHeroBg
            ? {
                backgroundImage: `url("${landing.heroBackgroundUrl}")`,
                backgroundPosition: landing.heroBackgroundPosition || 'center top',
              }
            : undefined
        }
      >
        <div className="hero-copy">
          <p className="eyebrow">{landing.eyebrow}</p>
          <h1>
            {landing.heroTitle} <em>{landing.heroHighlight}</em>
          </h1>
          <p className="hero-text">{landing.heroText}</p>
          <div className="hero-actions">
            <button
              className="button gold large"
              onClick={() => {
                setMode('register');
                setAuthOpen(true);
              }}
            >
              Ajukan Bantuan Hukum <ArrowUpRight size={17} />
            </button>
            <a className="outline-link" href="#layanan">
              Pelajari layanan kami <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
        <div className="hero-note">
          <div className="hero-seal">
            <Gavel size={27} />
          </div>
          <div>
            <strong>{landing.heroNoteTitle}</strong>
            <span>{landing.heroNoteSubtitle}</span>
          </div>
        </div>
      </section>

      <section className="public-section intro-section" id="tentang">
        <div>
          <p className="eyebrow">{landing.aboutEyebrow}</p>
          <h2>{landing.aboutTitle}</h2>
        </div>
        <p>{landing.aboutText}</p>
      </section>

      {/* Visi & Misi */}
      <section className="public-section vision-mission-section" id="visi-misi">
        <p className="eyebrow">{landing.visionEyebrow}</p>
        <h2>{landing.visionTitle}</h2>

        <div className="vision-mission-grid">
          <div className="vision-card">
            <span className="vm-badge">
              <Compass size={14} /> VISI LKBH STHM
            </span>
            <h3>Arah &amp; Tujuan Pengabdian</h3>
            <p>{landing.visionText}</p>
          </div>

          <div className="mission-card">
            <span className="vm-badge">
              <Target size={14} /> MISI LKBH STHM
            </span>
            <ul className="mission-list">
              {missionList.map((mission, idx) => (
                <li key={`misi-${idx}`}>
                  <span className="mission-num">{idx + 1}</span>
                  <span>{mission}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="public-section services-section" id="layanan">
        <div className="section-heading">
          <div>
            <p className="eyebrow">LAYANAN KAMI</p>
            <h2>Temukan bantuan yang Anda perlukan.</h2>
          </div>
          <span>01 — 06</span>
        </div>
        <div className="service-grid">
          {services.map(([title, description, Icon]) => (
            <button
              className="service-card"
              key={title}
              onClick={() => {
                setMode('register');
                setAuthOpen(true);
              }}
            >
              <span className="service-icon">
                <Icon size={20} />
              </span>
              <strong>{title}</strong>
              <p>{description}</p>
              <ArrowUpRight size={16} />
            </button>
          ))}
        </div>
      </section>

      {/* Profil Petugas & Riwayat Pendidikan / Pengalaman */}
      {officerList.length > 0 && (
        <section className="public-section officers-section" id="petugas">
          <p className="eyebrow">{landing.officersEyebrow}</p>
          <h2>{landing.officersTitle}</h2>
          {landing.officersSubtitle && <p className="section-subcopy">{landing.officersSubtitle}</p>}

          <div className="officer-grid">
            {officerList.map((officer) => {
              const eduList = Array.isArray(officer.education) ? officer.education : [];
              return (
                <article className="officer-card" key={officer.id || officer.name}>
                  <div className="officer-head">
                    {officer.photoUrl ? (
                      <img
                        src={officer.photoUrl}
                        alt={officer.name}
                        className="officer-avatar"
                      />
                    ) : (
                      <div className="officer-avatar-fallback">{getInitials(officer.name)}</div>
                    )}
                    <div className="officer-meta">
                      <strong>{officer.name || 'Petugas LKBH STHM'}</strong>
                      {officer.role && <span>{officer.role}</span>}
                      {officer.division && <small>{officer.division}</small>}
                    </div>
                  </div>

                  {eduList.length > 0 && (
                    <div className="officer-block">
                      <div className="officer-block-title">
                        <GraduationCap size={14} /> Riwayat Pendidikan
                      </div>
                      <ul className="officer-edu-list">
                        {eduList.map((ed, idx) => (
                          <li key={`ed-${idx}`}>
                            <strong>{ed.level || '-'}</strong>
                            <span>
                              {ed.institution || '-'}
                              {ed.period ? ` · ${ed.period}` : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {officer.experience && (
                    <div className="officer-block">
                      <div className="officer-block-title">
                        <Briefcase size={14} /> Pengalaman &amp; Kompetensi
                      </div>
                      <p className="officer-exp">{officer.experience}</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Riwayat Kegiatan & Info Terbaru LKBH */}
      {activityList.length > 0 && (
        <section className="public-section activities-section" id="kegiatan">
          <p className="eyebrow">{landing.activitiesEyebrow}</p>
          <h2>{landing.activitiesTitle}</h2>
          {landing.activitiesSubtitle && (
            <p className="section-subcopy">{landing.activitiesSubtitle}</p>
          )}

          <div className="activity-grid">
            {activityList.map((item) => (
              <article className="activity-card" key={item.id || item.title}>
                {item.imageUrl && (
                  <img src={item.imageUrl} alt={item.title} className="activity-thumb" />
                )}
                <div className="activity-body">
                  <div className="activity-meta">
                    {item.category && (
                      <span className="activity-cat">
                        <Award size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                        {item.category}
                      </span>
                    )}
                    {item.date && (
                      <span className="activity-date">
                        <Calendar size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                        {formatActivityDate(item.date)}
                      </span>
                    )}
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="public-section trust-section">
        <div className="trust-stat">
          <strong>01</strong>
          <span>Mulai dari cerita Anda</span>
        </div>
        <div className="trust-stat">
          <strong>02</strong>
          <span>Rencana hukum yang jelas</span>
        </div>
        <div className="trust-stat">
          <strong>03</strong>
          <span>Pendampingan yang terukur</span>
        </div>
      </section>

      <footer className="public-footer" id="kontak">
        <div>
          <a className="public-brand" href="#beranda">
            <img
              src="/img/logo_LKBH-removebg-preview.png"
              alt="Logo LKBH STHM"
              style={{ width: 52, height: 52, objectFit: 'contain', flexShrink: 0 }}
            />
            <span>
              <strong>LBH STHM</strong>
              <small>RUANG KERJA HUKUM</small>
            </span>
          </a>
          <p>
            {landing.contactAddress}
            <br />
            {landing.contactHours}
          </p>
        </div>
        <div>
          <p className="eyebrow">HUBUNGI KAMI</p>
          <strong>{landing.contactEmail}</strong>
          <br />
          <strong>{landing.contactPhone}</strong>
        </div>
        <div>
          <p className="eyebrow">TAUTAN</p>
          <a href="#visi-misi">Visi &amp; Misi</a>
          <a href="#layanan">Layanan</a>
          <a href="#petugas">Profil Petugas</a>
          <a href="#kegiatan">Riwayat Kegiatan</a>
        </div>
      </footer>

      {authOpen && (
        <div className="modal-backdrop" onMouseDown={() => setAuthOpen(false)}>
          <form
            className="modal auth-card"
            onSubmit={submit}
            noValidate
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <p className="eyebrow">AKSES RUANG KERJA</p>
                <h2>{mode === 'register' ? 'Daftar akun' : 'Masuk ke portal'}</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setAuthOpen(false)}>
                <X size={19} />
              </button>
            </div>
            {mode === 'register' && (
              <>
                <label>
                  Nama Lengkap
                  <input
                    name="name"
                    required
                    onInput={(e) => {
                      e.target.value = filterSafeTextInput(e.target.value, setError);
                    }}
                  />
                </label>
                <label>
                  No. HP
                  <input
                    name="phone"
                    required
                    onInput={(e) => {
                      e.target.value = filterSafePhoneInput(e.target.value, setError);
                    }}
                  />
                </label>
              </>
            )}
            <label>
              Email
              <input
                name="email"
                type="email"
                required
                onInput={(e) => {
                  e.target.value = filterSafeEmailInput(e.target.value, setError);
                }}
              />
            </label>
            <label>
              Kata Sandi
              <input name="password" type="password" minLength="8" required />
            </label>
            {mode === 'register' && (
              <label>
                Konfirmasi Kata Sandi
                <input name="confirmPassword" type="password" minLength="8" required />
              </label>
            )}
            {error && <p className="form-error">{error}</p>}
            <button className="button primary full" type="submit">
              {mode === 'register' ? 'Buat Akun' : 'Masuk'} <ArrowUpRight size={16} />
            </button>
            <div className="auth-divider">
              <span>atau</span>
            </div>
            <button
              type="button"
              className="button secondary full google-button"
              onClick={handleGoogleLogin}
            >
              <span className="google-logo" aria-hidden="true">
                G
              </span>
              {mode === 'register' ? 'Daftar dengan Google' : 'Masuk dengan Google'}
            </button>
            <p className="auth-switch">
              {mode === 'register' ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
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
          </form>
        </div>
      )}
    </main>
  );
}
