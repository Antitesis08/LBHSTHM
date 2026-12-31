'use client';

import Image from 'next/image';
import Link from 'next/link';
import { formatTelHref } from './landingData';

export default function LandingFooter({
  landing,
  hasOfficers,
  hasActivities,
  onAnchorClick,
  onScrollTop,
}) {
  const phoneHref = formatTelHref(landing.contactPhone);

  return (
    <footer className="lp-footer" id="kontak">
      <div className="lp-grain" aria-hidden="true" />
      <div className="lp-container lp-footer-inner">
        <div className="lp-footer-top">
          {/* Zone 1: Institutional Identity & Portal Access */}
          <div className="lp-footer-brand-zone">
            <a
              className="lp-brand"
              href="#beranda"
              onClick={(e) => onAnchorClick(e, '#beranda')}
              data-cursor="ATAS"
            >
              <Image
                src="/img/logo_LKBH-removebg-preview.png"
                alt="Logo LKBH STHM"
                width={42}
                height={42}
                sizes="42px"
                quality={85}
                className="lp-brand-logo"
              />
              <span className="lp-brand-text">
                <strong>LKBH STHM</strong>
                <small>Sekolah Tinggi Hukum Militer Ditkumad</small>
              </span>
            </a>

            <p className="lp-footer-address">
              {landing.contactAddress}
              <br />
              {landing.contactHours}
            </p>

            <div className="lp-footer-portal-row">
              <Link href="/login" className="lp-link-wipe lp-footer-portal-link" data-cursor="MASUK">
                Masuk ke Portal Pegawai &amp; Pemohon
              </Link>
            </div>
          </div>

          {/* Zone 2: Direct Contact Channels */}
          <div className="lp-footer-col">
            <p className="lp-mono lp-footer-heading">HUBUNGI KAMI</p>
            <div className="lp-footer-links">
              {landing.contactEmail && (
                <a
                  className="lp-footer-contact-link"
                  href={`mailto:${landing.contactEmail}`}
                  data-cursor="EMAIL"
                >
                  {landing.contactEmail}
                </a>
              )}
              {landing.contactPhone &&
                (phoneHref ? (
                  <a className="lp-footer-contact-link" href={phoneHref} data-cursor="TELEPON">
                    {landing.contactPhone}
                  </a>
                ) : (
                  <span className="lp-footer-contact-link">{landing.contactPhone}</span>
                ))}
            </div>
          </div>

          {/* Zone 3: Chapter Navigation & Back to Top */}
          <div className="lp-footer-col">
            <p className="lp-mono lp-footer-heading">NAVIGASI</p>
            <nav className="lp-footer-links" aria-label="Navigasi kaki halaman">
              <a href="#tentang" onClick={(e) => onAnchorClick(e, '#tentang')}>
                Tentang Lembaga
              </a>
              <a href="#visi-misi" onClick={(e) => onAnchorClick(e, '#visi-misi')}>
                Visi &amp; Misi
              </a>
              <a href="#layanan" onClick={(e) => onAnchorClick(e, '#layanan')}>
                Bidang Layanan
              </a>
              {hasOfficers && (
                <a href="#petugas" onClick={(e) => onAnchorClick(e, '#petugas')}>
                  Profil Petugas
                </a>
              )}
              {hasActivities && (
                <a href="#kegiatan" onClick={(e) => onAnchorClick(e, '#kegiatan')}>
                  Riwayat Kegiatan
                </a>
              )}
              <button
                type="button"
                className="lp-back-top"
                onClick={onScrollTop}
                data-cursor="ATAS"
              >
                <span>Kembali ke Atas</span>
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path
                    d="M7 12V2M7 2L3 6M7 2L11 6"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="square"
                  />
                </svg>
              </button>
            </nav>
          </div>
        </div>

        {/* Monumental Display Wordmark */}
        <div className="lp-footer-monument" aria-hidden="true">
          <span className="lp-footer-wordmark-mask">
            <span className="lp-footer-wordmark" data-footer-wordmark>
              LKBH STHM
            </span>
          </span>
        </div>

        {/* Institutional Colophon */}
        <div className="lp-footer-colophon">
          <span className="lp-colophon-motto">Viyata Wira Casana</span>
          <span className="lp-colophon-credit">
            Lembaga Konsultasi dan Bantuan Hukum, Sekolah Tinggi Hukum Militer Ditkumad
          </span>
        </div>
      </div>
    </footer>
  );
}
