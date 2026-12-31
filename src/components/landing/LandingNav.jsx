'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { formatTelHref } from './landingData';
import MagneticWrap from './MagneticWrap';

function RollLink({ href, label, onClick }) {
  return (
    <a href={href} className="lp-nav-link" onClick={onClick}>
      <span className="lp-roll-mask">
        <span className="lp-roll-track">
          <span>{label}</span>
          <span aria-hidden="true">{label}</span>
        </span>
      </span>
    </a>
  );
}

export default function LandingNav({
  landing,
  hasOfficers,
  hasActivities,
  isScrolled,
  drawerOpen,
  setDrawerOpen,
  progressBarRef,
  onAnchorClick,
  onOpenAuth,
}) {
  const menuTriggerRef = useRef(null);
  const drawerCloseRef = useRef(null);
  const wasOpenRef = useRef(false);

  const navItems = [
    { num: '01', href: '#beranda', label: 'Beranda' },
    { num: '02', href: '#tentang', label: 'Tentang Lembaga' },
    { num: '03', href: '#visi-misi', label: 'Visi & Misi' },
    { num: '04', href: '#layanan', label: 'Bidang Layanan' },
    ...(hasOfficers ? [{ num: '05', href: '#petugas', label: 'Profil Petugas' }] : []),
    ...(hasActivities
      ? [{ num: hasOfficers ? '06' : '05', href: '#kegiatan', label: 'Riwayat Kegiatan' }]
      : []),
    {
      num: String(5 + (hasOfficers ? 1 : 0) + (hasActivities ? 1 : 0)).padStart(2, '0'),
      href: '#kontak',
      label: 'Kontak',
    },
  ];

  // Focus management for fullscreen editorial menu
  useEffect(() => {
    if (drawerOpen) {
      wasOpenRef.current = true;
      const t = window.setTimeout(() => drawerCloseRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      menuTriggerRef.current?.focus();
    }
    return undefined;
  }, [drawerOpen]);

  const phoneHref = formatTelHref(landing.contactPhone);

  return (
    <>
      {landing.announcement && landing.announcement.trim() && (
        <div className="lp-announcement" role="status">
          <div className="lp-container lp-announcement-inner">
            <span className="lp-mono lp-announcement-tag">PENGUMUMAN</span>
            <span>{landing.announcement}</span>
          </div>
        </div>
      )}

      <header className={`lp-nav${isScrolled ? ' is-scrolled' : ' is-over-hero'}`}>
        <div className="lp-nav-inner">
          <a
            className="lp-brand"
            href="#beranda"
            onClick={(e) => onAnchorClick(e, '#beranda')}
          >
            <Image
              src="/img/logo_LKBH-removebg-preview.png"
              alt="Logo LKBH STHM"
              width={42}
              height={42}
              sizes="42px"
              quality={85}
              priority
              className="lp-brand-logo"
            />
            <span className="lp-brand-text">
              <strong>LKBH STHM</strong>
              <small>Sekolah Tinggi Hukum Militer</small>
            </span>
          </a>

          <nav className="lp-nav-links" aria-label="Navigasi utama">
            <RollLink href="#tentang" label="Tentang" onClick={(e) => onAnchorClick(e, '#tentang')} />
            <RollLink href="#visi-misi" label="Visi & Misi" onClick={(e) => onAnchorClick(e, '#visi-misi')} />
            <RollLink href="#layanan" label="Layanan" onClick={(e) => onAnchorClick(e, '#layanan')} />
            {hasOfficers && (
              <RollLink href="#petugas" label="Petugas" onClick={(e) => onAnchorClick(e, '#petugas')} />
            )}
            {hasActivities && (
              <RollLink href="#kegiatan" label="Kegiatan" onClick={(e) => onAnchorClick(e, '#kegiatan')} />
            )}
            <RollLink href="#kontak" label="Kontak" onClick={(e) => onAnchorClick(e, '#kontak')} />
          </nav>

          <div className="lp-nav-actions">
            <Link href="/login" className="lp-nav-portal">
              Masuk Portal
            </Link>
            <MagneticWrap strength={0.2} maxOffset={7}>
              <button
                type="button"
                className="lp-btn lp-btn-brass lp-btn-nav"
                onClick={() => onOpenAuth('register')}
              >
                Ajukan Bantuan
              </button>
            </MagneticWrap>
            <button
              ref={menuTriggerRef}
              type="button"
              className="lp-menu-trigger"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              aria-controls="lp-fullscreen-drawer"
              aria-label={drawerOpen ? 'Tutup menu navigasi' : 'Buka menu indeks navigasi'}
            >
              <span className={`lp-menu-bars${drawerOpen ? ' is-open' : ''}`} aria-hidden="true">
                <span />
                <span />
              </span>
              <span className="lp-menu-label">{drawerOpen ? 'Tutup' : 'Menu'}</span>
            </button>
          </div>
        </div>

        <div className="lp-scroll-track" aria-hidden="true">
          <div ref={progressBarRef} className="lp-scroll-fill" />
        </div>
      </header>

      {/* Fullscreen Editorial Curtain Menu (Desktop & Mobile) */}
      <div
        id="lp-fullscreen-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Indeks Navigasi LKBH STHM"
        aria-hidden={!drawerOpen}
        data-lenis-prevent=""
        className={`lp-drawer${drawerOpen ? ' is-open' : ''}`}
      >
        <div className="lp-grain" aria-hidden="true" />
        <div className="lp-container lp-drawer-shell">
          <div className="lp-drawer-top">
            <div className="lp-brand">
              <Image
                src="/img/logo_LKBH-removebg-preview.png"
                alt=""
                width={38}
                height={38}
                sizes="38px"
                quality={85}
                className="lp-brand-logo"
              />
              <span className="lp-brand-text">
                <strong>LKBH STHM</strong>
                <small>Viyata Wira Casana</small>
              </span>
            </div>

            <button
              ref={drawerCloseRef}
              type="button"
              className="lp-drawer-close"
              onClick={() => setDrawerOpen(false)}
              tabIndex={drawerOpen ? 0 : -1}
              aria-label="Tutup menu navigasi"
              data-cursor="TUTUP"
            >
              <span>Tutup</span>
              <span className="lp-drawer-close-x" aria-hidden="true">
                ×
              </span>
            </button>
          </div>

          <div className="lp-drawer-grid">
            <nav className="lp-drawer-nav" aria-label="Indeks halaman lengkap">
              <p className="lp-mono lp-drawer-kicker">INDEKS HALAMAN</p>
              <ul className="lp-drawer-list">
                {navItems.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      tabIndex={drawerOpen ? 0 : -1}
                      onClick={(e) => {
                        setDrawerOpen(false);
                        onAnchorClick(e, item.href);
                      }}
                      data-cursor="BUKA"
                    >
                      <span className="lp-mono lp-drawer-num">{item.num}</span>
                      <span className="lp-drawer-title">{item.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <aside className="lp-drawer-dossier">
              <div className="lp-drawer-dossier-box">
                <p className="lp-mono lp-drawer-kicker">AKSES CEPAT</p>
                <p className="lp-drawer-lead">
                  Sampaikan permohonan bantuan hukum secara rahasia atau masuk ke portal perkara Anda.
                </p>
                <div className="lp-drawer-cta-stack">
                  <button
                    type="button"
                    className="lp-btn lp-btn-brass lp-btn-full"
                    tabIndex={drawerOpen ? 0 : -1}
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenAuth('register');
                    }}
                    data-cursor="AJUKAN"
                  >
                    Ajukan Bantuan Hukum
                  </button>
                  <Link
                    href="/login"
                    className="lp-btn lp-btn-ghost-dark lp-btn-full"
                    tabIndex={drawerOpen ? 0 : -1}
                    onClick={() => setDrawerOpen(false)}
                    data-cursor="MASUK"
                  >
                    Masuk ke Portal
                  </Link>
                </div>
              </div>

              <div className="lp-drawer-contact">
                <p className="lp-mono lp-drawer-kicker">SEKRETARIAT</p>
                <p className="lp-drawer-address">{landing.contactAddress}</p>
                <p className="lp-drawer-hours">{landing.contactHours}</p>
                <div className="lp-drawer-direct">
                  {landing.contactEmail && (
                    <a
                      href={`mailto:${landing.contactEmail}`}
                      tabIndex={drawerOpen ? 0 : -1}
                      className="lp-link-wipe"
                    >
                      {landing.contactEmail}
                    </a>
                  )}
                  {landing.contactPhone &&
                    (phoneHref ? (
                      <a
                        href={phoneHref}
                        tabIndex={drawerOpen ? 0 : -1}
                        className="lp-link-wipe"
                      >
                        {landing.contactPhone}
                      </a>
                    ) : (
                      <span>{landing.contactPhone}</span>
                    ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}
