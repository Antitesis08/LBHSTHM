'use client';

import Link from 'next/link';
import {
  LANDING_SERVICES,
  LANDING_STAGES,
  ROMAN_CHAPTERS,
  formatActivityDate,
  getInitials,
} from './landingData';
import MagneticWrap from './MagneticWrap';
import FolioCounter from './FolioCounter';

export default function LandingSections({
  landing,
  officerList,
  activityList,
  missionList,
  activeServiceIdx,
  setActiveServiceIdx,
  activeMissionIdx,
  onOpenAuth,
}) {
  let chapterCounter = 0;
  const nextRoman = () => ROMAN_CHAPTERS[chapterCounter++] || String(chapterCounter);

  const aboutChapter = nextRoman();
  const visionChapter = nextRoman();
  const servicesChapter = nextRoman();
  const officersChapter = officerList.length > 0 ? nextRoman() : null;
  const activitiesChapter = activityList.length > 0 ? nextRoman() : null;
  const stagesChapter = nextRoman();

  const aboutWords = String(landing.aboutText || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const activeService = LANDING_SERVICES[activeServiceIdx] || LANDING_SERVICES[0];
  const leadActivity = activityList[0] || null;
  const secondaryActivities = activityList.slice(1);

  // Content-adaptive officer layout: compact roster when profiles have name/role/division only,
  // expanding automatically into full 12-col editorial dossiers when bios/education are populated.
  const hasRichOfficerBios = officerList.some(
    (officer) =>
      (Array.isArray(officer.education) && officer.education.length > 0) ||
      Boolean(officer.experience && officer.experience.trim())
  );

  function handleServiceHover(idx) {
    if (
      typeof document !== 'undefined' &&
      document.activeElement instanceof HTMLElement &&
      document.activeElement.classList.contains('lp-ledger-row')
    ) {
      document.activeElement.blur();
    }
    setActiveServiceIdx(idx);
  }

  return (
    <>
      {/* SECTION 2: TENTANG — Offset 12-Col Archival Monograph (Warm Parchment) */}
      <section className="lp-section lp-about" id="tentang">
        <div className="lp-container">
          <div className="lp-chapter-head">
            <span className="lp-chapter-roman">Bagian {aboutChapter}</span>
            <span className="lp-mono lp-chapter-eyebrow">{landing.aboutEyebrow}</span>
          </div>
          <div className="lp-rule" data-draw-rule aria-hidden="true" />

          <div className="lp-about-grid">
            <aside className="lp-about-sidebar" data-reveal-up>
              <span className="lp-about-folio-num" aria-hidden="true">
                01
              </span>
              <p className="lp-about-caption">
                Lembaga Konsultasi dan Bantuan Hukum, Sekolah Tinggi Hukum Militer Ditkumad,
                Jakarta Timur.
              </p>
              <dl className="lp-about-ledger">
                <div>
                  <dt className="lp-mono">SIFAT LAYANAN</dt>
                  <dd>Pro Bono dan Terintegrasi</dd>
                </div>
                <div>
                  <dt className="lp-mono">JAM LAYANAN</dt>
                  <dd>{landing.contactHours}</dd>
                </div>
                <div>
                  <dt className="lp-mono">SEKRETARIAT</dt>
                  <dd>{landing.contactAddress}</dd>
                </div>
              </dl>
            </aside>

            <div className="lp-about-body">
              <h2 className="lp-display-h2" data-reveal-up>
                {landing.aboutTitle}
              </h2>

              <p className="lp-scrub-paragraph" data-scrub-paragraph>
                {aboutWords.map((word, idx) => (
                  <span key={`w-${idx}`} className="lp-scrub-word" data-scrub-word>
                    {word}{' '}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: VISI & MISI — Sticky Split-Screen Editorial Charter (Warm Stone) */}
      <section className="lp-section lp-vision" id="visi-misi">
        <div className="lp-container">
          <div className="lp-chapter-head">
            <span className="lp-chapter-roman">Bagian {visionChapter}</span>
            <span className="lp-mono lp-chapter-eyebrow">{landing.visionEyebrow}</span>
          </div>
          <div className="lp-rule" data-draw-rule aria-hidden="true" />

          <div className="lp-vision-intro" data-reveal-up>
            <h2 className="lp-display-h2">{landing.visionTitle}</h2>
          </div>

          <div className="lp-vision-stage" data-vision-stage>
            {/* Left Sticky Deep-Forest Monolith with Pointer-Tracked Brass Border Sheen */}
            <div className="lp-vision-pin-col" data-vision-pin>
              <article className="lp-vision-monolith" data-sheen-card>
                <div className="lp-vision-monolith-frame">
                  <div className="lp-monolith-meta">
                    <span className="lp-mono lp-monolith-kicker">VISI LEMBAGA</span>
                    <span className="lp-monolith-folio">Piagam Pengabdian</span>
                  </div>

                  <h3>Arah dan Tujuan Pengabdian</h3>
                  <blockquote className="lp-vision-quote">{landing.visionText}</blockquote>

                  <div className="lp-monolith-progress">
                    <div className="lp-monolith-progress-head">
                      <span className="lp-mono">PIAGAM MISI</span>
                      <span
                        className="lp-mono lp-monolith-counter"
                        aria-label={`Misi ${Math.min(activeMissionIdx + 1, Math.max(missionList.length, 1))} dari ${Math.max(missionList.length, 1)}`}
                      >
                        <FolioCounter
                          activeIndex={activeMissionIdx}
                          total={Math.max(missionList.length, 1)}
                        />
                        <span> / {String(Math.max(missionList.length, 1)).padStart(2, '0')}</span>
                      </span>
                    </div>
                    <div className="lp-monolith-track" aria-hidden="true">
                      <div className="lp-monolith-fill" data-vision-progress />
                    </div>
                  </div>
                </div>
              </article>
            </div>

            {/* Right Stepped Mission Progression */}
            <div className="lp-mission-col">
              <div className="lp-mission-head">
                <span className="lp-mono lp-mission-kicker">MISI LKBH STHM</span>
                <span className="lp-mono lp-mission-total">
                  {String(missionList.length).padStart(2, '0')} MANDAT UTAMA
                </span>
              </div>
              <ol className="lp-mission-list">
                {missionList.map((mission, idx) => (
                  <li
                    key={`misi-${idx}`}
                    data-mission-item={idx}
                    className={`lp-mission-item${activeMissionIdx === idx ? ' is-current' : ''}`}
                  >
                    <div className="lp-mission-rule" data-draw-rule aria-hidden="true" />
                    <div className="lp-mission-row">
                      <span className="lp-mission-num">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <p className="lp-mission-text">{mission}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* KINETIC TYPOGRAPHIC BRIDGE (Scroll-Scrubbed Only, Seamless Into Dark Layanan) */}
      <div className="lp-kinetic-band" data-kinetic-band aria-hidden="true">
        <div className="lp-kinetic-track lp-kinetic-solid" data-kinetic-forward>
          <span>Viyata Wira Casana</span>
          <span className="lp-kinetic-dot">·</span>
          <span>Akses Keadilan</span>
          <span className="lp-kinetic-dot">·</span>
          <span>Pro Bono Terpadu</span>
          <span className="lp-kinetic-dot">·</span>
          <span>LKBH STHM Ditkumad</span>
          <span className="lp-kinetic-dot">·</span>
          <span>Viyata Wira Casana</span>
        </div>
        <div className="lp-kinetic-track lp-kinetic-outline" data-kinetic-reverse>
          <span>Konsultasi Hukum</span>
          <span className="lp-kinetic-dot">·</span>
          <span>Pendampingan Perkara</span>
          <span className="lp-kinetic-dot">·</span>
          <span>Legal Opinion</span>
          <span className="lp-kinetic-dot">·</span>
          <span>Mediasi</span>
          <span className="lp-kinetic-dot">·</span>
          <span>Pelindungan HKI</span>
        </div>
      </div>

      {/* SECTION 4: BIDANG LAYANAN — Compact Nocturnal Ledger + Sticky Dossier */}
      <div className="lp-services-shell">
        <section className="lp-section lp-services" id="layanan" data-services-stage>
          <div className="lp-grain" aria-hidden="true" />
          <div className="lp-container lp-services-inner">
            <div className="lp-chapter-head is-dark">
              <span className="lp-chapter-roman">Bagian {servicesChapter}</span>
              <span className="lp-mono lp-chapter-eyebrow">BIDANG LAYANAN HUKUM</span>
            </div>
            <div className="lp-rule is-dark" data-draw-rule aria-hidden="true" />

            <div className="lp-services-head" data-reveal-up>
              <div>
                <h2 className="lp-display-h2 is-dark">
                  Temukan bantuan hukum yang Anda perlukan
                </h2>
                <p className="lp-services-lead">
                  Pilih salah satu bidang layanan berikut untuk membuka formulir permohonan
                  bantuan hukum secara langsung.
                </p>
              </div>
              <span
                className="lp-mono lp-services-count"
                aria-label={`Bidang layanan ${activeServiceIdx + 1} dari ${LANDING_SERVICES.length}`}
              >
                <FolioCounter
                  activeIndex={activeServiceIdx}
                  total={LANDING_SERVICES.length}
                />
                <span> / 06 BIDANG</span>
              </span>
            </div>

            <div className="lp-services-grid">
              {/* Cols 1-8: Interactive Kinetic Ledger */}
              <div className="lp-ledger" role="list">
                {LANDING_SERVICES.map((service, idx) => {
                  const isActive = idx === activeServiceIdx;
                  return (
                    <button
                      type="button"
                      key={service.code}
                      className={`lp-ledger-row${isActive ? ' is-active' : ''}`}
                      onMouseEnter={() => handleServiceHover(idx)}
                      onFocus={() => setActiveServiceIdx(idx)}
                      onClick={() => onOpenAuth('register', service.title)}
                      data-cursor="AJUKAN"
                    >
                      <span className="lp-ledger-wipe" aria-hidden="true" />
                      <span className="lp-mono lp-ledger-num">{service.code}</span>
                      <span className="lp-ledger-main">
                        <span className="lp-ledger-title">{service.title}</span>
                        <span className="lp-ledger-mobile-desc">{service.description}</span>
                      </span>
                      <span className="lp-mono lp-ledger-folio">{service.folio}</span>
                      <span className="lp-ledger-action" aria-hidden="true">
                        <span className="lp-mono">AJUKAN</span>
                        <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                          <path
                            d="M4 12L12 4M12 4H6M12 4V10"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="square"
                          />
                        </svg>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Cols 9-12: Sticky Live Architectural Dossier Panel (Desktop) */}
              <aside className="lp-service-dossier" aria-live="polite">
                <div
                  className="lp-service-dossier-card"
                  key={activeService.code}
                  data-sheen-card
                >
                  <div className="lp-dossier-top">
                    <span className="lp-mono lp-dossier-code">LAYANAN {activeService.code}</span>
                    <span className="lp-mono lp-dossier-tag">{activeService.folio}</span>
                  </div>
                  <div className="lp-dossier-big-num" aria-hidden="true">
                    {activeService.code}
                  </div>
                  <h3 className="lp-dossier-title">{activeService.title}</h3>
                  <p className="lp-dossier-desc">{activeService.description}</p>
                  <div className="lp-dossier-scope">
                    <span className="lp-mono lp-dossier-scope-label">RUANG LINGKUP</span>
                    <p>{activeService.scope}</p>
                  </div>
                  <button
                    type="button"
                    className="lp-btn lp-btn-brass lp-btn-full"
                    onClick={() => onOpenAuth('register', activeService.title)}
                    data-cursor="AJUKAN"
                  >
                    Ajukan {activeService.title}
                  </button>
                </div>
              </aside>
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 5: PROFIL PETUGAS — Content-Adaptive Editorial Roster / Full Dossier */}
      {officerList.length > 0 && (
        <section className="lp-section lp-officers" id="petugas">
          <div className="lp-container">
            <div className="lp-chapter-head">
              <span className="lp-chapter-roman">Bagian {officersChapter}</span>
              <span className="lp-mono lp-chapter-eyebrow">{landing.officersEyebrow}</span>
            </div>
            <div className="lp-rule" data-draw-rule aria-hidden="true" />

            <div className="lp-split-head" data-reveal-up>
              <h2 className="lp-display-h2">{landing.officersTitle}</h2>
              {landing.officersSubtitle && (
                <p className="lp-split-subcopy">{landing.officersSubtitle}</p>
              )}
            </div>

            {hasRichOfficerBios ? (
              <div className="lp-officer-ledger">
                {officerList.map((officer, idx) => {
                  const eduList = Array.isArray(officer.education) ? officer.education : [];
                  return (
                    <article
                      className="lp-officer-row"
                      key={officer.id || officer.name || `off-${idx}`}
                      data-reveal-up
                    >
                      <div className="lp-officer-portrait-col">
                        <div className="lp-media-frame lp-officer-frame" data-media-reveal>
                          {officer.photoUrl ? (
                            <img
                              src={officer.photoUrl}
                              alt={`Foto ${officer.name || 'Petugas LKBH STHM'}`}
                              width={240}
                              height={300}
                              loading="lazy"
                              decoding="async"
                              className="lp-officer-photo"
                              data-media-img
                            />
                          ) : (
                            <div className="lp-officer-monogram" aria-hidden="true">
                              <span className="lp-mono lp-monogram-idx">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="lp-monogram-letters">
                                {getInitials(officer.name)}
                              </span>
                              <span className="lp-mono lp-monogram-org">LKBH STHM</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="lp-officer-identity">
                        <span className="lp-mono lp-officer-idx">
                          PETUGAS {String(idx + 1).padStart(2, '0')}
                        </span>
                        <h3>{officer.name || 'Petugas LKBH STHM'}</h3>
                        {officer.role && <span className="lp-officer-role">{officer.role}</span>}
                        {officer.division && (
                          <span className="lp-officer-division">{officer.division}</span>
                        )}
                      </div>

                      <div className="lp-officer-details">
                        {eduList.length > 0 && (
                          <div className="lp-officer-subblock">
                            <span className="lp-mono lp-officer-subhead">RIWAYAT PENDIDIKAN</span>
                            <ul className="lp-edu-list">
                              {eduList.map((ed, edIdx) => (
                                <li key={`ed-${edIdx}`}>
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
                          <div className="lp-officer-subblock">
                            <span className="lp-mono lp-officer-subhead">
                              PENGALAMAN DAN KOMPETENSI
                            </span>
                            <p className="lp-officer-exp">{officer.experience}</p>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="lp-officer-roster">
                {officerList.map((officer, idx) => (
                  <article
                    className="lp-roster-item"
                    key={officer.id || officer.name || `off-${idx}`}
                    data-reveal-up
                  >
                    <div className="lp-roster-head">
                      <div className="lp-roster-seal">
                        {officer.photoUrl ? (
                          <img
                            src={officer.photoUrl}
                            alt={`Foto ${officer.name || 'Petugas LKBH STHM'}`}
                            width={64}
                            height={64}
                            loading="lazy"
                            decoding="async"
                            className="lp-roster-photo"
                          />
                        ) : (
                          <span className="lp-roster-initials" aria-hidden="true">
                            {getInitials(officer.name)}
                          </span>
                        )}
                      </div>
                      <div className="lp-roster-meta">
                        <span className="lp-mono lp-officer-idx">
                          PETUGAS {String(idx + 1).padStart(2, '0')}
                        </span>
                        {officer.division && (
                          <span className="lp-roster-division">{officer.division}</span>
                        )}
                      </div>
                    </div>

                    <h3 className="lp-roster-name">{officer.name || 'Petugas LKBH STHM'}</h3>

                    <div className="lp-roster-foot">
                      {officer.role && <span className="lp-officer-role">{officer.role}</span>}
                      <button
                        type="button"
                        className="lp-roster-cta"
                        onClick={() => onOpenAuth('register', 'Konsultasi Hukum')}
                        data-cursor="AJUKAN"
                      >
                        <span className="lp-mono">KONSULTASI</span>
                        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path
                            d="M4 12L12 4M12 4H6M12 4V10"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="square"
                          />
                        </svg>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION 6: RIWAYAT KEGIATAN — Balanced Asymmetric Gazette Spread */}
      {activityList.length > 0 && (
        <section className="lp-section lp-activities" id="kegiatan">
          <div className="lp-container">
            <div className="lp-chapter-head">
              <span className="lp-chapter-roman">Bagian {activitiesChapter}</span>
              <span className="lp-mono lp-chapter-eyebrow">{landing.activitiesEyebrow}</span>
            </div>
            <div className="lp-rule" data-draw-rule aria-hidden="true" />

            <div className="lp-split-head" data-reveal-up>
              <h2 className="lp-display-h2">{landing.activitiesTitle}</h2>
              {landing.activitiesSubtitle && (
                <p className="lp-split-subcopy">{landing.activitiesSubtitle}</p>
              )}
            </div>

            <div
              className={`lp-gazette-grid${secondaryActivities.length === 0 ? ' is-single' : ''}`}
            >
              {leadActivity && (
                <article
                  className={`lp-gazette-lead${leadActivity.imageUrl ? ' has-photo' : ' is-broadsheet'}`}
                  data-reveal-up
                  data-sheen-card={!leadActivity.imageUrl ? '' : undefined}
                >
                  {leadActivity.imageUrl ? (
                    <div className="lp-media-frame lp-gazette-figure" data-media-reveal>
                      <img
                        src={leadActivity.imageUrl}
                        alt={leadActivity.title || 'Dokumentasi kegiatan LKBH STHM'}
                        width={960}
                        height={600}
                        loading="lazy"
                        decoding="async"
                        className="lp-gazette-img"
                        data-media-img
                      />
                    </div>
                  ) : (
                    <div className="lp-broadsheet-top">
                      <span className="lp-mono lp-broadsheet-issue">ARSIP UTAMA · 01</span>
                      <span className="lp-broadsheet-rule" aria-hidden="true" />
                    </div>
                  )}

                  <div className="lp-gazette-lead-body">
                    <div className="lp-gazette-meta">
                      {leadActivity.category && (
                        <span className="lp-mono lp-gazette-cat">{leadActivity.category}</span>
                      )}
                      {leadActivity.date && (
                        <time className="lp-mono lp-gazette-date" dateTime={leadActivity.date}>
                          {formatActivityDate(leadActivity.date)}
                        </time>
                      )}
                    </div>
                    <h3>{leadActivity.title}</h3>
                    <p>{leadActivity.summary}</p>
                  </div>
                </article>
              )}

              {secondaryActivities.length > 0 && (
                <div className="lp-gazette-stack">
                  <div className="lp-gazette-items">
                    {secondaryActivities.map((item, idx) => (
                      <article
                        className="lp-gazette-item"
                        key={item.id || item.title || `act-${idx + 1}`}
                        data-reveal-up
                      >
                        {item.imageUrl && (
                          <div className="lp-media-frame lp-gazette-thumb-frame" data-media-reveal>
                            <img
                              src={item.imageUrl}
                              alt={item.title || 'Dokumentasi kegiatan LKBH STHM'}
                              width={640}
                              height={400}
                              loading="lazy"
                              decoding="async"
                              className="lp-gazette-thumb"
                              data-media-img
                            />
                          </div>
                        )}
                        <div className="lp-gazette-item-head">
                          <span className="lp-mono lp-gazette-num">
                            ARSIP {String(idx + 2).padStart(2, '0')}
                          </span>
                          {item.date && (
                            <time className="lp-mono lp-gazette-date" dateTime={item.date}>
                              {formatActivityDate(item.date)}
                            </time>
                          )}
                        </div>
                        {item.category && (
                          <span className="lp-mono lp-gazette-item-cat">{item.category}</span>
                        )}
                        <h3>{item.title}</h3>
                        <p>{item.summary}</p>
                      </article>
                    ))}
                  </div>

                  {secondaryActivities.length === 1 && (
                    <div className="lp-gazette-colophon">
                      <span className="lp-mono lp-gazette-colophon-tag">DOKUMENTASI RESMI</span>
                      <p>
                        Kegiatan penyuluhan, klinik hukum, dan kabar pelayanan LKBH STHM
                        diperbarui secara berkala oleh sekretariat lembaga.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 7: ALUR PENDAMPINGAN & CLOSING STAGE — Staggered Escalating Rail */}
      <section className="lp-section lp-stages" id="alur" aria-label="Alur pendampingan hukum">
        <div className="lp-container">
          <div className="lp-chapter-head">
            <span className="lp-chapter-roman">Bagian {stagesChapter}</span>
            <span className="lp-mono lp-chapter-eyebrow">ALUR PENDAMPINGAN</span>
          </div>

          <div className="lp-stage-rail-wrap" aria-hidden="true">
            <div className="lp-stage-rail-fill" data-stage-rail />
          </div>

          <div className="lp-stage-staircase">
            {LANDING_STAGES.map((stage, idx) => (
              <article
                className={`lp-stage-step lp-stage-step-${idx + 1}`}
                key={stage.code}
                data-reveal-up
              >
                <span className="lp-stage-stem" aria-hidden="true" />
                <div className="lp-stage-meta">
                  <span className="lp-stage-num">{stage.code}</span>
                  <span className="lp-mono lp-stage-kicker">{stage.kicker}</span>
                </div>
                <h3>{stage.title}</h3>
                <p>{stage.detail}</p>
              </article>
            ))}
          </div>

          {/* Closing Architectural Invitation Slab */}
          <div className="lp-closing-slab" data-closing-slab data-sheen-card>
            <div className="lp-grain" aria-hidden="true" />
            <div className="lp-closing-inner">
              <div className="lp-closing-copy">
                <span className="lp-mono lp-closing-kicker">AKSES LAYANAN TERBUKA</span>
                <h2 className="lp-display-h2 is-dark">
                  Sampaikan kebutuhan hukum Anda dengan tenang dan terjaga.
                </h2>
              </div>
              <div className="lp-closing-actions">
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
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
