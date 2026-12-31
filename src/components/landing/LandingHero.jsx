'use client';

import Image from 'next/image';
import Link from 'next/link';
import MagneticWrap from './MagneticWrap';

/**
 * Splits dynamic CMS headline into crisp masked segments so GSAP can reveal
 * each line cleanly inside overflow:hidden masks without breaking arbitrary CMS copy.
 */
function splitHeadlineLines(text = '') {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  if (words.length <= 3) return [words.join(' ')];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

export default function LandingHero({ landing, sealRef, onOpenAuth, onAnchorClick }) {
  const hasHeroBg = Boolean(landing.heroBackgroundUrl && landing.heroBackgroundUrl.trim());
  const titleLines = splitHeadlineLines(landing.heroTitle);
  const heroBgPos =
    landing.heroBackgroundPosition && landing.heroBackgroundPosition !== 'center top'
      ? landing.heroBackgroundPosition
      : '78% 18%';

  return (
    <section className="lp-hero" id="beranda" aria-label="Beranda LKBH STHM">
      {hasHeroBg && (
        <div className="lp-hero-media" aria-hidden="true">
          <img
            src={landing.heroBackgroundUrl}
            alt=""
            width={596}
            height={335}
            fetchPriority="high"
            decoding="async"
            className="lp-hero-img"
            style={{ objectPosition: heroBgPos }}
          />
          <div className="lp-hero-media-veil" />
        </div>
      )}

      <div className="lp-hero-scrim" aria-hidden="true" />
      <div className="lp-hero-frame" aria-hidden="true" />
      <div className="lp-grain" aria-hidden="true" />

      <div className="lp-container lp-hero-inner">
        {/* Top Institutional Provenance Masthead (architectural rule, not a pill badge) */}
        <div className="lp-hero-masthead" data-hero-fade>
          <span className="lp-mono lp-masthead-label">{landing.eyebrow}</span>
          <span className="lp-masthead-rule" data-hero-rule aria-hidden="true" />
          <span className="lp-masthead-motto">Viyata Wira Casana</span>
        </div>

        {/* 12-Column Monumental Display Stage */}
        <div className="lp-hero-stage">
          <div className="lp-hero-copy">
            <h1 className="lp-hero-h1">
              {titleLines.map((line, index) => (
                <span className="lp-line-mask" key={`hl-${index}`}>
                  <span className="lp-line-inner" data-hero-line>
                    {line}
                  </span>
                </span>
              ))}
              {landing.heroHighlight && (
                <span className="lp-line-mask">
                  <em className="lp-line-inner lp-hero-em" data-hero-line>
                    {landing.heroHighlight}
                  </em>
                </span>
              )}
            </h1>

            <p className="lp-hero-lead" data-hero-fade>
              {landing.heroText}
            </p>

            <div className="lp-hero-actions" data-hero-fade>
              <MagneticWrap strength={0.26} maxOffset={10}>
                <button
                  type="button"
                  className="lp-btn lp-btn-brass lp-btn-lg"
                  onClick={() => onOpenAuth('register')}
                  data-cursor="AJUKAN"
                >
                  <span>Ajukan Bantuan Hukum</span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                    className="lp-btn-arrow"
                  >
                    <path
                      d="M4 12L12 4M12 4H6M12 4V10"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="square"
                    />
                  </svg>
                </button>
              </MagneticWrap>

              <Link
                href="/login"
                className="lp-btn lp-btn-ghost-dark lp-btn-lg"
                data-cursor="MASUK"
              >
                Masuk ke Portal
              </Link>

              <a
                href="#layanan"
                className="lp-link-wipe lp-hero-anchor"
                onClick={(e) => onAnchorClick(e, '#layanan')}
                data-cursor="LAYANAN"
              >
                Telusuri 6 Bidang Layanan
              </a>
            </div>
          </div>

          {/* Right Architectural Folio Column (Desktop sculpture) */}
          <aside className="lp-hero-folio" aria-hidden="true" data-hero-fade>
            <div className="lp-seal-wrap">
              <svg
                ref={sealRef}
                viewBox="0 0 156 156"
                width="136"
                height="136"
                className="lp-seal-svg"
              >
                <defs>
                  <path
                    id="lp-sthm-seal-path"
                    d="M 78, 78 m -56, 0 a 56,56 0 1,1 112,0 a 56,56 0 1,1 -112,0"
                  />
                </defs>
                <circle
                  cx="78"
                  cy="78"
                  r="74"
                  fill="none"
                  stroke="rgba(216,194,138,0.28)"
                  strokeWidth="0.9"
                />
                <circle
                  cx="78"
                  cy="78"
                  r="38"
                  fill="none"
                  stroke="rgba(216,194,138,0.38)"
                  strokeWidth="0.9"
                />
                <text
                  fill="#D8C28A"
                  fontSize="8.8"
                  fontWeight="500"
                  letterSpacing="3.85"
                >
                  <textPath href="#lp-sthm-seal-path" startOffset="0%">
                    VIYATA WIRA CASANA · LKBH STHM ·
                  </textPath>
                </text>
                {/* Classical balanced scales motif */}
                <line x1="78" y1="54" x2="78" y2="100" stroke="#E5D19D" strokeWidth="1.1" />
                <line x1="59" y1="67" x2="97" y2="67" stroke="#E5D19D" strokeWidth="1.1" />
                <circle cx="59" cy="67" r="2.2" fill="#E5D19D" />
                <circle cx="97" cy="67" r="2.2" fill="#E5D19D" />
                <line x1="68" y1="100" x2="88" y2="100" stroke="#E5D19D" strokeWidth="1.1" />
              </svg>
            </div>
            <div className="lp-hero-coords">
              <span className="lp-mono">06°12&apos;08&quot;S · 106°51&apos;22&quot;E</span>
              <span className="lp-mono lp-coords-sub">PRO BONO · DITKUMAD</span>
            </div>
          </aside>
        </div>

        {/* Bottom Architectural Colophon Strip */}
        <div className="lp-hero-colophon" data-hero-fade>
          <div className="lp-hero-colophon-rule" data-hero-rule aria-hidden="true" />
          <div className="lp-hero-colophon-row">
            <div className="lp-hero-pledge">
              <span className="lp-pledge-crest" aria-hidden="true">
                <Image
                  src="/img/logo_LKBH-removebg-preview.png"
                  alt=""
                  width={30}
                  height={30}
                  sizes="30px"
                  quality={85}
                  className="lp-pledge-logo"
                />
              </span>
              <div>
                <strong>{landing.heroNoteTitle}</strong>
                <span>{landing.heroNoteSubtitle}</span>
              </div>
            </div>

            <div className="lp-hero-hours">
              <span className="lp-mono lp-hours-label">JAM PELAYANAN</span>
              <span>{landing.contactHours}</span>
            </div>

            <a
              href="#tentang"
              className="lp-scroll-cue"
              onClick={(e) => onAnchorClick(e, '#tentang')}
              data-cursor="GULIR"
            >
              <span className="lp-mono">TELUSURI PROFIL</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path
                  d="M7 2V12M7 12L3 8M7 12L11 8"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="square"
                />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
